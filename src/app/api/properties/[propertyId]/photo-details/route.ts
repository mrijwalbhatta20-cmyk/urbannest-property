import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { PHOTO_CATEGORIES } from "@/lib/property-location";
import {
  readBody,
  failure,
  json,
  EnquiryError,
} from "@/server/enquiries/service";
export const runtime = "nodejs";
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ propertyId: string }> },
) {
  try {
    const { userId } = await auth();
    if (!userId) return json({ error: "Unauthorized" }, 401);
    const { propertyId } = await params;
    const body = await readBody(request);
    if (!Array.isArray(body.photos) || body.photos.length > 20)
      throw new EnquiryError(400, "Choose up to 20 photos.");
    const photos = body.photos.map((p: unknown) => {
      if (!p || typeof p !== "object")
        throw new EnquiryError(400, "Invalid photo.");
      const v = p as Record<string, unknown>;
      if (
        typeof v.id !== "string" ||
        v.id.length > 128 ||
        typeof v.category !== "string" ||
        !Object.hasOwn(PHOTO_CATEGORIES, v.category) ||
        typeof v.caption !== "string" ||
        v.caption.length > 300
      )
        throw new EnquiryError(400, "Check the photo captions and categories.");
      return { id: v.id, category: v.category, caption: v.caption.trim() };
    });
    if (new Set(photos.map((p) => p.id)).size !== photos.length)
      throw new EnquiryError(400, "Duplicate photo.");
    await db.$transaction(async (tx) => {
      const owner = await tx.property.findFirst({
        where: { id: propertyId, user: { clerkId: userId } },
        select: { id: true },
      });
      if (!owner) throw new EnquiryError(404, "Property not found.");
      for (const p of photos) {
        const result = await tx.propertyPhoto.updateMany({
          where: {
            id: p.id,
            propertyId,
            property: { user: { clerkId: userId } },
          },
          data: { caption: p.caption, category: p.category },
        });
        if (!result.count) throw new EnquiryError(404, "Photo not found.");
      }
    });
    revalidatePath(`/p/${propertyId}`);
    return json({ ok: true });
  } catch (e) {
    return failure(e);
  }
}

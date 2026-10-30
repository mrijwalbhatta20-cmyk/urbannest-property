import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { validateLocation, locationData } from "@/server/properties/location";
import { PropertyInputError } from "@/lib/properties/editor";
import { readBody, failure, json } from "@/server/enquiries/service";
export const runtime = "nodejs";
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ propertyId: string }> },
) {
  try {
    const { userId } = await auth();
    if (!userId) return json({ error: "Unauthorized" }, 401);
    const v = validateLocation(await readBody(request));
    const { propertyId } = await params;
    const result = await db.property.updateMany({
      where: { id: propertyId, user: { clerkId: userId } },
      data: locationData(v),
    });
    if (!result.count) return json({ error: "Property not found." }, 404);
    revalidatePath(`/p/${propertyId}`);
    revalidatePath(`/dashboard/properties/${propertyId}/edit`);
    return json({ ok: true });
  } catch (e) {
    return e instanceof PropertyInputError
      ? json({ error: e.message }, 400)
      : failure(e);
  }
}

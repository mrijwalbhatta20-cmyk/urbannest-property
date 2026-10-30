import { randomUUID } from "node:crypto";
import { auth } from "@clerk/nextjs/server";
import {
  PutObjectCommand,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3";
import { revalidatePath } from "next/cache";
import sharp from "sharp";

import { db } from "@/lib/db";
import { getStorage } from "@/lib/storage/r2";
import {
  MAX_PHOTO_BYTES,
  MAX_PHOTOS,
} from "@/lib/properties/editor";

export const runtime = "nodejs";

type Context = {
  params: Promise<{ propertyId: string }>;
};

class RequestError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

async function readBody(request: Request, limit: number) {
  const reader = request.body?.getReader();

  if (!reader) {
    throw new RequestError("The request body is empty.", 400);
  }

  const chunks: Uint8Array[] = [];
  let size = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();

      if (done) break;

      size += value.byteLength;

      if (size > limit) {
        await reader.cancel();
        throw new RequestError("The request is too large.", 413);
      }

      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  return Buffer.concat(chunks);
}

async function requireOwner(request: Request, propertyId: string) {
  const origin = request.headers.get("origin");

  if (!origin || origin !== new URL(request.url).origin) {
    throw new RequestError("This request is not allowed.", 403);
  }

  const { userId } = await auth();

  if (!userId) {
    throw new RequestError("Please sign in again.", 401);
  }

  const property = await db.property.findFirst({
    where: {
      id: propertyId,
      user: { clerkId: userId },
    },
    select: {
      id: true,
      userId: true,
    },
  });

  if (!property) {
    throw new RequestError("Property not found.", 404);
  }

  return property;
}

async function readPhotoId(request: Request) {
  const body = await readBody(request, 2048);
  let payload: unknown;

  try {
    payload = JSON.parse(body.toString("utf8"));
  } catch {
    throw new RequestError("Invalid photo selection.", 400);
  }

  if (
    typeof payload !== "object" ||
    payload === null ||
    !("photoId" in payload) ||
    typeof payload.photoId !== "string" ||
    !/^[a-zA-Z0-9_-]{1,128}$/.test(payload.photoId)
  ) {
    throw new RequestError("Invalid photo selection.", 400);
  }

  return payload.photoId;
}

function errorResponse(error: unknown) {
  if (error instanceof RequestError) {
    return Response.json(
      { error: error.message },
      { status: error.status },
    );
  }

  console.error(
    "Property photo request failed:",
    error instanceof Error ? error.name : "UnknownError",
  );

  return Response.json(
    { error: "Unable to update your photos. Please try again." },
    { status: 500 },
  );
}

function refreshProperty(propertyId: string) {
  revalidatePath("/dashboard");
  revalidatePath(`/dashboard/properties/${propertyId}/edit`);
  revalidatePath(`/preview/properties/${propertyId}`);
}

export async function POST(request: Request, context: Context) {
  try {
    const { propertyId } = await context.params;
    const property = await requireOwner(request, propertyId);

    const contentType = request.headers.get("content-type") ?? "";

    if (!contentType.startsWith("multipart/form-data;")) {
      throw new RequestError("Please upload an image file.", 400);
    }

    const body = await readBody(
      request,
      MAX_PHOTO_BYTES + 128 * 1024,
    );

    let formData: FormData;

    try {
      formData = await new Response(new Uint8Array(body), {
        headers: { "Content-Type": contentType },
      }).formData();
    } catch {
      throw new RequestError("The upload could not be read.", 400);
    }

    const file = formData.get("file");

    if (!(file instanceof File) || file.size === 0) {
      throw new RequestError("Choose a photo first.", 400);
    }

    if (file.size > MAX_PHOTO_BYTES) {
      throw new RequestError("Choose a photo smaller than 3 MB.", 413);
    }

    const requestedId = formData.get("uploadId");

    if (
      requestedId !== null &&
      (typeof requestedId !== "string" ||
        !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
          requestedId,
        ))
    ) {
      throw new RequestError(
        "Invalid upload. Choose the photo again.",
        400,
      );
    }

    const photoId =
      typeof requestedId === "string" ? requestedId : randomUUID();

    const existing = await db.propertyPhoto.findUnique({
      where: { id: photoId },
      select: { id: true, propertyId: true },
    });

    if (existing) {
      if (existing.propertyId !== propertyId) {
        throw new RequestError("Invalid upload.", 400);
      }

      return Response.json({
        success: true,
        photo: { id: existing.id },
      });
    }

    const currentCount = await db.propertyPhoto.count({
      where: { propertyId },
    });

    if (currentCount >= MAX_PHOTOS) {
      throw new RequestError(
        `Each property can have up to ${MAX_PHOTOS} photos.`,
        400,
      );
    }

    const input = Buffer.from(await file.arrayBuffer());

    const processed = await (async () => {
      try {
        const image = sharp(input, {
          limitInputPixels: 40_000_000,
          failOn: "warning",
        });

        const metadata = await image.metadata();

        if (
          !["jpeg", "png", "webp"].includes(metadata.format ?? "") ||
          (metadata.pages ?? 1) > 1
        ) {
          throw new Error("Unsupported image");
        }

        return await image
          .rotate()
          .resize({
            width: 2400,
            height: 2400,
            fit: "inside",
            withoutEnlargement: true,
          })
          .webp({ quality: 85 })
          .toBuffer({ resolveWithObject: true });
      } catch {
        throw new RequestError(
          "Use a valid, non-animated JPG, PNG, or WebP under 40 megapixels.",
          400,
        );
      }
    })();

    const { client, bucket } = getStorage();
    const objectKey = `properties/${propertyId}/${randomUUID()}.webp`;

    await client.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: objectKey,
        Body: processed.data,
        ContentType: "image/webp",
      }),
    );

    let savedPhoto;

    try {
      savedPhoto = await db.$transaction(async (tx) => {
        // Serialize photo changes for this property.
        const lockedProperty = await tx.property.update({
          where: {
            id: propertyId,
            userId: property.userId,
          },
          data: { updatedAt: new Date() },
          select: { coverPhotoId: true },
        });

        const duplicate = await tx.propertyPhoto.findUnique({
          where: { id: photoId },
          select: {
            id: true,
            propertyId: true,
            objectKey: true,
          },
        });

        if (duplicate) {
          if (duplicate.propertyId !== propertyId) {
            throw new RequestError("Invalid upload.", 400);
          }

          return duplicate;
        }

        const count = await tx.propertyPhoto.count({
          where: { propertyId },
        });

        if (count >= MAX_PHOTOS) {
          throw new RequestError(
            `Each property can have up to ${MAX_PHOTOS} photos.`,
            400,
          );
        }

        const lastPhoto = await tx.propertyPhoto.findFirst({
          where: { propertyId },
          orderBy: { sortOrder: "desc" },
          select: { sortOrder: true },
        });

        const photo = await tx.propertyPhoto.create({
          data: {
            id: photoId,
            propertyId,
            objectKey,
            filename: file.name.slice(0, 255),
            mimeType: "image/webp",
            sizeBytes: processed.data.length,
            width: processed.info.width,
            height: processed.info.height,
            sortOrder: (lastPhoto?.sortOrder ?? -1) + 1,
          },
          select: {
            id: true,
            objectKey: true,
          },
        });

        if (!lockedProperty.coverPhotoId) {
          await tx.property.update({
            where: { id: propertyId },
            data: { coverPhotoId: photo.id },
          });
        }

        return photo;
      });
    } catch (error) {
      try {
        // Avoid deleting an object if the transaction actually committed.
        const saved = await db.propertyPhoto.findUnique({
          where: { objectKey },
          select: { id: true },
        });

        if (!saved) {
          await client.send(
            new DeleteObjectCommand({
              Bucket: bucket,
              Key: objectKey,
            }),
          );
        }
      } catch {
        console.error("Photo upload cleanup needs review:", objectKey);
      }

      throw error;
    }

    if (savedPhoto.objectKey !== objectKey) {
      try {
        await client.send(
          new DeleteObjectCommand({
            Bucket: bucket,
            Key: objectKey,
          }),
        );
      } catch {
        console.error("Duplicate upload cleanup needs review:", objectKey);
      }
    }

    refreshProperty(propertyId);

    return Response.json(
      {
        success: true,
        photo: { id: savedPhoto.id },
      },
      { status: 201 },
    );
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PATCH(request: Request, context: Context) {
  try {
    const { propertyId } = await context.params;
    const property = await requireOwner(request, propertyId);
    const photoId = await readPhotoId(request);

    await db.$transaction(async (tx) => {
      await tx.property.update({
        where: {
          id: propertyId,
          userId: property.userId,
        },
        data: { updatedAt: new Date() },
        select: { id: true },
      });

      const photo = await tx.propertyPhoto.findFirst({
        where: {
          id: photoId,
          propertyId,
        },
        select: { id: true },
      });

      if (!photo) {
        throw new RequestError("Photo not found.", 404);
      }

      await tx.property.update({
        where: {
          id: propertyId,
          userId: property.userId,
        },
        data: { coverPhotoId: photo.id },
      });
    });

    refreshProperty(propertyId);

    return Response.json({ success: true });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(request: Request, context: Context) {
  try {
    const { propertyId } = await context.params;
    const property = await requireOwner(request, propertyId);
    const photoId = await readPhotoId(request);

    const objectKey = await db.$transaction(async (tx) => {
      const lockedProperty = await tx.property.update({
        where: {
          id: propertyId,
          userId: property.userId,
        },
        data: { updatedAt: new Date() },
        select: { coverPhotoId: true },
      });

      const photo = await tx.propertyPhoto.findFirst({
        where: {
          id: photoId,
          propertyId,
        },
        select: {
          id: true,
          objectKey: true,
        },
      });

      // Repeating an already-completed removal is safe.
      if (!photo) return null;

      if (lockedProperty.coverPhotoId === photo.id) {
        const replacement = await tx.propertyPhoto.findFirst({
          where: {
            propertyId,
            id: { not: photo.id },
          },
          orderBy: [
            { sortOrder: "asc" },
            { createdAt: "asc" },
          ],
          select: { id: true },
        });

        await tx.property.update({
          where: {
            id: propertyId,
            userId: property.userId,
          },
          data: {
            coverPhotoId: replacement?.id ?? null,
          },
        });
      }

      await tx.propertyPhoto.delete({
        where: {
          id: photo.id,
          propertyId,
        },
      });

      return photo.objectKey;
    });

    if (objectKey) {
      try {
        const { client, bucket } = getStorage();

        await client.send(
          new DeleteObjectCommand({
            Bucket: bucket,
            Key: objectKey,
          }),
        );
      } catch {
        // The photo is removed from the property even if storage cleanup fails.
        console.error("Removed photo requires R2 cleanup:", objectKey);
      }
    }

    refreshProperty(propertyId);

    return Response.json({ success: true });
  } catch (error) {
    return errorResponse(error);
  }
}
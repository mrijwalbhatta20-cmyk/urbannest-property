import { auth } from "@clerk/nextjs/server";
import { GetObjectCommand } from "@aws-sdk/client-s3";
import { db } from "@/lib/db";
import { getStorage } from "@/lib/storage/r2";

export const runtime = "nodejs";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ photoId: string }> },
) {
  const headers = {
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
  };

  const { userId } = await auth();

  if (!userId) {
    return new Response("Unauthorized", { status: 401, headers });
  }

  const { photoId } = await params;

  const photo = await db.propertyPhoto.findFirst({
    where: {
      id: photoId,
      property: {
        user: { clerkId: userId },
      },
    },
    select: { objectKey: true },
  });

  if (!photo) {
    return new Response("Not found", { status: 404, headers });
  }

  try {
    const { client, bucket } = getStorage();

    const result = await client.send(
      new GetObjectCommand({
        Bucket: bucket,
        Key: photo.objectKey,
      }),
    );

    if (!result.Body) {
      return new Response("Not found", { status: 404, headers });
    }

    const bytes = await result.Body.transformToByteArray();

    return new Response(new Uint8Array(bytes), {
      headers: {
        ...headers,
        "Content-Type": "image/webp",
      },
    });
  } catch {
    return new Response("Photo unavailable", {
      status: 502,
      headers,
    });
  }
}
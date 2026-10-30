import { auth } from "@clerk/nextjs/server";
import { GetObjectCommand } from "@aws-sdk/client-s3";
import { db } from "@/lib/db";
import { getStorage } from "@/lib/storage/r2";

export const runtime = "nodejs";

const headers = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
};

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slot: string }> },
) {
  const { userId } = await auth();

  if (!userId) {
    return new Response("Unauthorized", {
      status: 401,
      headers,
    });
  }

  const { slot } = await params;

  if (slot !== "logo" && slot !== "headshot") {
    return new Response("Not found", {
      status: 404,
      headers,
    });
  }

  try {
    const brand = await db.brandProfile.findFirst({
      where: {
        user: { clerkId: userId },
      },
      select: {
        logoKey: true,
        headshotKey: true,
      },
    });

    const Key =
      slot === "logo"
        ? brand?.logoKey
        : brand?.headshotKey;

    if (!Key) {
      return new Response("Not found", {
        status: 404,
        headers,
      });
    }

    const { client, bucket } = getStorage();

    const object = await client.send(
      new GetObjectCommand({
        Bucket: bucket,
        Key,
      }),
    );

    if (!object.Body) {
      return new Response("Not found", {
        status: 404,
        headers,
      });
    }

    return new Response(
      new Uint8Array(await object.Body.transformToByteArray()),
      {
        headers: {
          ...headers,
          "Content-Type": "image/webp",
        },
      },
    );
  } catch {
    return new Response("Image unavailable", {
      status: 502,
      headers,
    });
  }
}
import { GetObjectCommand } from "@aws-sdk/client-s3";
import { db } from "@/lib/db";
import { getStorage } from "@/lib/storage/r2";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const headers = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
};

export async function GET(
  _request: Request,
  {
    params,
  }: {
    params: Promise<{
      id: string;
      asset: string;
    }>;
  },
) {
  const { id, asset } = await params;

  try {
    const property = await db.property.findFirst({
      where: {
        id,
        status: "PUBLISHED",
      },
      select: {
        photos: {
          where: { id: asset },
          select: { objectKey: true },
        },
        user: {
          select: {
            brandProfile: {
              select: {
                logoKey: true,
                headshotKey: true,
              },
            },
          },
        },
      },
    });

    const brand = property?.user.brandProfile;

    const Key =
      asset === "logo"
        ? brand?.logoKey
        : asset === "headshot"
          ? brand?.headshotKey
          : property?.photos[0]?.objectKey;

    if (!property || !Key) {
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
      new Uint8Array(
        await object.Body.transformToByteArray(),
      ),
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
import { auth } from "@clerk/nextjs/server";
import { db } from "@/lib/db";

export const runtime = "nodejs";

const json = (body: object, status = 200) =>
  Response.json(body, {
    status,
    headers: {
      "Cache-Control": "no-store",
    },
  });

export async function POST(
  request: Request,
  {
    params,
  }: {
    params: Promise<{ propertyId: string }>;
  },
) {
  const { userId } = await auth();

  if (!userId) {
    return json({ error: "Please sign in again." }, 401);
  }

  if (
    request.headers.get("origin") !==
    new URL(request.url).origin
  ) {
    return json(
      { error: "Request origin is not allowed." },
      403,
    );
  }

  const reader = request.body?.getReader();

  if (!reader) {
    return json({ error: "Missing request body." }, 400);
  }

  const chunks: Uint8Array[] = [];
  let size = 0;

  try {
    while (true) {
      const { value, done } = await reader.read();

      if (done) break;

      size += value.length;

      if (size > 1024) {
        await reader.cancel();

        return json(
          { error: "Request too large." },
          413,
        );
      }

      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  let published: unknown;

  try {
    published = JSON.parse(
      Buffer.concat(chunks).toString(),
    ).published;
  } catch {
    return json({ error: "Invalid request." }, 400);
  }

  if (typeof published !== "boolean") {
    return json(
      { error: "Choose publish or unpublish." },
      400,
    );
  }

  const { propertyId: id } = await params;

  try {
    const result = await db.$transaction(async (tx) => {
      const owned = await tx.property.updateMany({
        where: {
          id,
          user: { clerkId: userId },
        },
        data: {
          updatedAt: new Date(),
        },
      });

      if (!owned.count) {
        return {
          error: "Property not found.",
          code: 404,
        };
      }

      const property = await tx.property.findUnique({
        where: { id },
        select: {
          _count: {
            select: {
              photos: true,
            },
          },
          user: {
            select: {
              brandProfile: {
                select: {
                  agentName: true,
                  email: true,
                },
              },
            },
          },
        },
      });

      if (
        published &&
        (
          !property?._count.photos ||
          !property.user.brandProfile?.agentName ||
          !property.user.brandProfile.email
        )
      ) {
        return {
          error:
            "Add a property photo and save your Brand Kit before publishing.",
          code: 400,
        };
      }

      await tx.property.update({
        where: { id },
        data: {
          status: published ? "PUBLISHED" : "DRAFT",
        },
      });

      return {
        status: published ? "PUBLISHED" : "DRAFT",
      };
    });

    return "error" in result
      ? json({ error: result.error }, result.code)
      : json(result);
  } catch {
    return json(
      {
        error:
          "Unable to change publication. Please try again.",
      },
      500,
    );
  }
}
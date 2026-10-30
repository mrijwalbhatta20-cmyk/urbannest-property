import { auth } from "@clerk/nextjs/server";
import { DeleteObjectsCommand } from "@aws-sdk/client-s3";
import { revalidatePath } from "next/cache";

import { db } from "@/lib/db";
import { getStorage } from "@/lib/storage/r2";
import {
  EnquiryError,
  json,
  readBody,
} from "@/server/enquiries/service";

export const runtime = "nodejs";

export async function DELETE(
  request: Request,
  {
    params,
  }: {
    params: Promise<{ propertyId: string }>;
  },
) {
  try {
    const { userId: clerkId } = await auth();

    if (!clerkId) {
      return json(
        { error: "Please sign in again." },
        401,
      );
    }

    const body = await readBody(request);

    if (body.confirmation !== "DELETE") {
      return json(
        { error: "Type DELETE to confirm." },
        400,
      );
    }

    const { propertyId } = await params;

    if (!/^[a-zA-Z0-9_-]{1,100}$/.test(propertyId)) {
      return json(
        { error: "Invalid property." },
        400,
      );
    }

    const user = await db.user.findUnique({
      where: { clerkId },
      select: { id: true },
    });

    if (!user) {
      return json(
        { error: "Property not found." },
        404,
      );
    }

    const job = await db.$transaction(
      async (tx) => {
        // Lock the owned property before collecting its photo keys.
        const owned = await tx.$queryRaw<{ id: string }[]>`
          SELECT "id"
          FROM "Property"
          WHERE "id" = ${propertyId}
            AND "userId" = ${user.id}
          FOR UPDATE
        `;

        if (!owned.length) {
          // Also supports retrying cleanup after the property is gone.
          return tx.propertyDeletionJob.findFirst({
            where: {
              id: propertyId,
              userId: user.id,
            },
          });
        }

        const property = await tx.property.findUniqueOrThrow({
          where: { id: propertyId },
          select: {
            title: true,
            photos: {
              select: { objectKey: true },
            },
          },
        });

        const pending = await tx.propertyDeletionJob.create({
          data: {
            id: propertyId,
            userId: user.id,
            title: property.title,
            objectKeys: property.photos.map(
              (photo) => photo.objectKey,
            ),
          },
        });

        // Database relations cascade to photo records,
        // enquiries and analytics.
        await tx.property.delete({
          where: { id: propertyId },
        });

        return pending;
      },
      {
        maxWait: 5000,
        timeout: 15000,
      },
    );

    if (!job) {
      return json(
        {
          error: "Property not found or already deleted.",
        },
        404,
      );
    }

    let cleanupPending = false;

    try {
      if (job.objectKeys.length) {
        const { client, bucket } = getStorage();
        const signal = AbortSignal.timeout(15000);

        for (
          let offset = 0;
          offset < job.objectKeys.length;
          offset += 1000
        ) {
          const result = await client.send(
            new DeleteObjectsCommand({
              Bucket: bucket,
              Delete: {
                Objects: job.objectKeys
                  .slice(offset, offset + 1000)
                  .map((Key) => ({ Key })),
                Quiet: true,
              },
            }),
            {
              abortSignal: signal,
            },
          );

          // HTTP success can still include individual object failures.
          if (result.Errors?.length) {
            throw new Error("Some photos were not removed.");
          }
        }
      }

      await db.propertyDeletionJob.deleteMany({
        where: {
          id: job.id,
          userId: user.id,
        },
      });
    } catch {
      // Keep the keys so cleanup can be retried after a restart.
      cleanupPending = true;

      console.error(
        "[UrbanNest] Property photo cleanup pending:",
        job.id,
      );
    }

    revalidatePath("/dashboard");
    revalidatePath("/dashboard/analytics");
    revalidatePath("/dashboard/enquiries");
    revalidatePath(`/p/${propertyId}`);

    return json({
      deleted: true,
      cleanupPending,
    });
  } catch (error) {
    if (error instanceof EnquiryError) {
      return json(
        { error: error.message },
        error.status,
      );
    }

    console.error("[UrbanNest] Property deletion failed.");

    return json(
      {
        error:
          "Could not complete the request. Refresh the dashboard before trying again.",
      },
      500,
    );
  }
}
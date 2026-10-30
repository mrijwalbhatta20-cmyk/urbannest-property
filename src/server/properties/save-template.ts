"use server";

import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { isPropertyTemplate } from "@/lib/property-templates";

export async function savePropertyTemplate(
  propertyId: string,
  template: string,
) {
  const { userId } = await auth();

  if (!userId) {
    return {
      ok: false,
      error: "Please sign in again.",
    };
  }

  if (
    typeof propertyId !== "string" ||
    !/^[a-zA-Z0-9_-]{1,128}$/.test(propertyId) ||
    !isPropertyTemplate(template)
  ) {
    return {
      ok: false,
      error: "Choose a valid property and template.",
    };
  }

  try {
    const result = await db.property.updateMany({
      where: {
        id: propertyId,
        user: {
          clerkId: userId,
        },
      },
      data: {
        websiteTemplate: template,
      },
    });

    if (!result.count) {
      return {
        ok: false,
        error: "Property not found.",
      };
    }
  } catch {
    return {
      ok: false,
      error: "The design could not be saved. Please try again.",
    };
  }

  revalidatePath(`/preview/properties/${propertyId}`);
  revalidatePath(`/dashboard/properties/${propertyId}/edit`);

  return { ok: true };
}
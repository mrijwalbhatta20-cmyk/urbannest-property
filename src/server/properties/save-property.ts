"use server";

import { parseWebsiteFields } from "@/server/properties/location";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { getOrCreateUser } from "@/lib/auth/get-or-create-user";
import { MARKETS, isMarketCode } from "@/lib/markets";
import {
  parsePropertyFields,
  PropertyInputError,
} from "@/lib/properties/editor";

type Result = { ok: true; id: string } | { ok: false; error: string };

export async function saveProperty(form: FormData): Promise<Result> {
  const user = await getOrCreateUser();
  let savedId: string;

  try {
    const data = { ...parsePropertyFields(form), ...parseWebsiteFields(form) };
    const propertyId = form.get("propertyId");

    if (typeof propertyId === "string" && propertyId) {
      if (propertyId.length > 128)
        throw new PropertyInputError("Property not found.");
      const updated = await db.property.updateMany({
        where: { id: propertyId, userId: user.id },
        data,
      });
      if (!updated.count) throw new PropertyInputError("Property not found.");
      savedId = propertyId;
    } else {
      const creationId = form.get("creationId");
      const market = form.get("market");
      if (
        typeof creationId !== "string" ||
        !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
          creationId,
        )
      ) {
        throw new PropertyInputError("Reload the form and try again.");
      }
      if (typeof market !== "string" || !isMarketCode(market)) {
        throw new PropertyInputError("Choose a supported property market.");
      }

      // A stable UUID makes a retried create request reuse the same draft.
      // Ownership is part of the upsert filter; IDs never grant access.
      const property = await db.property.upsert({
        where: { id: creationId, userId: user.id },
        create: {
          ...data,
          id: creationId,
          userId: user.id,
          market,
          currency: MARKETS[market].currency,
          status: "DRAFT",
        },
        update: data,
        select: { id: true },
      });
      savedId = property.id;
    }
  } catch (error) {
    if (error instanceof PropertyInputError)
      return { ok: false, error: error.message };
    console.error(
      "Property save failed:",
      error instanceof Error ? error.name : "UnknownError",
    );
    return {
      ok: false,
      error: "The property could not be saved. Please try again.",
    };
  }

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/properties");
  revalidatePath(`/p/${savedId}`);
  revalidatePath(`/dashboard/properties/${savedId}/edit`);
  return { ok: true, id: savedId };
}

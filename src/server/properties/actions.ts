"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getOrCreateUser } from "@/lib/auth/get-or-create-user";
import { MARKETS, isMarketCode } from "@/lib/markets";

type ActionState = {
  error: string;
};

function readText(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function validateBasics(
  title: string,
  city: string,
  price: string,
): string | null {
  if (title.length < 3 || title.length > 120) {
    return "Enter a property title between 3 and 120 characters.";
  }

  if (city.length < 2 || city.length > 80) {
    return "Enter a city between 2 and 80 characters.";
  }

  if (!/^\d{1,12}(\.\d{1,2})?$/.test(price) || Number(price) <= 0) {
    return "Enter a positive price with up to 12 digits and 2 decimal places. Omit commas.";
  }

  return null;
}

function logDatabaseError(operation: string, error: unknown) {
  const errorType = error instanceof Error ? error.name : "UnknownError";

  console.error(`${operation} failed: ${errorType}`);
}

export async function createProperty(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await getOrCreateUser();

  const title = readText(formData, "title");
  const city = readText(formData, "city");
  const price = readText(formData, "price");
  const market = readText(formData, "market");

  const validationError = validateBasics(title, city, price);

  if (validationError) {
    return { error: validationError };
  }

  if (!isMarketCode(market)) {
    return { error: "Select a supported market." };
  }

  try {
    await db.property.create({
      data: {
        userId: user.id,
        title,
        city,
        price,
        market,
        currency: MARKETS[market].currency,
      },
    });
  } catch (error) {
    logDatabaseError("Property creation", error);

    return {
      error: "We couldn't save your property. Please try again.",
    };
  }

  revalidatePath("/dashboard");
  redirect("/dashboard");
}

export async function updateProperty(
  propertyId: string,
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await getOrCreateUser();

  if (
    typeof propertyId !== "string" ||
    propertyId.length === 0 ||
    propertyId.length > 128
  ) {
    return { error: "Property not found or unavailable." };
  }

  const title = readText(formData, "title");
  const city = readText(formData, "city");
  const price = readText(formData, "price");
  const addressLine1 = readText(formData, "addressLine1");
  const region = readText(formData, "region");
  const postalCode = readText(formData, "postalCode");
  const bedrooms = readText(formData, "bedrooms");
  const bathrooms = readText(formData, "bathrooms");
  const floorArea = readText(formData, "floorArea");
  const floorAreaUnit = readText(formData, "floorAreaUnit");
  const description = readText(formData, "description");

  const validationError = validateBasics(title, city, price);

  if (validationError) {
    return { error: validationError };
  }

  if (
    addressLine1.length > 200 ||
    region.length > 100 ||
    postalCode.length > 20
  ) {
    return { error: "One of the address fields is too long." };
  }

  if (
    bedrooms !== "" &&
    (!/^\d{1,3}$/.test(bedrooms) || Number(bedrooms) > 100)
  ) {
    return { error: "Bedrooms must be a whole number from 0 to 100." };
  }

  if (
    bathrooms !== "" &&
    (!/^\d{1,3}(\.\d{1,2})?$/.test(bathrooms) ||
      Number(bathrooms) > 100)
  ) {
    return {
      error: "Bathrooms must be between 0 and 100, with up to 2 decimal places.",
    };
  }

  if (
    floorArea !== "" &&
    (!/^\d{1,10}(\.\d{1,2})?$/.test(floorArea) ||
      Number(floorArea) <= 0)
  ) {
    return {
      error: "Enter a positive floor area with up to 10 digits and 2 decimal places.",
    };
  }

  if (floorAreaUnit !== "SQ_FT" && floorAreaUnit !== "SQ_M") {
    return { error: "Select a valid floor area unit." };
  }

  if (description.length > 10000) {
    return { error: "Keep the description within 10,000 characters." };
  }

  try {
    const result = await db.property.updateMany({
      where: {
        id: propertyId,
        userId: user.id,
      },
      data: {
        title,
        city,
        price,
        addressLine1: addressLine1 || null,
        region: region || null,
        postalCode: postalCode || null,
        bedrooms: bedrooms === "" ? null : Number(bedrooms),
        bathrooms: bathrooms || null,
        floorArea: floorArea || null,
        floorAreaUnit,
        description: description || null,
      },
    });

    if (result.count === 0) {
      return { error: "Property not found or unavailable." };
    }
  } catch (error) {
    logDatabaseError("Property update", error);

    return {
      error: "We couldn't save your changes. Please try again.",
    };
  }

  revalidatePath("/dashboard");
  revalidatePath(`/dashboard/properties/${propertyId}/edit`);
  redirect("/dashboard");
}
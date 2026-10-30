import type { LocationValue } from "@/lib/property-location";
export type PropertyEditorValues = {
  propertyLocation?: LocationValue;
  listingIntent?: string;
  parking?: string;
  features?: string[];
  id: string;
  title: string;
  market: string;
  city: string;
  price: string;
  addressLine1: string;
  region: string;
  postalCode: string;
  bedrooms: string;
  bathrooms: string;
  floorArea: string;
  floorAreaUnit: string;
  description: string;
  coverPhotoId: string | null;
  photos: SavedPhoto[];
};

export type SavedPhoto = {
  category?: string;
  caption?: string | null;
  id: string;
  filename: string;
  altText: string | null;
};

export const MAX_PHOTOS = 20;
export const MAX_PHOTO_BYTES = 3 * 1024 * 1024;

export class PropertyInputError extends Error {}

function text(form: FormData, key: string, max: number) {
  const value = form.get(key);
  if (value != null && typeof value !== "string") {
    throw new PropertyInputError(`Invalid ${key}.`);
  }
  const result = typeof value === "string" ? value.trim() : "";
  if (result.length > max) {
    throw new PropertyInputError(
      `${key} is too long (maximum ${max} characters).`,
    );
  }
  return result;
}

export function parsePropertyFields(form: FormData) {
  const title = text(form, "title", 120);
  const city = text(form, "city", 80);
  const price = text(form, "price", 20);
  const bedrooms = text(form, "bedrooms", 8);
  const bathrooms = text(form, "bathrooms", 8);
  const floorArea = text(form, "floorArea", 16);
  const floorAreaUnit = text(form, "floorAreaUnit", 10);

  if (title.length < 3)
    throw new PropertyInputError("Enter a title of at least 3 characters.");
  if (city.length < 2)
    throw new PropertyInputError("Enter the property's city.");
  if (!/^\d{1,12}(\.\d{1,2})?$/.test(price) || Number(price) <= 0) {
    throw new PropertyInputError(
      "Enter a positive price with up to 2 decimal places.",
    );
  }
  if (bedrooms && (!/^\d{1,3}$/.test(bedrooms) || Number(bedrooms) > 100)) {
    throw new PropertyInputError(
      "Bedrooms must be a whole number from 0 to 100.",
    );
  }
  if (
    bathrooms &&
    (!/^\d{1,3}(\.\d{1,2})?$/.test(bathrooms) || Number(bathrooms) > 100)
  ) {
    throw new PropertyInputError("Bathrooms must be between 0 and 100.");
  }
  if (
    floorArea &&
    (!/^\d{1,10}(\.\d{1,2})?$/.test(floorArea) || Number(floorArea) <= 0)
  ) {
    throw new PropertyInputError(
      "Enter a positive floor area with up to 2 decimal places.",
    );
  }
  if (floorAreaUnit !== "SQ_FT" && floorAreaUnit !== "SQ_M") {
    throw new PropertyInputError("Choose a valid floor-area unit.");
  }

  return {
    title,
    city,
    price,
    addressLine1: text(form, "addressLine1", 200) || null,
    region: text(form, "region", 100) || null,
    postalCode: text(form, "postalCode", 20) || null,
    bedrooms: bedrooms ? Number(bedrooms) : null,
    bathrooms: bathrooms || null,
    floorArea: floorArea || null,
    floorAreaUnit: floorAreaUnit as "SQ_FT" | "SQ_M",
    description: text(form, "description", 10000) || null,
  };
}

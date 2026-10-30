import "server-only";
import { PropertyInputError } from "@/lib/properties/editor";
import { FEATURES, hasPin, type LocationValue } from "@/lib/property-location";
function text(v: unknown, max: number) {
  if (typeof v !== "string" || v.length > max || /[\u0000-\u001f]/.test(v))
    throw new PropertyInputError("Check the property location fields.");
  return v.trim();
}
export function validateLocation(input: unknown): LocationValue {
  if (!input || typeof input !== "object")
    throw new PropertyInputError("Pin the property location to continue.");
  const v = input as Record<string, unknown>;
  if (!hasPin({ lat: v.lat as number, lng: v.lng as number }))
    throw new PropertyInputError("Pin the property location to continue.");
  if (typeof v.showExactLocation !== "boolean")
    throw new PropertyInputError("Choose a location privacy setting.");
  const c = v.addressComponents;
  if (!c || typeof c !== "object")
    throw new PropertyInputError("Check the address fields.");
  const a = c as Record<string, unknown>;
  const formattedAddress = text(v.formattedAddress, 500);
  if (!formattedAddress)
    throw new PropertyInputError("Enter the property's address.");
  return {
    lat: Number(Number(v.lat).toFixed(7)),
    lng: Number(Number(v.lng).toFixed(7)),
    placeId: text(v.placeId, 300),
    formattedAddress,
    showExactLocation: v.showExactLocation,
    addressComponents: {
      street: text(a.street, 200),
      city: text(a.city, 80),
      region: text(a.region, 100),
      postalCode: text(a.postalCode, 20),
      country: text(a.country, 100),
    },
  };
}
export function locationData(v: LocationValue) {
  return {
    latitude: v.lat!,
    longitude: v.lng!,
    placeId: v.placeId || null,
    formattedAddress: v.formattedAddress,
    addressComponents: v.addressComponents,
    showExactLocation: v.showExactLocation,
  };
}
export function parseWebsiteFields(form: FormData) {
  let input: unknown;
  const raw = form.get("propertyLocation");
  if (typeof raw !== "string" || raw.length > 5000)
    throw new PropertyInputError("Pin the property location to continue.");
  try {
    input = JSON.parse(raw);
  } catch {
    throw new PropertyInputError("Check the property location.");
  }
  const location = validateLocation(input);
  const listingIntent = form.get("listingIntent");
  if (!["SALE", "RENT", "SOLD"].includes(String(listingIntent)))
    throw new PropertyInputError("Choose a listing status.");
  const rawParking = String(form.get("parking") ?? "").trim();
  if (rawParking && (!/^\d{1,3}$/.test(rawParking) || Number(rawParking) > 100))
    throw new PropertyInputError("Parking must be from 0 to 100.");
  const features = [...new Set(form.getAll("features").map(String))];
  if (features.some((f) => !Object.hasOwn(FEATURES, f)))
    throw new PropertyInputError("Choose valid features.");
  return {
    ...locationData(location),
    listingIntent: String(listingIntent),
    parking: rawParking ? Number(rawParking) : null,
    features,
  };
}

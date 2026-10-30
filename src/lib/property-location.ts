export type LocationValue = {
  lat: number | null;
  lng: number | null;
  placeId: string;
  formattedAddress: string;
  addressComponents: {
    street: string;
    city: string;
    region: string;
    postalCode: string;
    country: string;
  };
  showExactLocation: boolean;
};
export type PublicLocation = {
  lat: number;
  lng: number;
  address: string;
  exact: boolean;
  radius: number;
};
export const emptyLocation: LocationValue = {
  lat: null,
  lng: null,
  placeId: "",
  formattedAddress: "",
  addressComponents: {
    street: "",
    city: "",
    region: "",
    postalCode: "",
    country: "",
  },
  showExactLocation: false,
};
export const PHOTO_CATEGORIES = {
  OTHER: "Other",
  EXTERIOR: "Exterior",
  LIVING: "Living",
  BEDROOM: "Bedroom",
  OUTDOOR: "Outdoor",
  FLOOR_PLAN: "Floor plan",
} as const;
export const FEATURES = {
  pool: "Pool",
  garage: "Garage",
  garden: "Garden",
  smart_home: "Smart home",
  balcony: "Balcony",
  air_conditioning: "Air conditioning",
  security: "Security",
  elevator: "Elevator",
} as const;
export function hasPin(
  v: Pick<LocationValue, "lat" | "lng">,
): v is typeof v & { lat: number; lng: number } {
  return (
    typeof v.lat === "number" &&
    Number.isFinite(v.lat) &&
    Math.abs(v.lat) <= 90 &&
    typeof v.lng === "number" &&
    Number.isFinite(v.lng) &&
    Math.abs(v.lng) <= 180
  );
}
// Cell centres rather than an exact-centred circle: public clients never receive the true pin.
// 400m cells have a corner distance < 300m at all latitudes.
export function publicLocation(
  v: LocationValue,
  area: string,
): PublicLocation | null {
  if (!hasPin(v)) return null;
  if (v.showExactLocation)
    return {
      lat: v.lat,
      lng: v.lng,
      address: v.formattedAddress,
      exact: true,
      radius: 0,
    };
  const latStep = 400 / 111320;
  const lat = Math.max(
    -89.998,
    Math.min(89.998, (Math.floor(v.lat / latStep) + 0.5) * latStep),
  );
  const lngStep = Math.min(
    360,
    400 / (111320 * Math.max(0.00001, Math.cos((v.lat * Math.PI) / 180))),
  );
  const lng =
    (((Math.floor(v.lng / lngStep) + 0.5) * lngStep + 540) % 360) - 180;
  return {
    lat: Number(lat.toFixed(7)),
    lng: Number(lng.toFixed(7)),
    address: area,
    exact: false,
    radius: 300,
  };
}
export function monthlyPayment(
  price: number,
  downPercent: number,
  rate: number,
  years: number,
) {
  const principal = Math.max(0, price * (1 - downPercent / 100)),
    n = Math.max(1, years * 12),
    r = rate / 1200;
  return r === 0 ? principal / n : (principal * r) / (1 - Math.pow(1 + r, -n));
}

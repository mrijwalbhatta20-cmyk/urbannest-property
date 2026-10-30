"use client";
import { useEffect, useRef, useState } from "react";
import {
  emptyLocation,
  hasPin,
  type LocationValue,
} from "@/lib/property-location";
import { loadGoogleMaps } from "./google-loader";
import PropertyMap from "./property-map";
const input =
  "mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-base text-stone-900";
export default function LocationPicker({
  value,
  onChange,
  onContinue,
}: {
  value: LocationValue;
  onChange: (v: LocationValue) => void;
  onContinue: () => void;
}) {
  const search = useRef<HTMLDivElement>(null),
    current = useRef(value),
    change = useRef(onChange),
    sequence = useRef(0);
  current.current = value;
  change.current = onChange;
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [latText, setLatText] = useState(value.lat?.toString() ?? ""),
    [lngText, setLngText] = useState(value.lng?.toString() ?? "");
  useEffect(() => {
    setLatText(value.lat?.toString() ?? "");
    setLngText(value.lng?.toString() ?? "");
  }, [value.lat, value.lng]);
  function update(v: Partial<LocationValue>) {
    sequence.current++;
    onChange({ ...value, ...v });
  }
  useEffect(() => {
    let disposed = false,
      widget: google.maps.places.PlaceAutocompleteElement | undefined;
    async function init() {
      try {
        await loadGoogleMaps();
        const { PlaceAutocompleteElement } = (await google.maps.importLibrary(
          "places",
        )) as google.maps.PlacesLibrary;
        if (disposed || !search.current) return;
        widget = new PlaceAutocompleteElement({});
        widget.setAttribute("aria-label", "Search property location");
        widget.addEventListener("gmp-error", () =>
          setError(
            "Address search is unavailable. Pin the map and enter the address manually.",
          ),
        );
        search.current.replaceChildren(widget);
        widget.addEventListener("gmp-select", async (event) => {
          const ticket = ++sequence.current;
          try {
            const e = event as Event & {
              placePrediction: google.maps.places.PlacePrediction;
            };
            const place = e.placePrediction.toPlace();
            await place.fetchFields({
              fields: [
                "location",
                "formattedAddress",
                "addressComponents",
                "id",
              ],
            });
            if (disposed || ticket !== sequence.current || !place.location)
              return;
            const parts = place.addressComponents ?? [];
            const part = (type: string) =>
              parts.find((p) => p.types.includes(type))?.longText ?? "";
            change.current({
              ...current.current,
              lat: place.location.lat(),
              lng: place.location.lng(),
              placeId: place.id,
              formattedAddress: place.formattedAddress ?? "",
              addressComponents: {
                street: [part("street_number"), part("route")]
                  .filter(Boolean)
                  .join(" "),
                city:
                  part("locality") ||
                  part("postal_town") ||
                  part("administrative_area_level_2"),
                region: part("administrative_area_level_1"),
                postalCode: part("postal_code"),
                country: part("country"),
              },
            });
            setError("");
          } catch {
            if (!disposed)
              setError(
                "Address search failed. Pin the map and enter the address manually.",
              );
          }
        });
      } catch {
        if (!disposed) {
          if (search.current)
            search.current.textContent = "Address search unavailable";
          setError(
            "Address search is unavailable. You can still pin the map or enter coordinates and an address.",
          );
        }
      }
    }
    void init();
    return () => {
      disposed = true;
      widget?.remove();
    };
  }, []);
  async function pick(lat: number, lng: number) {
    const ticket = ++sequence.current;
    const next = { ...current.current, lat, lng, placeId: "" };
    change.current(next);
    setError("");
    try {
      await loadGoogleMaps();
      const { Geocoder } = (await google.maps.importLibrary(
        "geocoding",
      )) as google.maps.GeocodingLibrary;
      const result = await new Geocoder().geocode({ location: { lat, lng } });
      if (ticket !== sequence.current) return;
      const address = result.results[0];
      if (!address) return;
      const part = (type: string) =>
        address.address_components.find((p) => p.types.includes(type))
          ?.long_name ?? "";
      change.current({
        ...current.current,
        lat,
        lng,
        formattedAddress: address.formatted_address,
        placeId: address.place_id,
        addressComponents: {
          street: [part("street_number"), part("route")]
            .filter(Boolean)
            .join(" "),
          city:
            part("locality") ||
            part("postal_town") ||
            part("administrative_area_level_2"),
          region: part("administrative_area_level_1"),
          postalCode: part("postal_code"),
          country: part("country"),
        },
      });
    } catch {
      if (ticket === sequence.current)
        setError(
          "Pin saved locally. Automatic address lookup is unavailable; enter or confirm the address below.",
        );
    }
  }
  function locate() {
    if (!navigator.geolocation) {
      setError(
        "Location access is unavailable. Search or pin the map manually.",
      );
      return;
    }
    setBusy(true);
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setBusy(false);
        void pick(p.coords.latitude, p.coords.longitude);
      },
      () => {
        setBusy(false);
        setError(
          "Location access was denied or unavailable. Your saved pin is unchanged; search or pin the map manually.",
        );
      },
      { timeout: 10000, maximumAge: 60000 },
    );
  }
  const point = hasPin(value) ? value : { ...value, lat: 27.7172, lng: 85.324 };
  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-5 text-stone-900 sm:p-8">
      <p className="text-xs font-medium uppercase tracking-widest text-stone-500">
        Step 1 of 2
      </p>
      <h2 className="mt-2 text-2xl font-semibold">Property location</h2>
      <p className="my-3 text-sm text-stone-500">
        Search for the property, click the map or drag the pin. Confirm the
        address before continuing.
      </p>
      <div ref={search} className="mb-3 min-h-12">
        <p className="text-sm text-stone-500">Loading address search…</p>
      </div>
      <button
        type="button"
        disabled={busy}
        onClick={locate}
        className="mb-4 min-h-11 rounded-lg border px-4 py-2"
      >
        {busy ? "Locating…" : "Use my current location"}
      </button>
      {!hasPin(value) && (
        <p className="mb-2 text-xs text-stone-500">
          Starting map view only—no property location has been selected.
        </p>
      )}
      <PropertyMap
        location={{
          lat: point.lat!,
          lng: point.lng!,
          address: value.formattedAddress || "Choose your property location",
          exact: true,
          radius: 0,
        }}
        onPick={pick}
      />
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <label className="sm:col-span-2">
          Formatted address
          <input
            className={input}
            maxLength={500}
            value={value.formattedAddress}
            onChange={(e) => update({ formattedAddress: e.target.value })}
          />
        </label>
        {Object.keys(emptyLocation.addressComponents).map((k) => {
          const key = k as keyof LocationValue["addressComponents"];
          return (
            <label key={key} className="capitalize">
              {key === "postalCode" ? "Postal code" : key}
              <input
                className={input}
                maxLength={
                  key === "street"
                    ? 200
                    : key === "postalCode"
                      ? 20
                      : key === "city"
                        ? 80
                        : 100
                }
                value={value.addressComponents[key]}
                onChange={(e) =>
                  update({
                    addressComponents: {
                      ...value.addressComponents,
                      [key]: e.target.value,
                    },
                  })
                }
              />
            </label>
          );
        })}
        <label>
          Latitude
          <input
            className={input}
            inputMode="decimal"
            value={latText}
            onChange={(e) => setLatText(e.target.value)}
          />
        </label>
        <label>
          Longitude
          <input
            className={input}
            inputMode="decimal"
            value={lngText}
            onChange={(e) => setLngText(e.target.value)}
          />
        </label>
        <button
          type="button"
          className="rounded-lg border px-3 py-2 sm:col-span-2"
          onClick={() => {
            const v = {
              lat: latText.trim() ? Number(latText) : null,
              lng: lngText.trim() ? Number(lngText) : null,
            };
            if (!hasPin(v)) {
              setError(
                "Enter latitude from −90 to 90 and longitude from −180 to 180.",
              );
              return;
            }
            void pick(v.lat, v.lng);
          }}
        >
          Set pin from coordinates
        </button>
        <label className="sm:col-span-2">
          Place ID (optional)
          <input
            className={input}
            maxLength={300}
            value={value.placeId}
            onChange={(e) => update({ placeId: e.target.value })}
          />
        </label>
      </div>
      <fieldset className="mt-5 space-y-3">
        <legend className="mb-3 font-medium">Public location privacy</legend>
        <label className="flex gap-2">
          <input
            type="radio"
            checked={value.showExactLocation}
            onChange={() => update({ showExactLocation: true })}
          />
          Show exact location
        </label>
        <label className="flex gap-2">
          <input
            type="radio"
            checked={!value.showExactLocation}
            onChange={() => update({ showExactLocation: false })}
          />
          Show approximate area (300 m circle)
        </label>
        <p className="text-xs text-stone-500">
          Approximate mode hides the street address and exact coordinates from
          public pages. Avoid including the address in your title, description
          or photos.
        </p>
      </fieldset>
      {error && (
        <p role="alert" className="mt-4 text-sm text-red-700">
          {error}
        </p>
      )}
      <button
        type="button"
        className="mt-5 min-h-11 rounded-lg bg-[#25483e] px-5 py-3 font-medium text-white"
        onClick={() => {
          if (!hasPin(value)) {
            setError("Pin the property location to continue.");
            return;
          }
          if (!value.formattedAddress.trim()) {
            setError("Enter the property's address.");
            return;
          }
          setError("");
          onContinue();
        }}
      >
        Continue to details and photos →
      </button>
    </section>
  );
}

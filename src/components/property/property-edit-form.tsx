"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { updateProperty } from "@/server/properties/actions";

type EditableProperty = {
  id: string;
  currency: string;
  title: string;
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
};

const fields = [
  ["title", "Property title", 120],
  ["city", "City", 80],
  ["price", "Asking price", 15],
  ["addressLine1", "Street address", 200],
  ["region", "State / province / region", 100],
  ["postalCode", "Postal / ZIP code", 20],
  ["bedrooms", "Bedrooms", 3],
  ["bathrooms", "Bathrooms", 6],
  ["floorArea", "Floor area", 13],
] as const;

const inputClass =
  "mt-2 w-full rounded-lg border border-stone-300 bg-white px-4 py-3 text-base outline-none focus:border-stone-900 focus:ring-1 focus:ring-stone-900";

export default function PropertyEditForm({
  property,
}: {
  property: EditableProperty;
}) {
  const [values, setValues] = useState(property);

  const [state, formAction, pending] = useActionState(
    updateProperty.bind(null, property.id),
    { error: "" },
  );

  function setField(name: keyof EditableProperty, value: string) {
    setValues((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  return (
    <form
      action={formAction}
      aria-busy={pending}
      className="mt-8 rounded-xl border border-stone-200 bg-white p-6"
    >
      <fieldset disabled={pending}>
        <legend className="sr-only">Edit property details</legend>

        <p className="mb-6 text-sm text-stone-600">
          Title, city, and price are required. Leave unknown details blank.
        </p>

        <div className="grid gap-6 sm:grid-cols-2">
          {fields.map(([name, label, maxLength]) => (
            <div key={name}>
              <label htmlFor={name} className="text-sm font-medium">
                {label}
                {name === "price" && ` (${property.currency})`}
              </label>

              <input
                id={name}
                name={name}
                type="text"
                maxLength={maxLength}
                required={["title", "city", "price"].includes(name)}
                inputMode={
                  ["price", "bathrooms", "floorArea"].includes(name)
                    ? "decimal"
                    : name === "bedrooms"
                      ? "numeric"
                      : "text"
                }
                value={values[name]}
                onChange={(event) => setField(name, event.target.value)}
                className={inputClass}
              />
            </div>
          ))}

          <div>
            <label htmlFor="floorAreaUnit" className="text-sm font-medium">
              Floor area unit
            </label>

            <select
              id="floorAreaUnit"
              name="floorAreaUnit"
              value={values.floorAreaUnit}
              onChange={(event) =>
                setField("floorAreaUnit", event.target.value)
              }
              className={inputClass}
            >
              <option value="SQ_FT">Square feet (sq ft)</option>
              <option value="SQ_M">Square metres (m²)</option>
            </select>

            <p className="mt-2 text-sm text-stone-600">
              Changing the unit does not convert the area.
            </p>
          </div>
        </div>

        <div className="mt-6">
          <label htmlFor="description" className="text-sm font-medium">
            Property description
          </label>

          <textarea
            id="description"
            name="description"
            rows={7}
            maxLength={10000}
            value={values.description}
            onChange={(event) =>
              setField("description", event.target.value)
            }
            className={inputClass}
          />
        </div>

        {state.error && (
          <p
            role="alert"
            className="mt-6 rounded-lg bg-red-50 p-4 text-sm text-red-700"
          >
            {state.error}
          </p>
        )}

        <div className="mt-6 flex flex-wrap items-center gap-4">
          <button
            type="submit"
            className="rounded-lg bg-stone-900 px-5 py-3 font-medium text-white hover:bg-stone-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stone-900 disabled:cursor-wait disabled:opacity-60"
          >
            {pending ? "Saving…" : "Save changes"}
          </button>

          <Link
            href="/dashboard"
            className="text-sm text-stone-600 hover:underline"
          >
            Cancel
          </Link>
        </div>
      </fieldset>
    </form>
  );
}
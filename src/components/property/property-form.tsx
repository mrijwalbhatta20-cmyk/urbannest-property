"use client";

import { useActionState, useState } from "react";
import { createProperty } from "@/server/properties/actions";
import { MARKETS, type MarketCode } from "@/lib/markets";

const fields = [
  {
    name: "title",
    label: "Property title",
    placeholder: "Modern apartment with a private terrace",
    maxLength: 120,
  },
  {
    name: "city",
    label: "City",
    placeholder: "Enter the city",
    maxLength: 80,
  },
  {
    name: "price",
    label: "Asking price",
    placeholder: "1250000",
    maxLength: 15,
  },
] as const;

const inputClass =
  "mt-2 w-full rounded-lg border border-stone-300 bg-white px-4 py-3 text-base outline-none focus:border-stone-900 focus:ring-1 focus:ring-stone-900";

export default function PropertyForm() {
  const [state, formAction, pending] = useActionState(
    createProperty,
    { error: "" },
  );

  const [market, setMarket] = useState<MarketCode>("US");
  const [values, setValues] = useState({
    title: "",
    city: "",
    price: "",
  });

  return (
    <form
      action={formAction}
      aria-busy={pending}
      className="mt-8 rounded-xl border border-stone-200 bg-white p-6"
    >
      <fieldset disabled={pending} className="space-y-6">
        <legend className="sr-only">Property information</legend>

        <div>
          <label htmlFor="market" className="text-sm font-medium">
            Property market
          </label>

          <select
            id="market"
            name="market"
            value={market}
            onChange={(event) =>
              setMarket(event.target.value as MarketCode)
            }
            className={inputClass}
          >
            {Object.entries(MARKETS).map(([code, config]) => (
              <option key={code} value={code}>
                {config.name} ({config.currency})
              </option>
            ))}
          </select>
        </div>

        {fields.map((field) => (
          <div key={field.name}>
            <label htmlFor={field.name} className="text-sm font-medium">
              {field.label}
              {field.name === "price" && ` (${MARKETS[market].currency})`}
            </label>

            <input
              id={field.name}
              name={field.name}
              type="text"
              required
              maxLength={field.maxLength}
              inputMode={field.name === "price" ? "decimal" : undefined}
              placeholder={field.placeholder}
              value={values[field.name]}
              onChange={(event) =>
                setValues((previous) => ({
                  ...previous,
                  [field.name]: event.target.value,
                }))
              }
              className={inputClass}
            />
          </div>
        ))}

        {state.error && (
          <p role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-700">
            {state.error}
          </p>
        )}

        <button
          type="submit"
          className="rounded-lg bg-stone-900 px-5 py-3 font-medium text-white hover:bg-stone-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stone-900 disabled:cursor-wait disabled:opacity-60"
        >
          {pending ? "Saving…" : "Save draft"}
        </button>
      </fieldset>
    </form>
  );
}
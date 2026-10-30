"use client";

import {
  createContext,
  useContext,
  useRef,
  useState,
} from "react";
import type { FormEvent, ReactNode } from "react";

const PropertyId = createContext<string | null>(null);

export function PropertyEnquiryProvider({
  propertyId,
  children,
}: {
  propertyId: string;
  children: ReactNode;
}) {
  return (
    <PropertyId.Provider value={propertyId}>
      {children}
    </PropertyId.Provider>
  );
}

export default function PropertyEnquiryForm() {
  const propertyId = useContext(PropertyId);

  const [kind, setKind] = useState("GENERAL");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  const locked = useRef(false);
  const attempt = useRef({ body: "", id: "" });
  const success = useRef<HTMLHeadingElement>(null);

  // Private template previews cannot create real enquiries.
  if (!propertyId) return null;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (locked.current) return;

    const values = new FormData(event.currentTarget);

    const payload = {
      name: values.get("name"),
      email: values.get("email"),
      phone: values.get("phone"),
      message: values.get("message"),
      kind,
      preferredDate: values.get("preferredDate") ?? "",
      consent: values.get("consent") === "on",
      website: values.get("website") ?? "",
    };

    const serialized = JSON.stringify(payload);

    // Reuse the ID when retrying an unchanged submission.
    if (attempt.current.body !== serialized) {
      attempt.current = {
        body: serialized,
        id: crypto.randomUUID(),
      };
    }

    locked.current = true;
    setBusy(true);
    setError("");

    try {
      const response = await fetch(
        `/api/public/properties/${encodeURIComponent(propertyId!)}/enquiries`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            ...payload,
            requestId: attempt.current.id,
          }),
        },
      );

      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          result.error || "Unable to send. Please try again.",
        );
      }

      setSent(true);

      requestAnimationFrame(() => {
        success.current?.focus();
      });
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Unable to send. Please try again.",
      );
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }

  const control =
    "mt-2 w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-base text-stone-900 focus:outline-2 focus:outline-offset-2 focus:outline-[#25483e]";

  return (
    <div className="border-t border-stone-200 p-7 sm:p-10">
      {sent ? (
        <div role="status">
          <h3
            ref={success}
            tabIndex={-1}
            className="text-xl font-semibold"
          >
            Your enquiry has been sent.
          </h3>

          <p className="mt-3 text-sm leading-6 text-stone-600">
            The agent can now see your message in their inbox.{" "}
            {kind === "VIEWING" &&
              "Your viewing is requested, not booked. The agent will need to confirm the date and time."}
          </p>
        </div>
      ) : (
        <form onSubmit={submit}>
          <h3 className="text-xl font-semibold">
            Enquire about this property
          </h3>

          <p className="mt-2 text-sm text-stone-600">
            Ask a question or request a viewing.
          </p>

          <fieldset
            disabled={busy}
            className="mt-6 space-y-5 disabled:opacity-60"
          >
            <legend className="sr-only">
              Your enquiry details
            </legend>

            <label className="block text-sm font-medium">
              Enquiry type
              <select
                value={kind}
                onChange={(event) => setKind(event.target.value)}
                className={control}
              >
                <option value="GENERAL">Ask a question</option>
                <option value="VIEWING">Request a viewing</option>
              </select>
            </label>

            <div className="grid gap-5 sm:grid-cols-2">
              <label className="block text-sm font-medium">
                Name
                <input
                  name="name"
                  required
                  minLength={2}
                  maxLength={120}
                  autoComplete="name"
                  className={control}
                />
              </label>

              <label className="block text-sm font-medium">
                Email
                <input
                  name="email"
                  type="email"
                  required
                  maxLength={254}
                  autoComplete="email"
                  className={control}
                />
              </label>
            </div>

            <label className="block text-sm font-medium">
              Phone (optional)
              <input
                name="phone"
                type="tel"
                maxLength={40}
                autoComplete="tel"
                className={control}
              />
            </label>

            {kind === "VIEWING" && (
              <label className="block text-sm font-medium">
                Preferred viewing date
                <input
                  name="preferredDate"
                  type="date"
                  required
                  min={new Date().toISOString().slice(0, 10)}
                  max={new Date(Date.now() + 180 * 86400000)
                    .toISOString()
                    .slice(0, 10)}
                  className={control}
                />

                <span className="mt-2 block text-xs font-normal text-stone-600">
                  This is a request. The agent will confirm the
                  date and local time with you.
                </span>
              </label>
            )}

            <label className="block text-sm font-medium">
              Message
              <textarea
                name="message"
                required
                minLength={10}
                maxLength={3000}
                rows={4}
                className={control}
              />
            </label>

            <div hidden aria-hidden="true">
              <label>
                Leave this empty
                <input
                  name="website"
                  tabIndex={-1}
                  autoComplete="off"
                />
              </label>
            </div>

            <label className="flex items-start gap-3 text-sm leading-6 text-stone-600">
              <input
                name="consent"
                type="checkbox"
                required
                className="mt-1 shrink-0"
              />
              <span>
                I agree to share these details with the listing
                agent so they can respond to my enquiry.
              </span>
            </label>

            <button
              type="submit"
              className="rounded-lg bg-[#25483e] px-6 py-3 text-sm font-medium text-white"
            >
              {busy
                ? "Sending…"
                : kind === "VIEWING"
                  ? "Request a viewing"
                  : "Send enquiry"}
            </button>
          </fieldset>

          {error && (
            <p role="alert" className="mt-4 text-sm text-red-700">
              {error}
            </p>
          )}
        </form>
      )}
    </div>
  );
}
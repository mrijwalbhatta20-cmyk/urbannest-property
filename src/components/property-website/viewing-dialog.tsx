"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useEnquiryPropertyId } from "@/components/enquiries/property-enquiry-form";
export default function ViewingDialog({
  viewing,
  onClose,
}: {
  viewing: boolean;
  onClose: () => void;
}) {
  const propertyId = useEnquiryPropertyId(),
    dialog = useRef<HTMLDialogElement>(null),
    attempt = useRef({ body: "", id: "" }),
    locked = useRef(false);
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [sent, setSent] = useState(false);
  useEffect(() => {
    dialog.current?.showModal();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (locked.current || !propertyId) return;
    const data = new FormData(e.currentTarget);
    const date = String(data.get("preferredDate") ?? "");
    const payload = {
      name: data.get("name"),
      email: data.get("email"),
      phone: data.get("phone"),
      message: data.get("message"),
      preferredDate: date,
      kind: date ? "VIEWING" : "GENERAL",
      consent: data.get("consent") === "on",
      website: data.get("website") ?? "",
    };
    const body = JSON.stringify(payload);
    if (body !== attempt.current.body)
      attempt.current = { body, id: crypto.randomUUID() };
    locked.current = true;
    setBusy(true);
    setError("");
    try {
      const response = await fetch(
        `/api/public/properties/${encodeURIComponent(propertyId)}/enquiries`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...payload, requestId: attempt.current.id }),
        },
      );
      const result = await response.json().catch(() => ({}));
      if (!response.ok)
        throw new Error(result.error || "Unable to send. Please try again.");
      setSent(true);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to send.");
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }
  return (
    <dialog
      ref={dialog}
      className="un-enquiry-dialog"
      aria-labelledby="un-enquiry-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onClose();
      }}
    >
      <button
        className="un-dialog-close"
        type="button"
        disabled={busy}
        onClick={onClose}
        aria-label="Close enquiry"
      >
        ×
      </button>
      <h2 id="un-enquiry-title">
        {viewing ? "Request a viewing" : "Enquire about this property"}
      </h2>
      {!propertyId ? (
        <p>
          Enquiries are disabled in the design preview. Open the published
          website to send one.
        </p>
      ) : sent ? (
        <div role="status">
          <h3>Your enquiry has been sent.</h3>
          <p>
            The agent can see it in their inbox. A requested viewing is not a
            confirmed booking.
          </p>
          <button type="button" onClick={onClose}>
            Done
          </button>
        </div>
      ) : (
        <form onSubmit={submit}>
          <p>
            A viewing date is a request. The agent will confirm availability and
            local time.
          </p>
          <fieldset disabled={busy}>
            <label>
              Name
              <input
                name="name"
                autoComplete="name"
                required
                minLength={2}
                maxLength={120}
              />
            </label>
            <label>
              Email
              <input
                name="email"
                type="email"
                autoComplete="email"
                required
                maxLength={254}
              />
            </label>
            <label>
              Phone (optional)
              <input
                name="phone"
                type="tel"
                autoComplete="tel"
                maxLength={40}
              />
            </label>
            <label>
              Preferred viewing date {viewing ? "" : "(optional)"}
              <input
                name="preferredDate"
                type="date"
                required={viewing}
                min={new Date().toISOString().slice(0, 10)}
                max={new Date(Date.now() + 180 * 86400000)
                  .toISOString()
                  .slice(0, 10)}
              />
            </label>
            <label>
              Message
              <textarea
                name="message"
                required
                minLength={10}
                maxLength={3000}
                rows={4}
              />
            </label>
            <div hidden aria-hidden="true">
              <input name="website" tabIndex={-1} autoComplete="off" />
            </div>
            <label className="un-consent">
              <input type="checkbox" name="consent" required />I agree to share
              these details with the listing agent so they can respond.
            </label>
            <button type="submit">
              {busy
                ? "Sending…"
                : viewing
                  ? "Request a viewing"
                  : "Send enquiry"}
            </button>
          </fieldset>
          {error && (
            <p role="alert" className="un-error">
              {error}
            </p>
          )}
        </form>
      )}
    </dialog>
  );
}

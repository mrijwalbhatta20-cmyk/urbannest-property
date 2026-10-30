"use client";

import AppIcon from "@/components/ui/app-icon";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";

type Status = "NEW" | "CONTACTED" | "CLOSED";

export default function EnquiryStatus({
  id,
  initial,
}: {
  id: string;
  initial: Status;
}) {
  const router = useRouter();

  const [status, setStatus] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const lock = useRef(false);

  async function change(next: Status) {
    if (lock.current) return;

    lock.current = true;
    setBusy(true);
    setError("");

    try {
      const response = await fetch(`/api/enquiries/${id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ status: next }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data.error || "Unable to change status.",
        );
      }

      setStatus(next);
      router.refresh();
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Unable to change status.",
      );
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  const tone = status === "NEW" ? "border-[#eadfc8] bg-[#faf6ec] text-[#8a6b2c]" : status === "CONTACTED" ? "border-[#d4e2d5] bg-[#edf5ee] text-[#25483e]" : "border-stone-200 bg-stone-100 text-stone-600";
  return <div className="min-w-0">
    <label className="text-xs text-stone-500">Status
      <select aria-label="Enquiry status" value={status} disabled={busy}
        onChange={(event) => change(event.target.value as Status)}
        className={`ml-2 min-h-11 max-w-full rounded-full border px-3 py-2 text-xs font-medium outline-none focus:ring-2 focus:ring-[#25483e]/30 disabled:opacity-50 ${tone}`}>
        <option value="NEW">New</option><option value="CONTACTED">Contacted</option><option value="CLOSED">Closed</option>
      </select>
    </label>
    {busy && <span role="status" className="ml-2 text-xs">Saving…</span>}
    {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
  </div>;
}

export function InboxRefresh() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return <button type="button" disabled={pending} onClick={() => startTransition(() => router.refresh())}
    className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-stone-200 bg-white px-3 text-xs text-stone-500 hover:bg-stone-50 disabled:opacity-50">
    <AppIcon name="retry" size={13} spinning={pending} />{pending ? "Refreshing…" : "Refresh inbox"}
  </button>;
}
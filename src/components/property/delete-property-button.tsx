"use client";

import { useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import AppIcon from "@/components/ui/app-icon";

export default function DeletePropertyButton({
  propertyId, title, cleanupOnly = false,
}: { propertyId: string; title: string; cleanupOnly?: boolean }) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const busy = useRef(false);
  const cancelButton = useRef<HTMLButtonElement>(null);
  const id = useId();
  const [confirmation, setConfirmation] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [finished, setFinished] = useState(false);

  async function remove() {
    if (busy.current || (!cleanupOnly && confirmation !== "DELETE")) return;
    busy.current = true;
    setPending(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch(`/api/properties/${encodeURIComponent(propertyId)}/delete`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ confirmation: "DELETE" }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || data?.deleted !== true) {
        if (response.status === 404) router.refresh();
        throw new Error(data?.error || "Could not confirm deletion. Refresh the dashboard and check the property before retrying.");
      }
      dialog.current?.close();
      if (cleanupOnly && data.cleanupPending) {
        setError("Photo cleanup is still pending. Please try again later.");
      } else {
        setFinished(true);
        setMessage(data.cleanupPending
          ? "Property deleted. Photo cleanup is pending; use Retry cleanup above."
          : cleanupOnly ? "Photos removed." : "Property deleted.");
      }
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not complete the request. Refresh and try again.");
    } finally {
      busy.current = false;
      setPending(false);
    }
  }

  if (cleanupOnly) return <div className="min-w-0">
    <button type="button" disabled={pending || finished} onClick={remove}
      className="inline-flex min-h-11 items-center gap-2 rounded-md border border-amber-300 bg-white px-3 text-xs font-medium text-amber-900 disabled:opacity-50">
      <AppIcon name={pending ? "loading" : finished ? "check" : "retry"} size={14} spinning={pending} />
      {pending ? "Cleaning…" : finished ? "Cleaned up" : "Retry cleanup"}
    </button>
    {error && <p role="alert" className="mt-2 text-xs text-red-700">{error}</p>}
    <p role="status" className="text-xs text-stone-500">{message}</p>
  </div>;

  return <>
    <button type="button" disabled={pending || finished}
      aria-label={`Delete ${title}`}
      onClick={() => { setConfirmation(""); setError(""); dialog.current?.showModal(); cancelButton.current?.focus(); }}
      className="inline-flex min-h-11 w-full items-center gap-2.5 rounded-md px-3 text-left text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50">
      <AppIcon name={finished ? "check" : "delete"} size={14} />
      <span>{finished ? "Deleted" : "Delete property"}</span>
    </button>
    <span role="status" className="sr-only">{message}</span>
    <dialog ref={dialog} aria-labelledby={`${id}-title`} aria-describedby={`${id}-description`}
      onCancel={(event) => { if (busy.current) event.preventDefault(); }}
      className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-xl border border-stone-200 bg-white p-5 text-stone-900 shadow-xl backdrop:bg-black/45 sm:p-6">
      <h2 id={`${id}-title`} className="text-lg font-semibold">Delete property?</h2>
      <p className="mt-3 break-words font-medium">{title}</p>
      <p id={`${id}-description`} className="mt-2 text-sm leading-6 text-stone-600">
        This permanently removes the listing, its public website, photos, enquiries and analytics. This cannot be undone.
      </p>
      <form onSubmit={(event) => { event.preventDefault(); void remove(); }} className="mt-5">
        <label htmlFor={`${id}-confirm`} className="block text-sm">Type <strong>DELETE</strong> to confirm</label>
        <input id={`${id}-confirm`} value={confirmation} onChange={(event) => setConfirmation(event.target.value)}
          disabled={pending} autoComplete="off" spellCheck={false}
          className="mt-2 min-h-11 w-full rounded-md border border-stone-300 px-3 text-base focus:outline-2 focus:outline-[#25483e]" />
        {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <button ref={cancelButton} type="button" disabled={pending} onClick={() => dialog.current?.close()}
            className="min-h-11 rounded-md border border-stone-300 px-4 text-sm disabled:opacity-50">Cancel</button>
          <button type="submit" disabled={pending || confirmation !== "DELETE"}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-red-700 px-4 text-sm font-medium text-white hover:bg-red-800 disabled:opacity-50">
            <AppIcon name={pending ? "loading" : "delete"} size={14} spinning={pending} />
            {pending ? "Deleting…" : "Delete permanently"}
          </button>
        </div>
      </form>
    </dialog>
  </>;
}

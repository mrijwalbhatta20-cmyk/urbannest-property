"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import AppIcon from "@/components/ui/app-icon";

type Results = {
  properties: { id: string; title: string; city: string }[];
  enquiries: { id: string; name: string; property: { title: string } }[];
};
const shortcuts = [
  ["Dashboard", "/dashboard"],
  ["Properties", "/dashboard/properties"],
  ["Analytics", "/dashboard/analytics"],
  ["Enquiries", "/dashboard/enquiries"],
  ["Brand kit", "/dashboard/brand-kit"],
  ["Website design", "/dashboard/website-design"],
  ["Marketing & publish", "/dashboard/marketing"],
];
export default function GlobalSearch() {
  const dialog = useRef<HTMLDialogElement>(null),
    input = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false),
    [query, setQuery] = useState(""),
    [busy, setBusy] = useState(false);
  const [error, setError] = useState(""),
    [results, setResults] = useState<Results>({
      properties: [],
      enquiries: [],
    });
  const show = () => {
    dialog.current?.showModal();
    setOpen(true);
    input.current?.focus();
  };
  const close = () => {
    dialog.current?.close();
    setOpen(false);
  };
  useEffect(() => {
    const listener = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        show();
      }
    };
    document.addEventListener("keydown", listener);
    return () => document.removeEventListener("keydown", listener);
  }, []);
  useEffect(() => {
    const q = query.trim();
    if (!open || q.length < 2) {
      setResults({ properties: [], enquiries: [] });
      setBusy(false);
      setError("");
      return;
    }
    const controller = new AbortController();
    setBusy(true);
    setError("");
    setResults({ properties: [], enquiries: [] });
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(
          `/api/dashboard/search?q=${encodeURIComponent(q)}`,
          { signal: controller.signal, cache: "no-store" },
        );
        if (!response.ok)
          throw new Error("Search is unavailable. Close and reopen to retry.");
        const data: Results = await response.json();
        if (!controller.signal.aborted) setResults(data);
      } catch (cause) {
        if (!controller.signal.aborted)
          setError(
            cause instanceof Error ? cause.message : "Search unavailable.",
          );
      } finally {
        if (!controller.signal.aborted) setBusy(false);
      }
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, open]);
  const pages = shortcuts.filter(([label]) =>
    label.toLowerCase().includes(query.toLowerCase()),
  );
  const linkStyle =
    "flex min-h-11 items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm hover:bg-stone-50 focus-visible:outline-2 focus-visible:outline-[#25483e]";
  return (
    <>
      <button
        type="button"
        onClick={show}
        aria-label="Search workspace (Command or Control K)"
        className="flex min-h-11 min-w-11 items-center gap-2 rounded-xl bg-[#f5f6f5] px-3 text-sm text-stone-400 sm:w-full sm:max-w-sm"
      >
        <AppIcon name="search" size={15} />
        <span className="hidden min-w-0 truncate text-left sm:block">
          Search properties, enquiries…
        </span>
        <kbd className="ml-auto hidden rounded border border-stone-200 bg-white px-1.5 py-0.5 text-[10px] sm:block">
          ⌘ K
        </kbd>
      </button>
      <dialog
        ref={dialog}
        aria-label="Search workspace"
        onClose={() => setOpen(false)}
        onClick={(event) => {
          if (event.target === dialog.current) close();
        }}
        className="fixed inset-0 m-auto max-h-[80dvh] w-[calc(100%-2rem)] max-w-xl overflow-y-auto rounded-2xl border border-stone-200 bg-white p-4 text-[#252a26] shadow-2xl backdrop:bg-black/30"
      >
        <div className="flex items-center gap-3 border-b border-stone-100 pb-3">
          <AppIcon name="search" />
          <label htmlFor="workspace-search" className="sr-only">
            Search properties, enquiries or pages
          </label>
          <input
            ref={input}
            id="workspace-search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            maxLength={120}
            placeholder="Search your workspace…"
            className="min-h-11 min-w-0 flex-1 bg-transparent text-base outline-none"
          />
          <button
            type="button"
            onClick={close}
            aria-label="Close search"
            className="flex h-11 w-11 items-center justify-center rounded-lg hover:bg-stone-100"
          >
            <AppIcon name="close" />
          </button>
        </div>
        <p role="status" className="px-3 pt-3 text-xs text-stone-500">
          {busy
            ? "Searching…"
            : query.trim().length < 2
              ? "Type at least two characters to search your records."
              : error ||
                `${results.properties.length + results.enquiries.length} matching records`}
        </p>
        {results.properties.length > 0 && (
          <div className="mt-4">
            <h2 className="px-3 text-xs font-semibold text-stone-400">
              PROPERTIES
            </h2>
            {results.properties.map((p) => (
              <Link
                key={p.id}
                href={`/dashboard/properties/${encodeURIComponent(p.id)}/edit`}
                onClick={close}
                className={linkStyle}
              >
                <span className="truncate">{p.title}</span>
                <span className="max-w-[40%] truncate text-xs text-stone-400">
                  {p.city}
                </span>
              </Link>
            ))}
          </div>
        )}
        {results.enquiries.length > 0 && (
          <div className="mt-4">
            <h2 className="px-3 text-xs font-semibold text-stone-400">
              ENQUIRIES
            </h2>
            {results.enquiries.map((e) => (
              <Link
                key={e.id}
                href={`/dashboard/enquiries/${encodeURIComponent(e.id)}`}
                onClick={close}
                className={linkStyle}
              >
                <span>{e.name}</span>
                <span className="truncate text-xs text-stone-400">
                  {e.property.title}
                </span>
              </Link>
            ))}
          </div>
        )}
        <div className="mt-4">
          <h2 className="px-3 text-xs font-semibold text-stone-400">PAGES</h2>
          {pages.map(([label, href]) => (
            <Link key={href} href={href} onClick={close} className={linkStyle}>
              {label}
              <AppIcon name="expand" size={12} />
            </Link>
          ))}
        </div>
      </dialog>
    </>
  );
}

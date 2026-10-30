"use client";

import AppIcon from "@/components/ui/app-icon";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import { SOURCES } from "@/lib/analytics";

export function AnalyticsRefresh() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return <button type="button" disabled={pending} onClick={() => startTransition(() => router.refresh())}
    className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-stone-200 bg-white px-3 text-xs text-stone-500 hover:bg-stone-50 disabled:opacity-50">
    <AppIcon name="retry" size={13} spinning={pending} />{pending ? "Refreshing…" : "Refresh"}
  </button>;
}

export function CampaignLinks({
  properties,
  baseUrl,
}: {
  properties: {
    id: string;
    title: string;
  }[];
  baseUrl: string;
}) {
  const [propertyId, setPropertyId] = useState("");
  const [source, setSource] = useState("facebook");
  const [link, setLink] = useState("");
  const [message, setMessage] = useState("");

  const control =
    "mt-2 min-h-11 w-full min-w-0 rounded-xl border border-stone-200 bg-white px-3 text-base outline-none focus:border-[#25483e] focus:ring-1 focus:ring-[#25483e] sm:text-sm";

  return <section className="rounded-2xl border border-stone-200/70 bg-white p-5 shadow-sm sm:p-6">
    <h2 className="flex items-center gap-2 text-sm font-semibold"><AppIcon name="marketing" size={15} />Create a tracked sharing link</h2>
    <p className="mt-2 text-sm text-stone-500">Choose where you will share it. Local links are for testing; public sharing needs deployment.</p>
    <form className="mt-4 grid gap-4 sm:grid-cols-2" onSubmit={(event) => {
      event.preventDefault();
      const url = new URL(`/p/${encodeURIComponent(propertyId)}`, window.location.origin);
      try {
        const configured = new URL(baseUrl);
        if (["https:", "http:"].includes(configured.protocol) && !configured.username && !configured.password) {
          url.protocol = configured.protocol; url.host = configured.host;
        }
      } catch { /* Use this site's origin for local testing. */ }
      url.searchParams.set("utm_source", source);
      setLink(url.href); setMessage("");
    }}>
      <label className="min-w-0 text-sm">Published property
        <select required className={control} value={propertyId} onChange={(e) => { setPropertyId(e.target.value); setLink(""); setMessage(""); }}>
          <option value="">Choose a property</option>
          {properties.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
        </select>
      </label>
      <label className="text-sm">Source
        <select className={control} value={source} onChange={(e) => { setSource(e.target.value); setLink(""); setMessage(""); }}>
          {Object.entries(SOURCES).filter(([key]) => key !== "direct").map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select>
      </label>
      <button disabled={!properties.length} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#25483e] px-4 text-sm font-medium text-white transition-colors hover:bg-[#19362e] disabled:opacity-50 sm:col-span-2">
        <AppIcon name="plus" size={13} />Generate link
      </button>
    </form>
    {!properties.length && <p className="mt-3 text-sm text-stone-500">Publish a property to create a sharing link.</p>}
    {link && <div className="mt-4 space-y-3">
      <label className="block text-sm">Tagged property link
        <input readOnly value={link} onFocus={(e) => e.target.select()} className={control} />
      </label>
      <div className="flex flex-wrap gap-4 text-sm">
        <button type="button" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-stone-200 px-4 text-xs font-medium text-[#25483e] hover:bg-stone-50" onClick={async () => {
          try { await navigator.clipboard.writeText(link); setMessage("Link copied."); }
          catch { setMessage("Select the link above and copy it manually."); }
        }}><AppIcon name="copy" size={13} />Copy link</button>
        <a href={link} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-xs font-medium text-[#25483e] hover:bg-stone-50">Open link<AppIcon name="external" size={13} /></a>
      </div>
    </div>}
    <p role="status" className="mt-2 text-sm text-[#25483e]">{message}</p>
  </section>;
}
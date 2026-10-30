import AppIcon from "@/components/ui/app-icon";
import type { AppIconName } from "@/components/ui/app-icon";
import ActivityChart from "@/components/analytics/activity-chart";
import { auth } from "@clerk/nextjs/server";
import { notFound, redirect } from "next/navigation";
import Link from "next/link";

import {
  analyticsConfigured,
  getAnalytics,
} from "@/server/analytics";
import { conversion } from "@/lib/analytics";
import {
  AnalyticsRefresh,
  CampaignLinks,
} from "@/components/analytics/controls";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const metadata = {
  title: "Analytics | UrbanNest",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<{
    days?: string | string[];
    property?: string | string[];
  }>;
}) {
  const { userId } = await auth();

  if (!userId) redirect("/sign-in");

  const params = await searchParams;
  const days = params.days === "30" ? 30 : 7;

  const propertyId =
    typeof params.property === "string" && params.property
      ? params.property
      : undefined;

  const data = await getAnalytics(
    userId,
    days,
    propertyId,
  );

  if (!data) notFound();

  const { totals, rows, sources, daily } = data;



  const start = data.start.toISOString().slice(0, 10);
  const end = data.end.toISOString().slice(0, 10);

  const card =
    "min-w-0 rounded-2xl border border-stone-200/70 bg-white p-5 shadow-sm sm:p-6";

  const control =
    "mt-2 min-h-11 w-full min-w-0 rounded-xl border border-stone-200 bg-white px-3 text-base outline-none focus:border-[#25483e] focus:ring-1 focus:ring-[#25483e] sm:text-sm";

  return <div className="space-y-6">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h1 className="text-2xl font-semibold tracking-tight">Analytics</h1>
        <p className="mt-1 text-sm text-stone-500">{start} to {end} · UTC · Today is partial.</p></div>
      <AnalyticsRefresh />
    </div>
    {!analyticsConfigured() && <p role="alert" className="rounded-lg bg-amber-50 p-4 text-sm text-amber-900">
      Tracking is off. Set ANALYTICS_SECRET in your server environment and restart the app.
    </p>}
    <form action="/dashboard/analytics" method="get" className={`${card} grid items-end gap-4 sm:grid-cols-[1fr_1fr_auto]`}>
      <label className="min-w-0 text-sm">Property
        <select name="property" defaultValue={propertyId ?? ""} key={propertyId ?? "all"} className={control}>
          <option value="">All properties</option>
          {data.properties.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
        </select>
      </label>
      <label className="min-w-0 text-sm">Period
        <select name="days" defaultValue={String(days)} key={days} className={control}>
          <option value="7">Last 7 days</option><option value="30">Last 30 days</option>
        </select>
      </label>
      <button className="min-h-11 rounded-xl bg-[#25483e] px-5 text-sm font-medium text-white transition-colors hover:bg-[#19362e]">Apply</button>
    </form>
    <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 xl:grid-cols-4">
      {[
        ["Page views", totals.views, "Recorded page loads", "views"],
        ["Enquiries", totals.enquiries, "Includes viewing requests", "enquiries"],
        ["Viewing requests", totals.viewing, "Requests, not bookings", "properties"],
        ["Enquiry conversion", conversion(totals.enquiries, totals.views), "Enquiries ÷ recorded views", "analytics"],
      ].map(([label, value, note, icon]) => <section key={label} className={card}>
        <div className="flex items-center gap-2"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-stone-100 text-[#25483e]"><AppIcon name={icon as AppIconName} size={15} /></span><h2 className="text-sm font-medium">{label}</h2></div>
        <p className="mt-5 text-3xl font-semibold tracking-tight tabular-nums">{value}</p>
        <p className="mt-2 text-xs text-stone-500">{note}</p>
      </section>)}
    </div>
    <div className="grid items-start gap-5 xl:grid-cols-[1.3fr_1fr]">
      <ActivityChart daily={daily} />
      <section className={card}>
        <h2 className="flex items-center gap-2 text-sm font-semibold"><AppIcon name="marketing" size={15} />Traffic sources</h2>
        <p className="mt-2 text-xs leading-5 text-stone-500">Based on utm_source tags. Untagged social or search visits also appear as Direct / untagged. These are view counts, not source-attributed enquiries.</p>
        <ul className="mt-4 divide-y divide-stone-100">
          {sources.map((source) => <li key={source.key} className="flex items-center justify-between gap-3 py-3 text-sm">
            <span className="flex min-w-0 flex-1 items-center gap-3"><span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#b99040]" /><span className="min-w-0 flex-1">{source.label}<span aria-hidden="true" className="mt-2 block h-1 overflow-hidden rounded-full bg-stone-100"><span className="block h-full rounded-full bg-[#25483e]" style={{ width: `${totals.views ? source.views / totals.views * 100 : 0}%` }} /></span></span></span><span className="shrink-0 font-medium">{source.views} <span className="font-normal text-stone-400">({totals.views ? Math.round(source.views / totals.views * 100) : 0}%)</span></span>
          </li>)}
        </ul>
      </section>
    </div>
    <details className="text-xs leading-6 text-stone-500"><summary className="min-h-11 cursor-pointer py-2">How these figures are counted</summary><p className="max-w-4xl pb-2">
      Views are not unique people. Owner previews and signed-in owners visiting their own listings are excluded.
      Enquiries before tracking started are excluded here but remain in your inbox.
      Conversion is an aggregate ratio, not matched buyer journeys; missed views or repeated enquiries can put it above 100%.
    </p></details>
    <section className="space-y-3">
      <h2 className="text-sm font-semibold">By property</h2>
      {!rows.length && <p className={card}>Create your first property to get started.</p>}
      {rows.map((p) => <article key={p.id} className={card}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0"><Link href={`/dashboard/properties/${p.id}/edit`} className="break-words text-sm font-medium text-[#25483e] hover:underline">{p.title}</Link>
            <p className="mt-2 text-xs text-stone-500">{p.status.toLowerCase()} · Tracking starts {p.analyticsStartedAt.toISOString().slice(0, 10)}</p></div>
          <Link href={`/dashboard/analytics?days=${days}&property=${encodeURIComponent(p.id)}`} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-stone-200 px-3 text-xs text-[#25483e] hover:bg-stone-50">View analytics<AppIcon name="expand" size={12} /></Link>
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {[["Views", p.views], ["Enquiries", p.enquiries], ["Viewing requests", p.viewing], ["Conversion", conversion(p.enquiries, p.views)]].map(([label, value]) => <div key={label}>
            <dt className="text-xs text-stone-500">{label}</dt><dd className="mt-1 text-lg font-semibold">{value}</dd>
          </div>)}
        </dl>
      </article>)}
    </section>
    <CampaignLinks properties={data.properties.filter((p) => p.status === "PUBLISHED").map(({ id, title }) => ({ id, title }))}
      baseUrl={process.env.NODE_ENV === "development" ? "" : process.env.NEXT_PUBLIC_SITE_URL ?? ""} />
  </div>;
}
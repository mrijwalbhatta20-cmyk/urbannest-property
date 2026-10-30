import Image from "next/image";
import Link from "next/link";
import { db } from "@/lib/db";
import { getOrCreateUser } from "@/lib/auth/get-or-create-user";
import { MARKETS, isMarketCode } from "@/lib/markets";
import type { Prisma } from "@/generated/prisma/client";
import AppIcon from "@/components/ui/app-icon";
import PropertyActions from "./property-actions";
import DeletePropertyButton from "@/components/property/delete-property-button";
import { WorkspaceRefresh } from "./workspace-shell";
export type ListingParams = {
  q?: string | string[];
  status?: string | string[];
  location?: string | string[];
  view?: string | string[];
  page?: string | string[];
};
const first = (value: string | string[] | undefined) =>
  Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
const labels = { DRAFT: "Draft", PUBLISHED: "Published", ARCHIVED: "Archived" };
const pill = {
  DRAFT: "border-[#eadfc8] bg-[#faf6ec] text-[#8a6b2c]",
  PUBLISHED: "border-[#d4e2d5] bg-[#edf5ee] text-[#365b3c]",
  ARCHIVED: "border-stone-200 bg-stone-100 text-stone-500",
};
export default async function PropertyListing({
  searchParams,
  purpose,
}: {
  searchParams: Promise<ListingParams>;
  purpose?: "design" | "marketing";
}) {
  const user = await getOrCreateUser();
  const params = await searchParams;
  const q = first(params.q).trim().slice(0, 120),
    selected = first(params.status);
  const status =
    selected === "DRAFT" || selected === "PUBLISHED" || selected === "ARCHIVED"
      ? selected
      : "ALL";
  const location = first(params.location).slice(0, 200),
    [marketCode, ...cityParts] = location.split(":");
  const city = cityParts.join(":");
  const validLocation = isMarketCode(marketCode) && !!city;
  const view = first(params.view) === "list" ? "list" : "grid";
  const where: Prisma.PropertyWhereInput = {
    userId: user.id,
    ...(status !== "ALL" ? { status } : {}),
    ...(validLocation ? { market: marketCode, city } : {}),
    ...(q
      ? {
          OR: [
            { title: { contains: q, mode: "insensitive" } },
            { city: { contains: q, mode: "insensitive" } },
          ],
        }
      : {}),
  };
  const [matching, groups, locations, owner, jobs] = await Promise.all([
    db.property.count({ where }),
    db.property.groupBy({
      by: ["status"],
      where: { userId: user.id },
      _count: { _all: true },
    }),
    db.property.findMany({
      where: { userId: user.id },
      select: { market: true, city: true },
      distinct: ["market", "city"],
      orderBy: { city: "asc" },
    }),
    db.user.findUnique({
      where: { id: user.id },
      select: {
        name: true,
        brandProfile: { select: { agentName: true, headshotKey: true } },
      },
    }),
    db.propertyDeletionJob.findMany({
      where: { userId: user.id },
      select: { id: true, title: true },
      orderBy: { createdAt: "asc" },
    }),
  ]);
  const pages = Math.max(1, Math.ceil(matching / 24));
  const rawPage = first(params.page);
  const page = Math.min(
    pages,
    Math.max(1, /^\d{1,7}$/.test(rawPage) ? Number(rawPage) : 1),
  );
  const properties = await db.property.findMany({
    where,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: 24,
    skip: (page - 1) * 24,
    include: {
      coverPhoto: { select: { id: true, propertyId: true, altText: true } },
      photos: {
        take: 1,
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
        select: { id: true, altText: true },
      },
      _count: { select: { views: true, photos: true } },
    },
  });
  const counts = { DRAFT: 0, PUBLISHED: 0, ARCHIVED: 0 };
  for (const group of groups) counts[group.status] = group._count._all;
  const total = counts.DRAFT + counts.PUBLISHED + counts.ARCHIVED;
  const agentName =
    owner?.brandProfile?.agentName || owner?.name || "Your listing";
  const base =
    purpose === "design"
      ? "/dashboard/website-design"
      : purpose === "marketing"
        ? "/dashboard/marketing"
        : "/dashboard/properties";
  const href = (changes: Record<string, string>) => {
    const search = new URLSearchParams({
      q,
      status,
      location: validLocation ? location : "",
      view,
      page: String(page),
      ...changes,
    });
    return `${base}?${search}`;
  };
  const field =
    "min-h-11 min-w-0 rounded-xl border border-stone-200 bg-white px-3 text-sm text-stone-500 outline-none focus:border-[#25483e] focus:ring-1 focus:ring-[#25483e]";
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            {purpose === "design"
              ? "Website design"
              : purpose === "marketing"
                ? "Marketing & publish"
                : "Properties"}
          </h1>
          <p className="mt-1 text-sm text-stone-400">
            {purpose
              ? "Choose a property to continue."
              : "Your listings, ready for their next chapter."}
          </p>
        </div>
        <WorkspaceRefresh />
      </div>
      {!purpose && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { label: "Total listings", count: total },
            ...Object.entries(counts).map(([key, count]) => ({
              label: labels[key as keyof typeof labels],
              count,
            })),
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-2xl border border-stone-200/70 bg-white p-5 shadow-sm"
            >
              <div className="flex items-center gap-2 text-sm">
                <span className="rounded-lg border border-stone-100 p-2 text-[#25483e]">
                  <AppIcon name="properties" size={14} />
                </span>
                {item.label}
              </div>
              <p className="mt-4 text-3xl font-semibold tabular-nums">
                {item.count}
              </p>
              <p className="mt-2 text-xs text-stone-400">
                Across your workspace
              </p>
            </div>
          ))}
        </div>
      )}
      {!!jobs.length && (
        <section className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
          <h2 className="text-sm font-semibold">Photo cleanup pending</h2>
          <ul className="mt-3 space-y-2">
            {jobs.map((job) => (
              <li
                key={job.id}
                className="flex flex-wrap items-center justify-between gap-3 text-sm"
              >
                <span>{job.title}</span>
                <DeletePropertyButton
                  propertyId={job.id}
                  title={job.title}
                  cleanupOnly
                />
              </li>
            ))}
          </ul>
        </section>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <form
          key={`${q}:${status}:${location}:${view}`}
          action={base}
          method="get"
          role="search"
          className="flex w-full min-w-0 flex-none flex-wrap items-center gap-2 lg:w-auto lg:flex-1"
        >
          <input type="hidden" name="view" value={view} />
          <label className="relative min-w-0 basis-full sm:basis-auto">
            <span className="sr-only">Search properties</span>
            <span className="pointer-events-none absolute left-3 top-3.5 text-stone-400">
              <AppIcon name="search" size={14} />
            </span>
            <input
              type="search"
              name="q"
              defaultValue={q}
              maxLength={120}
              placeholder="Search properties…"
              className={`${field} w-full pl-9 sm:w-52`}
            />
          </label>
          <label className="min-w-0 flex-1 sm:flex-none">
            <span className="sr-only">Filter by status</span>
            <select
              name="status"
              defaultValue={status}
              className={`${field} w-full`}
            >
              <option value="ALL">All statuses</option>
              {Object.entries(labels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label className="min-w-0 flex-1 sm:flex-none">
            <span className="sr-only">Filter by location</span>
            <select
              name="location"
              defaultValue={validLocation ? location : ""}
              className={`${field} w-full sm:max-w-44`}
            >
              <option value="">All locations</option>
              {locations.map((item) => (
                <option
                  key={`${item.market}:${item.city}`}
                  value={`${item.market}:${item.city}`}
                >
                  {item.city} · {item.market}
                </option>
              ))}
            </select>
          </label>
          <button type="submit" className={`${field} hover:bg-stone-50`}>
            Apply
          </button>
        </form>
        <div className="flex items-center gap-3">
          <nav
            aria-label="Property display"
            className="flex rounded-xl border border-stone-200 bg-white p-1"
          >
            {(["grid", "list"] as const).map((mode) => (
              <Link
                key={mode}
                href={href({ view: mode })}
                aria-label={`${mode === "grid" ? "Grid" : "List"} view`}
                aria-current={view === mode ? "page" : undefined}
                className={`flex h-10 w-10 items-center justify-center rounded-lg ${view === mode ? "bg-[#edf2ee] text-[#25483e]" : "text-stone-400 hover:bg-stone-50"}`}
              >
                <AppIcon name={mode} size={14} />
              </Link>
            ))}
          </nav>
          <Link
            href="/dashboard/properties/new"
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#25483e] px-4 text-xs font-medium text-white hover:bg-[#19362e]"
          >
            <AppIcon name="plus" size={12} />
            Add property
          </Link>
        </div>
      </div>
      <div className="flex items-center justify-between gap-2 text-xs text-stone-400">
        <span>
          {matching} {matching === 1 ? "property" : "properties"}
        </span>
        {(q || status !== "ALL" || validLocation) && (
          <Link href={base} className="text-[#25483e] hover:underline">
            Clear filters
          </Link>
        )}
      </div>
      {!properties.length ? (
        <div className="rounded-2xl border border-dashed border-stone-200 bg-white p-12 text-center">
          <AppIcon name="properties" size={28} className="text-stone-300" />
          <h2 className="mt-4 font-medium">
            {total ? "No matching properties" : "Add your first property"}
          </h2>
          <p className="mt-2 text-sm text-stone-400">
            {total
              ? "Try different filters or clear your search."
              : "Your photos, website and marketing start with a listing."}
          </p>
          <Link
            href={total ? base : "/dashboard/properties/new"}
            className="mt-5 inline-flex min-h-11 items-center rounded-xl bg-[#25483e] px-4 text-sm text-white"
          >
            {total ? "Clear filters" : "Add property"}
          </Link>
        </div>
      ) : (
        <div
          className={
            view === "grid"
              ? "grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
              : "grid gap-4"
          }
        >
          {properties.map((p) => {
            const cover =
              p.coverPhoto?.propertyId === p.id ? p.coverPhoto : p.photos[0];
            const edit = `/dashboard/properties/${p.id}/edit`;
            const target =
              purpose === "design"
                ? `/preview/properties/${p.id}`
                : purpose === "marketing"
                  ? `/dashboard/properties/${p.id}/marketing`
                  : edit;
            const price = new Intl.NumberFormat(MARKETS[p.market].locale, {
              style: "currency",
              currency: p.currency,
              currencyDisplay: "code",
              minimumFractionDigits: 0,
              maximumFractionDigits: 2,
            }).format(p.price.toNumber());
            return (
              <article
                key={p.id}
                className={`min-w-0 rounded-2xl border border-stone-200/80 bg-white p-3.5 shadow-[0_2px_5px_rgba(20,30,20,0.025)] transition-shadow hover:shadow-md ${view === "list" ? "sm:grid sm:grid-cols-[220px_minmax(0,1fr)] sm:gap-5" : ""}`}
              >
                <div className="relative min-w-0">
                  <Link
                    href={target}
                    aria-label={`${purpose ? "Select" : "Edit"} ${p.title}`}
                    className="relative block aspect-[4/3] overflow-hidden rounded-xl bg-[#eef0eb]"
                  >
                    {cover ? (
                      <Image
                        src={`/api/property-photos/${cover.id}`}
                        alt={cover.altText || p.title}
                        fill
                        unoptimized
                        sizes={
                          view === "list"
                            ? "220px"
                            : "(min-width: 1280px) 25vw, (min-width: 640px) 50vw, 100vw"
                        }
                        className="object-cover"
                      />
                    ) : (
                      <span className="flex h-full flex-col items-center justify-center gap-2 text-xs text-stone-400">
                        <AppIcon name="photos" size={26} />
                        Add property photos
                      </span>
                    )}
                  </Link>
                  <span className="pointer-events-none absolute left-2 top-2 flex max-w-[calc(100%-4.5rem)] items-center gap-1.5 rounded-full bg-white/95 px-2.5 py-1.5 text-[11px] shadow-sm">
                    <AppIcon name="location" size={11} />
                    <span className="truncate">{p.city}</span>
                  </span>
                  <div className="absolute right-2 top-2">
                    <PropertyActions
                      id={p.id}
                      title={p.title}
                      published={p.status === "PUBLISHED"}
                      compact
                    />
                  </div>
                </div>
                <div
                  className={`min-w-0 ${view === "list" ? "flex flex-col justify-center" : ""}`}
                >
                  <div className="mt-3 flex min-w-0 items-baseline justify-between gap-2">
                    <h2 className="min-w-0 truncate text-sm font-medium">
                      <Link
                        href={target}
                        title={p.title}
                        className="hover:text-[#25483e]"
                      >
                        {p.title}
                      </Link>
                    </h2>
                    <p className="shrink-0 text-xs font-semibold" title={price}>
                      {price}
                    </p>
                  </div>
                  <div className="mt-2 flex min-w-0 items-center gap-2">
                    {owner?.brandProfile?.headshotKey ? (
                      <Image
                        src="/api/brand-kit/assets/headshot"
                        alt=""
                        width={20}
                        height={20}
                        unoptimized
                        className="h-5 w-5 shrink-0 rounded-full object-cover"
                      />
                    ) : (
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#eee8da] text-[9px] text-[#8a6b2c]">
                        {agentName.slice(0, 1).toUpperCase()}
                      </span>
                    )}
                    <span className="truncate text-xs text-stone-500">
                      {agentName}
                    </span>
                  </div>
                  <div className="mt-4 flex items-center justify-between gap-2">
                    <span
                      className={`rounded-full border px-2.5 py-1.5 text-[10px] ${pill[p.status]}`}
                    >
                      {labels[p.status]}
                    </span>
                    <span
                      title="Recorded page views, not unique people"
                      className="flex items-center gap-1.5 text-xs text-stone-400"
                    >
                      <AppIcon name="views" size={13} />
                      {p._count.views.toLocaleString("en-US")}
                      <span className="sr-only">page views</span>
                    </span>
                  </div>
                  {purpose && (
                    <Link
                      href={target}
                      className="mt-4 flex min-h-11 items-center justify-center gap-2 rounded-xl border border-stone-200 text-xs font-medium text-[#25483e] hover:bg-stone-50"
                    >
                      <AppIcon
                        name={purpose === "design" ? "design" : "marketing"}
                        size={13}
                      />
                      {purpose === "design"
                        ? "Edit website design"
                        : "Marketing & publish"}
                    </Link>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
      {pages > 1 && (
        <nav
          aria-label="Property pages"
          className="flex items-center justify-between text-sm"
        >
          {page > 1 ? (
            <Link href={href({ page: String(page - 1) })}>Previous</Link>
          ) : (
            <span />
          )}
          <span className="text-xs text-stone-400">
            Page {page} of {pages}
          </span>
          {page < pages && (
            <Link href={href({ page: String(page + 1) })}>Next</Link>
          )}
        </nav>
      )}
    </div>
  );
}

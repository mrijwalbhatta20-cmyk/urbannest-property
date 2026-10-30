import AppIcon from "@/components/ui/app-icon";
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import Link from "next/link";

import { db } from "@/lib/db";
import EnquiryStatus, {
  InboxRefresh,
} from "@/components/enquiries/enquiry-status";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const metadata = {
  title: "Enquiries | UrbanNest",
  robots: { index: false, follow: false },
};

const filters = ["ALL", "NEW", "CONTACTED", "CLOSED"] as const;

const labels = {
  ALL: "All",
  NEW: "New",
  CONTACTED: "Contacted",
  CLOSED: "Closed",
};

export default async function EnquiriesPage({
  searchParams,
}: {
  searchParams: Promise<{
    status?: string | string[];
    page?: string | string[];
  }>;
}) {
  const { userId } = await auth();

  if (!userId) redirect("/sign-in");

  const params = await searchParams;

  const status =
    filters.find((item) => item === params.status) ?? "ALL";

  // Every query is restricted to the authenticated owner's properties.
  const owner = {
    property: {
      user: { clerkId: userId },
    },
  };

  const where = {
    ...owner,
    ...(status !== "ALL" ? { status } : {}),
  };

  const [total, groups] = await Promise.all([
    db.enquiry.count({ where }),

    db.enquiry.groupBy({
      by: ["status"],
      where: owner,
      _count: { _all: true },
    }),
  ]);

  const pages = Math.max(1, Math.ceil(total / 25));

  const requested =
    typeof params.page === "string" &&
    /^\d{1,8}$/.test(params.page)
      ? Number(params.page)
      : 1;

  const page = Math.min(pages, Math.max(1, requested));

  const enquiries = await db.enquiry.findMany({
    where,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: 25,
    skip: (page - 1) * 25,

    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      message: true,
      kind: true,
      preferredDate: true,
      status: true,
      createdAt: true,

      property: {
        select: {
          id: true,
          title: true,
        },
      },
    },
  });

  const counts = {
    ALL: 0,
    NEW: 0,
    CONTACTED: 0,
    CLOSED: 0,
  };

  for (const group of groups) {
    counts[group.status] = group._count._all;
    counts.ALL += group._count._all;
  }

  const date = (value: Date) =>
    new Intl.DateTimeFormat("en-GB", {
      dateStyle: "medium",
      timeZone: "UTC",
    }).format(value);

  const href = (target: number) =>
    `/dashboard/enquiries?status=${status}&page=${target}`;

  return <div className="space-y-6">
    <div className="flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-2xl font-semibold tracking-tight">Enquiries</h1><p className="mt-1 text-sm text-stone-500">Buyer conversations, all in one place.</p></div><InboxRefresh /></div>
    <div className="grid gap-4 min-[360px]:grid-cols-2 xl:grid-cols-4">{filters.map(item => <section key={item} className="rounded-2xl border border-stone-200/70 bg-white p-5 shadow-sm"><div className="flex items-center gap-2"><span className="flex h-8 w-8 items-center justify-center rounded-lg border border-stone-100 text-[#25483e]"><AppIcon name={item === "CLOSED" ? "check" : "enquiries"} size={15} /></span><h2 className="text-sm font-medium">{item === "ALL" ? "Total enquiries" : labels[item]}</h2></div><p className="mt-5 text-3xl font-semibold tabular-nums">{counts[item].toLocaleString("en-US")}</p><p className="mt-2 text-xs text-stone-500">{item === "NEW" ? "Ready for your response" : item === "CONTACTED" ? "Conversations in progress" : item === "CLOSED" ? "Conversations completed" : "Across your properties"}</p></section>)}</div>
    <nav aria-label="Enquiry filters" className="flex gap-1 overflow-x-auto rounded-2xl border border-stone-200/70 bg-white p-1.5 shadow-sm">{filters.map(item => <Link key={item} href={`/dashboard/enquiries?status=${item}`} aria-current={item === status ? "page" : undefined} className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl px-4 text-xs transition-colors ${item === status ? "bg-[#25483e] font-medium text-white" : "text-stone-500 hover:bg-stone-50"}`}>{labels[item]}<span className="text-[10px] opacity-75">{counts[item]}</span></Link>)}</nav>
    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500"><p>{total} {total === 1 ? "enquiry" : "enquiries"} in this view</p><p>Viewing dates are requests, not confirmed appointments.</p></div>
    <div className="space-y-4">
      {!enquiries.length && <div className="rounded-2xl border border-dashed border-stone-200 bg-white p-10 text-center"><AppIcon name="enquiries" size={28} className="text-stone-300" /><h2 className="mt-4 text-sm font-semibold">No enquiries in this view</h2><p className="mx-auto mt-2 max-w-sm text-sm text-stone-500">Buyer messages from your published property websites will appear here.</p>{status !== "ALL" && <Link href="/dashboard/enquiries" className="mt-5 inline-flex min-h-11 items-center rounded-xl border border-stone-200 px-4 text-xs text-[#25483e] hover:bg-stone-50">View all enquiries</Link>}</div>}
      {enquiries.map(item => <article key={item.id} className="min-w-0 rounded-2xl border border-stone-200/70 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4"><div className="flex min-w-0 flex-1 items-start gap-3"><span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#eee8da] text-sm font-medium text-[#8a6b2c]">{item.name.trim().slice(0,1).toUpperCase()}</span><div className="min-w-0"><h2 className="break-words text-sm font-semibold"><Link href={`/dashboard/enquiries/${item.id}`} className="hover:text-[#25483e] hover:underline">{item.name}</Link></h2><Link href={`/dashboard/properties/${item.property.id}/edit`} className="mt-1 block break-words text-xs text-[#25483e] hover:underline">{item.property.title}</Link><p className="mt-2 text-xs text-stone-500">{item.kind === "VIEWING" ? "Viewing request" : "General enquiry"} · {date(item.createdAt)} UTC</p></div></div><EnquiryStatus key={`${item.id}:${item.status}`} id={item.id} initial={item.status} /></div>
        {item.preferredDate && <p className="mt-4 rounded-xl border border-[#ede4d0] bg-[#faf7f0] px-4 py-3 text-xs text-[#80652f]">Requested viewing: <strong>{date(item.preferredDate)}</strong> · Confirmation needed</p>}
        <details className="mt-4 border-t border-stone-100 pt-2"><summary className="min-h-11 cursor-pointer py-3 text-xs font-medium text-stone-600">Read message</summary><p className="whitespace-pre-wrap break-words pb-3 text-sm leading-7 text-stone-600">{item.message}</p></details>
        <div className="mt-2 flex flex-wrap gap-2"><a href={`mailto:${encodeURIComponent(item.email)}?subject=${encodeURIComponent(`Re: ${item.property.title}`)}`} className="inline-flex min-h-11 max-w-full items-center gap-2 rounded-xl bg-[#edf2ee] px-3 text-xs font-medium text-[#25483e] hover:bg-[#e2eae3]"><AppIcon name="enquiries" size={13} /><span className="break-all">Reply to {item.email}</span></a>{item.phone && <a href={`tel:${item.phone.replace(/[^+\d]/g, "")}`} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-stone-200 px-3 text-xs text-stone-600 hover:bg-stone-50"><AppIcon name="phone" size={13} />Call {item.phone}</a>}<Link href={`/dashboard/enquiries/${item.id}`} className="inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-xs text-stone-500 hover:bg-stone-50">Open enquiry<AppIcon name="expand" size={12} /></Link></div>
      </article>)}
    </div>
    {pages > 1 && <nav aria-label="Inbox pages" className="flex items-center justify-between gap-3 text-xs">{page > 1 ? <Link href={href(page - 1)} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-stone-200 bg-white px-3 hover:bg-stone-50"><AppIcon name="back" size={12} />Previous</Link> : <span />}<span className="text-stone-500">Page {page} of {pages}</span>{page < pages ? <Link href={href(page + 1)} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-stone-200 bg-white px-3 hover:bg-stone-50">Next<AppIcon name="expand" size={12} /></Link> : <span />}</nav>}
  </div>;
}
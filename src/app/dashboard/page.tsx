import Link from "next/link";
import { getOrCreateUser } from "@/lib/auth/get-or-create-user";
import { getDashboardData } from "@/server/dashboard/data";
import AppIcon from "@/components/ui/app-icon";
import type { AppIconName } from "@/components/ui/app-icon";
import OverviewCharts from "@/components/dashboard/overview-charts";
import { WorkspaceRefresh } from "@/components/dashboard/workspace-shell";
export const dynamic = "force-dynamic";
const panel =
  "rounded-2xl border border-stone-200/70 bg-white p-5 shadow-[0_2px_8px_rgba(20,30,20,0.025)]";
export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ days?: string | string[] }>;
}) {
  const user = await getOrCreateUser();
  const days = (await searchParams).days === "7" ? 7 : 30;
  const data = await getDashboardData(user.id, days);
  const stats: {
    label: string;
    value: number;
    sub: string;
    icon: AppIconName;
  }[] = [
    {
      label: "Total listings",
      value: data.total,
      sub: "Across your workspace",
      icon: "properties",
    },
    {
      label: "Published",
      value: data.counts.PUBLISHED,
      sub: "Property websites live",
      icon: "design",
    },
    {
      label: "Enquiries",
      value: data.enquiries,
      sub: `+${data.newThisWeek} this week`,
      icon: "enquiries",
    },
    {
      label: "Total views",
      value: data.totalViews,
      sub: "Recorded page views · all time",
      icon: "views",
    },
  ];
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
          <p className="mt-1 text-sm text-stone-400">
            A clear view of your listings and buyer interest.
          </p>
        </div>
        <WorkspaceRefresh />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <section key={stat.label} className={panel}>
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-stone-100 text-[#25483e]">
                <AppIcon name={stat.icon} />
              </span>
              <h2 className="text-sm font-medium">{stat.label}</h2>
            </div>
            <p className="mt-5 text-3xl font-semibold tracking-tight tabular-nums">
              {stat.value.toLocaleString("en-US")}
            </p>
            <p
              className={`mt-2 text-xs ${stat.label === "Enquiries" ? "text-[#527253]" : "text-stone-400"}`}
            >
              {stat.sub}
            </p>
          </section>
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-sm font-semibold">Performance</h2>
        <nav
          aria-label="Chart period"
          className="flex rounded-xl border border-stone-200 bg-white p-1"
        >
          {([7, 30] as const).map((value) => (
            <Link
              key={value}
              href={`/dashboard?days=${value}`}
              aria-current={days === value ? "page" : undefined}
              className={`rounded-lg px-3 py-2 text-xs ${days === value ? "bg-[#25483e] font-medium text-white" : "text-stone-500 hover:bg-stone-50"}`}
            >
              Last {value} days
            </Link>
          ))}
        </nav>
      </div>
      <OverviewCharts
        daily={data.daily}
        weekly={data.weekly}
        counts={data.counts}
      />
      <p className="text-[11px] leading-5 text-stone-400">
        Dates use UTC. This week starts Monday. Views are page loads, not unique
        people; signed-in owner previews are excluded by your existing tracker.
      </p>
      <div className="grid min-w-0 gap-4 xl:grid-cols-[1.4fr_1fr]">
        <section className={`${panel} min-w-0`}>
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-semibold">Recent enquiries</h2>
            <Link
              href="/dashboard/enquiries"
              className="text-xs text-[#25483e] hover:underline"
            >
              View all
            </Link>
          </div>
          {!data.recent.length ? (
            <p className="py-12 text-center text-sm text-stone-400">
              New buyer messages will appear here.
            </p>
          ) : (
            <div className="mt-5 overflow-x-auto">
              <table className="w-full min-w-[440px] text-left text-xs">
                <thead className="border-b border-stone-100 text-stone-400">
                  <tr>
                    {["Name", "Property", "Date", "Status"].map((label) => (
                      <th
                        key={label}
                        scope="col"
                        className="pb-3 pr-4 font-medium"
                      >
                        {label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.recent.map((item) => (
                    <tr
                      key={item.id}
                      className="border-b border-stone-50 last:border-0"
                    >
                      <td className="py-4 pr-3">
                        <Link
                          href={`/dashboard/enquiries/${item.id}`}
                          className="font-medium hover:text-[#25483e] hover:underline"
                        >
                          {item.name}
                        </Link>
                      </td>
                      <td className="max-w-44 truncate pr-3 text-stone-500">
                        <Link
                          href={`/dashboard/properties/${item.property.id}/edit`}
                        >
                          {item.property.title}
                        </Link>
                      </td>
                      <td className="whitespace-nowrap pr-3 text-stone-400">
                        {new Intl.DateTimeFormat("en-GB", {
                          day: "numeric",
                          month: "short",
                          timeZone: "UTC",
                        }).format(item.createdAt)}
                      </td>
                      <td>
                        <span
                          className={`inline-block rounded-full px-2 py-1 text-[10px] ${item.status === "NEW" ? "bg-[#f7f1e4] text-[#8a6b2b]" : item.status === "CONTACTED" ? "bg-[#edf3ef] text-[#25483e]" : "bg-stone-100 text-stone-500"}`}
                        >
                          {item.status === "NEW"
                            ? "New"
                            : item.status === "CONTACTED"
                              ? "Contacted"
                              : "Closed"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
        <section className={panel}>
          <h2 className="text-sm font-semibold">Top-performing properties</h2>
          <p className="mt-1 text-xs text-stone-400">
            Ranked by recorded views · last 30 days
          </p>
          {!data.leaders.length ? (
            <p className="py-12 text-center text-sm text-stone-400">
              Share a published website to start collecting views.
            </p>
          ) : (
            <ol className="mt-4 space-y-1">
              {data.leaders.map((p, index) => (
                <li key={p.id}>
                  <Link
                    href={`/dashboard/analytics?property=${p.id}&days=30`}
                    className="flex min-w-0 items-center gap-3 rounded-xl py-3 hover:bg-stone-50"
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#f4f5f1] text-xs text-stone-500">
                      {index + 1}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">
                        {p.title}
                      </span>
                      <span className="text-xs text-stone-400">{p.city}</span>
                    </span>
                    <span className="flex items-center gap-1.5 text-xs text-stone-500">
                      <AppIcon name="views" size={12} />
                      {p.views}
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
      <section className={panel}>
        <h2 className="text-sm font-semibold">Quick actions</h2>
        <div className="mt-4 flex flex-wrap gap-3">
          {[
            {
              label: "Create property",
              href: "/dashboard/properties/new",
              icon: "plus" as const,
            },
            {
              label: "Edit website",
              href: "/dashboard/website-design",
              icon: "design" as const,
            },
            {
              label: "Publish",
              href: "/dashboard/marketing",
              icon: "marketing" as const,
            },
          ].map((item, i) => (
            <Link
              key={item.label}
              href={item.href}
              className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border px-4 text-sm font-medium ${i === 0 ? "border-[#25483e] bg-[#25483e] text-white hover:bg-[#19362e]" : "border-stone-200 bg-white text-stone-600 hover:bg-stone-50"}`}
            >
              <AppIcon name={item.icon} size={14} />
              {item.label}
            </Link>
          ))}
        </div>
        <p className="mt-3 text-xs text-stone-400">
          Choose a property to edit its website or manage publishing.
        </p>
      </section>
    </div>
  );
}

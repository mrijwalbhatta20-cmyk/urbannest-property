"use client";
import { useId } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
const dateLabel = (date: string) =>
  new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(new Date(date + "T00:00:00Z"));
const panel =
  "min-w-0 rounded-2xl border border-stone-200/70 bg-white p-5 shadow-[0_2px_8px_rgba(20,30,20,0.025)]";
function Empty({ text }: { text: string }) {
  return (
    <div className="flex h-52 items-center justify-center text-center text-sm text-stone-400">
      {text}
    </div>
  );
}
export default function OverviewCharts({
  daily,
  weekly,
  counts,
}: {
  daily: { date: string; views: number; enquiries: number }[];
  weekly: { date: string; enquiries: number }[];
  counts: { DRAFT: number; PUBLISHED: number; ARCHIVED: number };
}) {
  const gradient = useId().replaceAll(":", "");
  const status = [
    { name: "Published", value: counts.PUBLISHED, fill: "#25483e" },
    { name: "Draft", value: counts.DRAFT, fill: "#c7a354" },
    { name: "Archived", value: counts.ARCHIVED, fill: "#d4d8d3" },
  ];
  const total = status.reduce((n, p) => n + p.value, 0);
  return (
    <div className="grid min-w-0 gap-4 xl:grid-cols-[1.3fr_1fr_0.85fr]">
      <section className={panel} aria-label="Views over time">
        <h2 className="text-sm font-semibold">Views over time</h2>
        <p className="mt-1 text-xs text-stone-400">
          Recorded page views · last {daily.length} days
        </p>
        {!daily.some((d) => d.views) ? (
          <Empty text="No page views in this period yet." />
        ) : (
          <div className="mt-5 h-52 min-w-0">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <AreaChart
                data={daily}
                margin={{ top: 8, right: 10, left: -25, bottom: 0 }}
                accessibilityLayer
              >
                <defs>
                  <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#25483e" stopOpacity={0.22} />
                    <stop
                      offset="100%"
                      stopColor="#25483e"
                      stopOpacity={0.01}
                    />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="#eef0ed" />
                <XAxis
                  dataKey="date"
                  tickFormatter={dateLabel}
                  minTickGap={32}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 10, fill: "#92988f" }}
                />
                <YAxis
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 10, fill: "#92988f" }}
                />
                <Tooltip
                  labelFormatter={(label) => dateLabel(String(label))}
                  contentStyle={{
                    borderRadius: 12,
                    border: "1px solid #e5e7e3",
                    fontSize: 12,
                  }}
                />
                <Area
                  type="monotone"
                  name="Page views"
                  dataKey="views"
                  stroke="#25483e"
                  strokeWidth={2}
                  fill={`url(#${gradient})`}
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
        <details className="mt-3 text-xs text-stone-500">
          <summary className="cursor-pointer">View daily figures</summary>
          <div className="mt-2 max-h-40 overflow-auto">
            <table className="w-full text-left">
              <caption className="sr-only">Daily page views in UTC</caption>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Views</th>
                </tr>
              </thead>
              <tbody>
                {daily.map((d) => (
                  <tr key={d.date}>
                    <td>{d.date}</td>
                    <td>{d.views}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      </section>
      <section className={panel} aria-label="Enquiries by week">
        <h2 className="text-sm font-semibold">Enquiries by week</h2>
        <p className="mt-1 text-xs text-stone-400">
          Monday starts · selected period only
        </p>
        {!weekly.some((d) => d.enquiries) ? (
          <Empty text="No enquiries in this period yet." />
        ) : (
          <div className="mt-5 h-52 min-w-0">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <BarChart
                data={weekly}
                margin={{ top: 8, right: 8, left: -25, bottom: 0 }}
                accessibilityLayer
              >
                <CartesianGrid vertical={false} stroke="#eef0ed" />
                <XAxis
                  dataKey="date"
                  tickFormatter={dateLabel}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 10, fill: "#92988f" }}
                />
                <YAxis
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 10, fill: "#92988f" }}
                />
                <Tooltip
                  labelFormatter={(label) =>
                    `Week of ${dateLabel(String(label))}`
                  }
                  contentStyle={{
                    borderRadius: 12,
                    border: "1px solid #e5e7e3",
                    fontSize: 12,
                  }}
                />
                <Bar
                  name="Enquiries"
                  dataKey="enquiries"
                  fill="#c7a354"
                  radius={[5, 5, 0, 0]}
                  maxBarSize={36}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
        <p className="mt-3 text-xs text-stone-400">
          {weekly.reduce((n, w) => n + w.enquiries, 0)} enquiries · first and
          last weeks may be partial
        </p>
        <details className="mt-2 text-xs text-stone-500">
          <summary className="cursor-pointer">View weekly figures</summary>
          <ul className="mt-2 space-y-1">
            {weekly.map((w) => (
              <li key={w.date}>
                Week of {dateLabel(w.date)}: {w.enquiries}
              </li>
            ))}
          </ul>
        </details>
      </section>
      <section className={panel} aria-label="Listings by status">
        <h2 className="text-sm font-semibold">Listings by status</h2>
        <p className="mt-1 text-xs text-stone-400">Your current portfolio</p>
        {!total ? (
          <Empty text="Add a property to get started." />
        ) : (
          <div className="relative mt-3 h-48 min-w-0">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <PieChart>
                <Pie
                  data={status.filter((s) => s.value)}
                  dataKey="value"
                  nameKey="name"
                  innerRadius="65%"
                  outerRadius="88%"
                  paddingAngle={3}
                  stroke="none"
                  isAnimationActive={false}
                >
                  {status
                    .filter((s) => s.value)
                    .map((s) => (
                      <Cell key={s.name} fill={s.fill} />
                    ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <strong className="text-2xl font-semibold">{total}</strong>
              <span className="text-xs text-stone-400">listings</span>
            </div>
          </div>
        )}
        <ul className="mt-3 space-y-2">
          {status.map((s) => (
            <li
              key={s.name}
              className="flex items-center justify-between text-xs"
            >
              <span className="flex items-center gap-2 text-stone-500">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ background: s.fill }}
                />
                {s.name}
              </span>
              <strong className="font-medium">{s.value}</strong>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

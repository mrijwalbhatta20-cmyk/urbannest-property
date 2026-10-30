"use client";

import { useId, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import AppIcon from "@/components/ui/app-icon";

type Day = { date: string; views: number; enquiries: number };
const shortDate = (date: string) =>
  new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`));
export default function ActivityChart({ daily }: { daily: Day[] }) {
  const [metric, setMetric] = useState<"views" | "enquiries">("views");
  const gradient = `activity-${useId().replace(/:/g, "")}`;
  const total = daily.reduce((sum, day) => sum + day[metric], 0);
  const color = metric === "views" ? "#25483e" : "#b99040";
  return (
    <section className="min-w-0 rounded-2xl border border-stone-200/70 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold">Daily activity</h2>
          <p className="mt-1 text-xs text-stone-500">
            {total.toLocaleString("en-US")}{" "}
            {metric === "views" ? "recorded views" : "enquiries"} in this period
          </p>
        </div>
        <div
          role="group"
          aria-label="Activity metric"
          className="flex rounded-xl border border-stone-200 p-1"
        >
          {(["views", "enquiries"] as const).map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={metric === value}
              onClick={() => setMetric(value)}
              className={`min-h-10 rounded-lg px-3 text-xs transition-colors ${metric === value ? "bg-[#edf2ee] font-medium text-[#25483e]" : "text-stone-500 hover:bg-stone-50"}`}
            >
              {value === "views" ? "Page views" : "Enquiries"}
            </button>
          ))}
        </div>
      </div>
      {total ? (
        <div
          className="mt-6 h-64 min-w-0"
          role="img"
          aria-label={`Daily ${metric}. Exact values are available in the data table below.`}
        >
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <AreaChart
              data={daily}
              margin={{ top: 8, right: 8, left: -15, bottom: 0 }}
            >
              <defs>
                <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={color} stopOpacity={0.18} />
                  <stop offset="100%" stopColor={color} stopOpacity={0.01} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} stroke="#eeefec" />
              <XAxis
                dataKey="date"
                tickFormatter={shortDate}
                minTickGap={28}
                tick={{ fontSize: 10, fill: "#787d76" }}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 10, fill: "#787d76" }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                labelFormatter={(label) => shortDate(String(label))}
                contentStyle={{
                  borderRadius: 12,
                  border: "1px solid #e7e5e4",
                  fontSize: 12,
                }}
              />
              <Area
                type="monotone"
                dataKey={metric}
                name={metric === "views" ? "Page views" : "Enquiries"}
                stroke={color}
                strokeWidth={2}
                fill={`url(#${gradient})`}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="flex h-64 flex-col items-center justify-center gap-3 text-center">
          <AppIcon
            name={metric === "views" ? "views" : "enquiries"}
            size={26}
            className="text-stone-300"
          />
          <p className="text-sm text-stone-500">
            No {metric === "views" ? "recorded views" : "enquiries"} in this
            period.
          </p>
          <p className="text-xs text-stone-500">
            Try another property or a longer date range.
          </p>
        </div>
      )}
      <details className="mt-4 text-xs text-stone-500">
        <summary className="min-h-11 cursor-pointer py-3">
          View daily figures
        </summary>
        <div className="max-h-64 overflow-auto">
          <table className="w-full text-left">
            <caption className="sr-only">
              Daily recorded page views and enquiries in UTC
            </caption>
            <thead>
              <tr>
                <th scope="col" className="py-2 font-medium">
                  Date
                </th>
                <th scope="col" className="py-2 text-right font-medium">
                  Views
                </th>
                <th scope="col" className="py-2 text-right font-medium">
                  Enquiries
                </th>
              </tr>
            </thead>
            <tbody>
              {daily.map((day) => (
                <tr key={day.date} className="border-t border-stone-100">
                  <th scope="row" className="py-2 font-normal">
                    {day.date}
                  </th>
                  <td className="text-right tabular-nums">{day.views}</td>
                  <td className="text-right tabular-nums">{day.enquiries}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  );
}

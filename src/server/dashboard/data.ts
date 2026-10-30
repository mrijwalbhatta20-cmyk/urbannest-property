import "server-only";
import { cache } from "react";
import { db } from "@/lib/db";
import { Prisma } from "@/generated/prisma/client";

export const getWorkspaceHeader = cache(async (userId: string) => {
  const where = { property: { userId }, status: "NEW" as const };
  const [count, notifications] = await Promise.all([
    db.enquiry.count({ where }),
    db.enquiry.findMany({
      where,
      take: 5,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      select: {
        id: true,
        name: true,
        createdAt: true,
        property: { select: { title: true } },
      },
    }),
  ]);
  return {
    count,
    notifications: notifications.map((item) => ({
      ...item,
      createdAt: item.createdAt.toISOString(),
    })),
  };
});

export async function getDashboardData(
  userId: string,
  days: 7 | 30,
  now = new Date(),
) {
  const start = new Date(now);
  start.setUTCHours(0, 0, 0, 0);
  start.setUTCDate(start.getUTCDate() - days + 1);
  const weekStart = new Date(now);
  weekStart.setUTCHours(0, 0, 0, 0);
  weekStart.setUTCDate(
    weekStart.getUTCDate() - ((weekStart.getUTCDay() + 6) % 7),
  );
  const topStart = new Date(now);
  topStart.setUTCHours(0, 0, 0, 0);
  topStart.setUTCDate(topStart.getUTCDate() - 29);
  const owner = { property: { userId } };
  const [
    groups,
    enquiries,
    newThisWeek,
    totalViews,
    recent,
    dailyViews,
    dailyEnquiries,
    leaders,
  ] = await Promise.all([
    db.property.groupBy({
      by: ["status"],
      where: { userId },
      _count: { _all: true },
    }),
    db.enquiry.count({ where: owner }),
    db.enquiry.count({
      where: { ...owner, createdAt: { gte: weekStart, lte: now } },
    }),
    db.propertyView.count({ where: owner }),
    db.enquiry.findMany({
      where: owner,
      take: 6,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      select: {
        id: true,
        name: true,
        status: true,
        createdAt: true,
        property: { select: { id: true, title: true } },
      },
    }),
    db.$queryRaw<{ day: string; count: number }[]>(Prisma.sql`
      SELECT to_char(v."createdAt", 'YYYY-MM-DD') AS day, COUNT(*)::int AS count
      FROM "PropertyView" v JOIN "Property" p ON p.id = v."propertyId"
      WHERE p."userId" = ${userId} AND v."createdAt" >= ${start} AND v."createdAt" <= ${now}
      GROUP BY day ORDER BY day
    `),
    db.$queryRaw<{ day: string; count: number }[]>(Prisma.sql`
      SELECT to_char(e."createdAt", 'YYYY-MM-DD') AS day, COUNT(*)::int AS count
      FROM "Enquiry" e JOIN "Property" p ON p.id = e."propertyId"
      WHERE p."userId" = ${userId} AND e."createdAt" >= ${start} AND e."createdAt" <= ${now}
      GROUP BY day ORDER BY day
    `),
    db.$queryRaw<
      { id: string; title: string; city: string; views: number }[]
    >(Prisma.sql`
      SELECT p.id, p.title, p.city, COUNT(v.id)::int AS views
      FROM "Property" p JOIN "PropertyView" v ON v."propertyId" = p.id
      WHERE p."userId" = ${userId} AND v."createdAt" >= ${topStart} AND v."createdAt" <= ${now}
      GROUP BY p.id, p.title, p.city ORDER BY views DESC, p.id ASC LIMIT 5
    `),
  ]);
  const counts = { DRAFT: 0, PUBLISHED: 0, ARCHIVED: 0 };
  for (const group of groups) counts[group.status] = group._count._all;
  const viewsByDay = new Map(dailyViews.map((r) => [r.day, r.count]));
  const enquiriesByDay = new Map(dailyEnquiries.map((r) => [r.day, r.count]));
  const daily = Array.from({ length: days }, (_, index) => {
    const date = new Date(start.getTime() + index * 86400000)
      .toISOString()
      .slice(0, 10);
    return {
      date,
      views: viewsByDay.get(date) ?? 0,
      enquiries: enquiriesByDay.get(date) ?? 0,
    };
  });
  const weeks = new Map<string, number>();
  for (const item of daily) {
    const monday = new Date(item.date + "T00:00:00Z");
    monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() + 6) % 7));
    const key = monday.toISOString().slice(0, 10);
    weeks.set(key, (weeks.get(key) ?? 0) + item.enquiries);
  }
  return {
    counts,
    total: counts.DRAFT + counts.PUBLISHED + counts.ARCHIVED,
    enquiries,
    newThisWeek,
    totalViews,
    recent,
    daily,
    weekly: [...weeks].map(([date, enquiries]) => ({ date, enquiries })),
    leaders,
  };
}

export async function searchWorkspace(userId: string, query: string) {
  const q = query.trim().slice(0, 120);
  if (q.length < 2) return { properties: [], enquiries: [] };
  const [properties, enquiries] = await Promise.all([
    db.property.findMany({
      where: {
        userId,
        OR: [
          { title: { contains: q, mode: "insensitive" } },
          { city: { contains: q, mode: "insensitive" } },
        ],
      },
      take: 6,
      orderBy: { updatedAt: "desc" },
      select: { id: true, title: true, city: true },
    }),
    db.enquiry.findMany({
      where: {
        property: { userId },
        OR: [
          { name: { contains: q, mode: "insensitive" } },
          { property: { title: { contains: q, mode: "insensitive" } } },
        ],
      },
      take: 6,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        status: true,
        property: { select: { title: true } },
      },
    }),
  ]);
  return { properties, enquiries };
}

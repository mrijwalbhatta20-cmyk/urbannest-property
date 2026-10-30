import "server-only";

import {
  createHmac,
  randomUUID,
  timingSafeEqual,
} from "node:crypto";

import { db } from "@/lib/db";
import { Prisma } from "@/generated/prisma/client";

import {
  SOURCES,
  analyticsWindow,
  trafficSource,
} from "@/lib/analytics";

function secret() {
  const value = process.env.ANALYTICS_SECRET?.trim();

  return value && value.length >= 32 ? value : null;
}

export function analyticsConfigured() {
  return !!secret();
}

// One signed token per server-rendered public page.
// No tracking cookies or IP addresses are stored.
export function createViewToken(
  propertyId: string,
  source: unknown,
) {
  const key = secret();

  if (!key) return null;

  const payload = Buffer.from(
    JSON.stringify({
      id: randomUUID(),
      propertyId,
      source: trafficSource(source),
      at: Date.now(),
    }),
  ).toString("base64url");

  const signature = createHmac("sha256", key)
    .update(payload)
    .digest("hex");

  return `${payload}.${signature}`;
}

export function verifyViewToken(
  token: unknown,
  propertyId: string,
) {
  const key = secret();

  if (
    !key ||
    typeof token !== "string" ||
    token.length > 1000
  ) {
    return null;
  }

  const [payload, signature, extra] = token.split(".");

  if (
    !payload ||
    extra !== undefined ||
    !/^[a-f0-9]{64}$/.test(signature ?? "")
  ) {
    return null;
  }

  const expected = createHmac("sha256", key)
    .update(payload)
    .digest();

  if (
    !timingSafeEqual(
      expected,
      Buffer.from(signature, "hex"),
    )
  ) {
    return null;
  }

  try {
    const value = JSON.parse(
      Buffer.from(payload, "base64url").toString(),
    );

    if (
      !value ||
      value.propertyId !== propertyId ||
      typeof value.id !== "string" ||
      !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(
        value.id,
      ) ||
      typeof value.source !== "string" ||
      !Object.hasOwn(SOURCES, value.source) ||
      !Number.isFinite(value.at) ||
      value.at > Date.now() + 60_000 ||
      Date.now() - value.at > 30 * 60 * 1000
    ) {
      return null;
    }

    return {
      id: value.id as string,
      source: value.source as string,
    };
  } catch {
    return null;
  }
}

export async function recordView(
  token: unknown,
  propertyId: string,
  clerkId: string | null,
) {
  const view = verifyViewToken(token, propertyId);

  if (!view) return false;

  // Recheck publication and ownership during the insert.
  // Repeated requests with the same token count only once.
  await db.$executeRaw`
    INSERT INTO "PropertyView"
      ("id", "propertyId", "source", "createdAt")
    SELECT
      ${view.id}::uuid,
      p."id",
      ${view.source},
      ${new Date()}
    FROM "Property" p
    JOIN "User" u ON u."id" = p."userId"
    WHERE p."id" = ${propertyId}
      AND p."status" = 'PUBLISHED'
      AND u."clerkId" <> ${clerkId ?? ""}
    ON CONFLICT ("id") DO NOTHING
  `;

  return true;
}

type ViewRow = {
  propertyId: string;
  day: string;
  source: string;
  count: number;
};

type EnquiryRow = {
  propertyId: string;
  day: string;
  kind: string;
  count: number;
};

export async function getAnalytics(
  clerkId: string,
  days: 7 | 30,
  propertyId?: string,
) {
  const properties = await db.property.findMany({
    where: {
      user: { clerkId },
    },
    select: {
      id: true,
      title: true,
      status: true,
      analyticsStartedAt: true,
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  if (
    propertyId &&
    !properties.some((property) => property.id === propertyId)
  ) {
    return null;
  }

  const { start, end } = analyticsWindow(days);

  const filter = propertyId
    ? Prisma.sql`AND p."id" = ${propertyId}`
    : Prisma.empty;

  const [views, enquiries] = await Promise.all([
    db.$queryRaw<ViewRow[]>(Prisma.sql`
      SELECT
        v."propertyId",
        to_char(v."createdAt", 'YYYY-MM-DD') AS day,
        v."source",
        COUNT(*)::int AS count
      FROM "PropertyView" v
      JOIN "Property" p ON p."id" = v."propertyId"
      JOIN "User" u ON u."id" = p."userId"
      WHERE u."clerkId" = ${clerkId}
        ${filter}
        AND v."createdAt" >= ${start}
        AND v."createdAt" <= ${end}
        AND v."createdAt" >= p."analyticsStartedAt"
      GROUP BY v."propertyId", day, v."source"
    `),

    db.$queryRaw<EnquiryRow[]>(Prisma.sql`
      SELECT
        e."propertyId",
        to_char(e."createdAt", 'YYYY-MM-DD') AS day,
        e."kind"::text AS kind,
        COUNT(*)::int AS count
      FROM "Enquiry" e
      JOIN "Property" p ON p."id" = e."propertyId"
      JOIN "User" u ON u."id" = p."userId"
      WHERE u."clerkId" = ${clerkId}
        ${filter}
        AND e."createdAt" >= ${start}
        AND e."createdAt" <= ${end}
        AND e."createdAt" >= p."analyticsStartedAt"
      GROUP BY e."propertyId", day, e."kind"
    `),
  ]);

  const rows = properties
    .filter((property) => !propertyId || property.id === propertyId)
    .map((property) => ({
      ...property,
      views: 0,
      enquiries: 0,
      viewing: 0,
    }));

  const byId = new Map(
    rows.map((property) => [property.id, property]),
  );

  const daily = Array.from({ length: days }, (_, index) => ({
    date: new Date(
      start.getTime() + index * 86_400_000,
    )
      .toISOString()
      .slice(0, 10),
    views: 0,
    enquiries: 0,
  }));

  const byDay = new Map(
    daily.map((day) => [day.date, day]),
  );

  const sources = Object.entries(SOURCES).map(
    ([key, label]) => ({
      key,
      label,
      views: 0,
    }),
  );

  for (const row of views) {
    const property = byId.get(row.propertyId);
    const day = byDay.get(row.day);

    if (property) property.views += row.count;
    if (day) day.views += row.count;

    const source = sources.find(
      (item) => item.key === row.source,
    );

    if (source) source.views += row.count;
  }

  for (const row of enquiries) {
    const property = byId.get(row.propertyId);
    const day = byDay.get(row.day);

    if (property) {
      property.enquiries += row.count;

      if (row.kind === "VIEWING") {
        property.viewing += row.count;
      }
    }

    if (day) day.enquiries += row.count;
  }

  const totals = rows.reduce(
    (total, property) => ({
      views: total.views + property.views,
      enquiries: total.enquiries + property.enquiries,
      viewing: total.viewing + property.viewing,
    }),
    {
      views: 0,
      enquiries: 0,
      viewing: 0,
    },
  );

  return {
    properties,
    rows,
    daily,
    sources,
    totals,
    start,
    end,
  };
}
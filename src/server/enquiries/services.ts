import "server-only";

import { createHash } from "node:crypto";
import { db } from "@/lib/db";
import type { Prisma } from "@/generated/prisma/client";

export class EnquiryError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export function json(data: unknown, status = 200) {
  return Response.json(data, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      ...(status === 429 ? { "Retry-After": "3600" } : {}),
    },
  });
}

export function failure(error: unknown) {
  return error instanceof EnquiryError
    ? json({ error: error.message }, error.status)
    : json({ error: "Unable to save. Please try again." }, 503);
}

export async function readBody(
  request: Request,
): Promise<Record<string, unknown>> {
  if (request.headers.get("origin") !== new URL(request.url).origin) {
    throw new EnquiryError(403, "Please submit from this website.");
  }

  if (
    request.headers.get("content-type")?.split(";")[0].trim() !==
    "application/json"
  ) {
    throw new EnquiryError(415, "Expected a JSON request.");
  }

  const reader = request.body?.getReader();

  if (!reader) {
    throw new EnquiryError(400, "The request is empty.");
  }

  const chunks: Uint8Array[] = [];
  let size = 0;

  try {
    while (true) {
      const { value, done } = await reader.read();

      if (done) break;

      size += value.byteLength;

      if (size > 16384) {
        await reader.cancel();
        throw new EnquiryError(413, "Your message is too large.");
      }

      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  let value: unknown;

  try {
    value = JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    throw new EnquiryError(400, "Invalid request.");
  }

  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new EnquiryError(400, "Invalid request.");
  }

  return value as Record<string, unknown>;
}

function field(
  body: Record<string, unknown>,
  key: string,
  max: number,
  min = 0,
) {
  const value = body[key];

  if (typeof value !== "string") {
    throw new EnquiryError(400, `Please check ${key}.`);
  }

  const text = value.trim();

  if (
    text.length < min ||
    text.length > max ||
    /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(text)
  ) {
    throw new EnquiryError(400, `Please check ${key}.`);
  }

  return text;
}

export function validateEnquiry(
  body: Record<string, unknown>,
  now = new Date(),
) {
  const name = field(body, "name", 120, 2);
  const email = field(body, "email", 254, 3).toLowerCase();
  const phone = field(body, "phone", 40);
  const message = field(body, "message", 3000, 10);
  const requestId = field(body, "requestId", 36, 36);

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new EnquiryError(400, "Enter a valid email address.");
  }

  if (
    /[\r\n]/.test(name) ||
    (phone && !/^\+?[\d ().-]{5,40}$/.test(phone))
  ) {
    throw new EnquiryError(400, "Check your name and phone number.");
  }

  if (
    !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(
      requestId,
    )
  ) {
    throw new EnquiryError(400, "Refresh the page and try again.");
  }

  const kind = body.kind;

  if (kind !== "GENERAL" && kind !== "VIEWING") {
    throw new EnquiryError(400, "Choose an enquiry type.");
  }

  if (body.consent !== true) {
    throw new EnquiryError(
      400,
      "Please agree to share your details with the agent.",
    );
  }

  let preferredDate: Date | null = null;

  if (kind === "VIEWING") {
    const date = field(body, "preferredDate", 10, 10);

    const last = new Date(now.getTime() + 180 * 86400000)
      .toISOString()
      .slice(0, 10);

    preferredDate = new Date(`${date}T00:00:00.000Z`);

    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      !Number.isFinite(preferredDate.getTime()) ||
      preferredDate.toISOString().slice(0, 10) !== date ||
      date < now.toISOString().slice(0, 10) ||
      date > last
    ) {
      throw new EnquiryError(
        400,
        "Choose a valid date within the next 180 days.",
      );
    }
  }

  return {
    requestId,
    name,
    email,
    phone,
    message,
    kind: kind as "GENERAL" | "VIEWING",
    preferredDate,
  };
}

async function consumeLimit(
  tx: Prisma.TransactionClient,
  key: string,
  limit: number,
) {
  // PostgreSQL checks and increments the counter atomically.
  const rows = await tx.$queryRaw<{ count: number }[]>`
    INSERT INTO "EnquiryLimit" ("key", "count", "resetAt")
    VALUES (${key}, 1, CURRENT_TIMESTAMP + INTERVAL '1 hour')
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE
        WHEN "EnquiryLimit"."resetAt" <= CURRENT_TIMESTAMP
        THEN 1
        ELSE "EnquiryLimit"."count" + 1
      END,
      "resetAt" = CASE
        WHEN "EnquiryLimit"."resetAt" <= CURRENT_TIMESTAMP
        THEN CURRENT_TIMESTAMP + INTERVAL '1 hour'
        ELSE "EnquiryLimit"."resetAt"
      END
    WHERE
      "EnquiryLimit"."resetAt" <= CURRENT_TIMESTAMP
      OR "EnquiryLimit"."count" < ${limit}
    RETURNING "count"
  `;

  if (!rows.length) {
    throw new EnquiryError(
      429,
      "Too many enquiries. Please try again in one hour or contact the agent directly.",
    );
  }
}

export async function submitEnquiry(
  propertyId: string,
  body: Record<string, unknown>,
) {
  // Honeypot submissions create no enquiry.
  if (typeof body.website === "string" && body.website.trim()) {
    return;
  }

  const input = validateEnquiry(body);

  if (!/^[a-zA-Z0-9_-]{1,100}$/.test(propertyId)) {
    throw new EnquiryError(404, "Property unavailable.");
  }

  // Remove old expired counters. Visitor IPs are not stored.
  await db.enquiryLimit.deleteMany({
    where: {
      resetAt: {
        lt: new Date(Date.now() - 86400000),
      },
    },
  });

  await db.$transaction(
    async (tx) => {
      // Coordinate with publication changes and property deletion.
      const properties = await tx.$queryRaw<{ id: string }[]>`
        SELECT "id"
        FROM "Property"
        WHERE "id" = ${propertyId}
          AND "status" = 'PUBLISHED'
        FOR UPDATE
      `;

      if (!properties.length) {
        throw new EnquiryError(
          404,
          "This property is no longer accepting enquiries.",
        );
      }

      const existing = await tx.enquiry.findUnique({
        where: { requestId: input.requestId },
      });

      if (existing) {
        if (
          existing.propertyId === propertyId &&
          existing.email === input.email &&
          existing.name === input.name &&
          existing.phone === input.phone &&
          existing.message === input.message &&
          existing.kind === input.kind &&
          existing.preferredDate?.getTime() ===
            input.preferredDate?.getTime()
        ) {
          return;
        }

        throw new EnquiryError(
          409,
          "This submission has changed. Refresh and try again.",
        );
      }

      const emailKey = createHash("sha256")
        .update(input.email)
        .digest("hex");

      const propertyKey = createHash("sha256")
        .update(propertyId)
        .digest("hex");

      await consumeLimit(tx, `email:${emailKey}`, 5);
      await consumeLimit(tx, `property:${propertyKey}`, 50);

      await tx.enquiry.create({
        data: {
          propertyId,
          ...input,
        },
      });
    },
    {
      maxWait: 5000,
      timeout: 10000,
    },
  );
}

export async function changeStatus(
  clerkId: string,
  id: string,
  status: unknown,
) {
  if (
    status !== "NEW" &&
    status !== "CONTACTED" &&
    status !== "CLOSED"
  ) {
    throw new EnquiryError(400, "Invalid enquiry status.");
  }

  const result = await db.enquiry.updateMany({
    where: {
      id,
      property: {
        user: { clerkId },
      },
    },
    data: { status },
  });

  if (!result.count) {
    throw new EnquiryError(404, "Enquiry not found.");
  }
}
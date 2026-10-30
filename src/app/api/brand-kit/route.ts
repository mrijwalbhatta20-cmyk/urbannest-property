import { auth } from "@clerk/nextjs/server";
import { PutObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { db } from "@/lib/db";
import { getStorage } from "@/lib/storage/r2";

export const runtime = "nodejs";

const MAX_FILE = 2 * 1024 * 1024;
const MAX_BODY = 5 * 1024 * 1024;

class InputError extends Error {
  constructor(message: string, public status = 400) {
    super(message);
  }
}

const json = (body: object, status = 200) =>
  Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });

async function readForm(request: Request) {
  if (!request.headers.get("content-type")?.startsWith("multipart/form-data;")) {
    throw new InputError("Please submit the brand form.");
  }

  const reader = request.body?.getReader();

  if (!reader) throw new InputError("Empty request.");

  const chunks: Uint8Array[] = [];
  let size = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();

      if (done) break;

      size += value.byteLength;

      if (size > MAX_BODY) {
        await reader.cancel();
        throw new InputError("Upload at most two images, 2 MB each.", 413);
      }

      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  try {
    return await new Response(Buffer.concat(chunks), {
      headers: {
        "Content-Type": request.headers.get("content-type")!,
      },
    }).formData();
  } catch {
    throw new InputError("Could not read the form. Please try again.");
  }
}

function field(
  form: FormData,
  name: string,
  max: number,
  required = false,
) {
  const value = form.get(name);

  if (typeof value !== "string") {
    throw new InputError(`Missing ${name}.`);
  }

  const text = value.trim();

  if ((required && !text) || text.length > max) {
    throw new InputError(`Check ${name} (maximum ${max} characters).`);
  }

  return text;
}

async function image(
  form: FormData,
  slot: "logo" | "headshot",
) {
  const value = form.get(slot);

  if (value === null) return null;

  if (!(value instanceof File) || !value.size || value.size > MAX_FILE) {
    throw new InputError(`${slot}: choose an image up to 2 MB.`);
  }

  try {
    const pipeline = sharp(
      Buffer.from(await value.arrayBuffer()),
      {
        limitInputPixels: 20_000_000,
        animated: true,
      },
    );

    const meta = await pipeline.metadata();

    if (
      !meta.format ||
      !["jpeg", "png", "webp"].includes(meta.format) ||
      (meta.pages ?? 1) > 1
    ) {
      throw new Error("Unsupported image");
    }

    return await pipeline
      .rotate()
      .resize({
        width: 800,
        height: 800,
        fit: "inside",
        withoutEnlargement: true,
      })
      .webp({ quality: 88 })
      .toBuffer();
  } catch {
    throw new InputError(
      `${slot}: use a valid, non-animated JPG, PNG, or WebP under 20 megapixels.`,
    );
  }
}

async function removeObjects(keys: string[]) {
  if (!keys.length) return;

  try {
    const { client, bucket } = getStorage();

    for (const Key of keys) {
      try {
        await client.send(
          new DeleteObjectCommand({ Bucket: bucket, Key }),
        );
      } catch {
        console.error("Brand asset cleanup failed", Key);
      }
    }
  } catch {
    console.error("Brand asset cleanup could not access storage");
  }
}

export async function POST(request: Request) {
  const { userId } = await auth();

  if (!userId) {
    return json({ error: "Please sign in again." }, 401);
  }

  if (request.headers.get("origin") !== new URL(request.url).origin) {
    return json({ error: "Request origin is not allowed." }, 403);
  }

  const uploaded: string[] = [];
  let committed = false;

  try {
    const user = await db.user.findUnique({
      where: { clerkId: userId },
      select: { id: true },
    });

    if (!user) {
      return json(
        { error: "Open the brand kit page and try again." },
        404,
      );
    }

    const form = await readForm(request);

    const data = {
      agentName: field(form, "agentName", 120, true),
      brokerage: field(form, "brokerage", 160),
      email: field(form, "email", 254, true),
      phone: field(form, "phone", 40),
      website: field(form, "website", 300),
      brandColor: field(form, "brandColor", 7, true),
    };

    const revision = field(form, "revision", 40, true);

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
      throw new InputError("Enter a valid contact email.");
    }

    if (!/^#[0-9a-f]{6}$/i.test(data.brandColor)) {
      throw new InputError("Choose a valid brand colour.");
    }

    if (data.website) {
      let url: URL;

      try {
        url = new URL(data.website);
      } catch {
        throw new InputError(
          "Website must start with https:// or http://.",
        );
      }

      if (
        !["https:", "http:"].includes(url.protocol) ||
        !url.hostname ||
        url.username ||
        url.password
      ) {
        throw new InputError(
          "Enter a public website URL without login details.",
        );
      }
    }

    const changes: {
      logoKey?: string | null;
      headshotKey?: string | null;
    } = {};

    // Validate both images before uploading either one.
    const buffers = {
      logo: await image(form, "logo"),
      headshot: await image(form, "headshot"),
    };

    for (const slot of ["logo", "headshot"] as const) {
      if (buffers[slot]) {
        const { client, bucket } = getStorage();
        const Key = `brands/${user.id}/${randomUUID()}.webp`;

        uploaded.push(Key);

        await client.send(
          new PutObjectCommand({
            Bucket: bucket,
            Key,
            Body: buffers[slot],
            ContentType: "image/webp",
          }),
        );

        changes[`${slot}Key`] = Key;
      } else if (form.get(`remove_${slot}`) === "true") {
        changes[`${slot}Key`] = null;
      }
    }

    const result = await db.$transaction(async (tx) => {
      // Serialize saves, including creation of the first brand profile.
      await tx.user.update({
        where: { id: user.id },
        data: { updatedAt: new Date() },
      });

      const old = await tx.brandProfile.findUnique({
        where: { userId: user.id },
      });

      if ((old?.updatedAt.toISOString() ?? "new") !== revision) {
        throw new InputError(
          "Your brand kit changed in another tab. Reload this page before saving.",
          409,
        );
      }

      const saved = await tx.brandProfile.upsert({
        where: { userId: user.id },
        create: {
          userId: user.id,
          ...data,
          ...changes,
        },
        update: {
          ...data,
          ...changes,
        },
      });

      const obsolete = ["logoKey", "headshotKey"] as const;

      return {
        saved,
        obsolete: obsolete.flatMap((key) =>
          old?.[key] &&
          changes[key] !== undefined &&
          old[key] !== saved[key]
            ? [old[key]]
            : [],
        ),
      };
    });

    committed = true;

    await removeObjects(result.obsolete);

    return json({
      revision: result.saved.updatedAt.toISOString(),
      hasLogo: !!result.saved.logoKey,
      hasHeadshot: !!result.saved.headshotKey,
    });
  } catch (error) {
    if (!committed) {
      await removeObjects(uploaded);
    }

    return json(
      {
        error:
          error instanceof InputError
            ? error.message
            : "Could not save your brand kit. Please try again.",
      },
      error instanceof InputError ? error.status : 500,
    );
  }
}

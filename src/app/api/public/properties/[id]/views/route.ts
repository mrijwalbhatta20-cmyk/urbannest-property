import { auth } from "@clerk/nextjs/server";

import { recordView } from "@/server/analytics";
import {
  failure,
  json,
  readBody,
} from "@/server/enquiries/service";

export const runtime = "nodejs";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const body = await readBody(request);
    const { id } = await params;

    if (!/^[a-zA-Z0-9_-]{1,100}$/.test(id)) {
      return json(
        { error: "Invalid property." },
        400,
      );
    }

    // Basic filtering, not comprehensive bot detection.
    const userAgent = request.headers.get("user-agent") ?? "";

    if (/bot|crawler|spider|headless|preview/i.test(userAgent)) {
      return json({ ok: true });
    }

    const { userId } = await auth();

    const accepted = await recordView(
      body.token,
      id,
      userId,
    );

    if (!accepted) {
      return json(
        { error: "Invalid or expired view token." },
        400,
      );
    }

    return json({ ok: true });
  } catch (error) {
    return failure(error);
  }
}
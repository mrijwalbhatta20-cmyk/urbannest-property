import {
  failure,
  json,
  readBody,
  submitEnquiry,
} from "@/server/enquiries/service";
import { notifyEnquiry } from "@/server/enquiries/notify";

export const runtime = "nodejs";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const body = await readBody(request);
    const { id } = await params;

    // Validate and save before attempting email delivery.
    await submitEnquiry(id, body);

    const honeypot =
      typeof body.website === "string" && body.website.trim();

    if (!honeypot && typeof body.requestId === "string") {
      await notifyEnquiry(id, body.requestId);
    }

    return json({ ok: true });
  } catch (error) {
    return failure(error);
  }
}
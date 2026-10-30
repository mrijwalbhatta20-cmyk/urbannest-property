import { auth } from "@clerk/nextjs/server";
import {
  changeStatus,
  failure,
  json,
  readBody,
} from "@/server/enquiries/service";

export const runtime = "nodejs";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ enquiryId: string }> },
) {
  try {
    const { userId } = await auth();

    if (!userId) {
      return json({ error: "Please sign in to continue." }, 401);
    }

    const { enquiryId } = await params;
    const body = await readBody(request);

    // The existing service verifies that this agent owns the property.
    await changeStatus(userId, enquiryId, body.status);

    return json({ ok: true });
  } catch (error) {
    return failure(error);
  }
}
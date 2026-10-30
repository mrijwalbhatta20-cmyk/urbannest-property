import "server-only";
import { db } from "@/lib/db";

// Email failure does not undo the enquiry saved in the agent inbox.
export async function notifyEnquiry(propertyId: string, requestId: string) {
  try {
    const development = process.env.NODE_ENV !== "production";
    const apiKey = process.env.RESEND_API_KEY?.trim();
    const from = development
      ? "UrbanNest <onboarding@resend.dev>"
      : process.env.ENQUIRY_EMAIL_FROM?.trim();
    if (!apiKey || !from) {
      console.warn(
        "[UrbanNest email] Configure RESEND_API_KEY and a verified ENQUIRY_EMAIL_FROM for production.",
      );
      return;
    }

    const enquiry = await db.enquiry.findFirst({
      where: { propertyId, requestId },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        message: true,
        kind: true,
        preferredDate: true,
        createdAt: true,
        property: {
          select: {
            title: true,
            user: {
              select: {
                email: true,
                brandProfile: { select: { email: true } },
              },
            },
          },
        },
      },
    });

    if (!enquiry) return;
    const recipient = development
      ? process.env.ENQUIRY_EMAIL_TEST_TO?.trim()
      : enquiry.property.user.brandProfile?.email ||
        enquiry.property.user.email;
    if (!recipient || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient)) {
      console.warn(
        "[UrbanNest email] Configure the recipient email. The enquiry is saved.",
      );
      return;
    }
    const origin =
      process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
      (development ? "http://localhost:3000" : "");

    // Resend retains idempotency keys for 24 hours.
    // Never resend old submissions after that protection expires.
    if (Date.now() - enquiry.createdAt.getTime() >= 23 * 60 * 60 * 1000) {
      return;
    }

    const title = enquiry.property.title.replace(/[\r\n]/g, " ");
    const viewing = enquiry.kind === "VIEWING";

    const text = [
      "UrbanNest — new property enquiry",
      "",
      `Property: ${title}`,
      `Type: ${viewing ? "Viewing request" : "General enquiry"}`,
      `Name: ${enquiry.name}`,
      `Email: ${enquiry.email}`,
      `Phone: ${enquiry.phone || "Not supplied"}`,
      ...(viewing
        ? [
            `Preferred date: ${
              enquiry.preferredDate?.toISOString().slice(0, 10) ??
              "Not supplied"
            }`,
            "This is a request. The viewing is not confirmed.",
          ]
        : []),
      "",
      "Message:",
      enquiry.message,
      "",
      origin
        ? `Open your inbox: ${origin}/dashboard/enquiries`
        : "Open UrbanNest → Enquiries",
      "",
      "Reply to this email to contact the buyer.",
      `Enquiry reference: ${enquiry.id}`,
      ...(development
        ? ["Test notification sent to your configured Resend account email."]
        : []),
    ].join("\n");

    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "Idempotency-Key": `enquiry-notification/${enquiry.id}`,
      },
      body: JSON.stringify({
        from,
        to: [recipient],
        reply_to: enquiry.email,
        subject: `${viewing ? "Viewing request" : "New enquiry"}: ${title}`,
        text,
      }),
      signal: AbortSignal.timeout(8000),
    });

    if (!response.ok) {
      console.warn(
        `[UrbanNest email] Resend returned HTTP ${response.status}. Check Resend Logs. The enquiry is saved.`,
      );
      return;
    }

    console.info("[UrbanNest email] Notification accepted by Resend.");
  } catch {
    // Never expose credentials or buyer details in error logs.
    console.warn(
      "[UrbanNest email] Notification failed or timed out. The enquiry is saved.",
    );
  }
}

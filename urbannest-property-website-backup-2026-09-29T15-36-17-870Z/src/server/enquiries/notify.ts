import "server-only";
import { db } from "@/lib/db";

// Local testing only. Configure a verified sender before enabling production.
export async function notifyEnquiry(propertyId: string, requestId: string) {
  try {
    if (process.env.NODE_ENV !== "development") return;

    const apiKey = process.env.RESEND_API_KEY?.trim();
    const recipient = process.env.ENQUIRY_EMAIL_TEST_TO?.trim();

    if (
      !apiKey ||
      !recipient ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient)
    ) {
      console.warn(
        "[UrbanNest email] Set RESEND_API_KEY and ENQUIRY_EMAIL_TEST_TO in .env.local.",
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
        property: { select: { title: true } },
      },
    });

    if (!enquiry) return;

    // Resend retains idempotency keys for 24 hours.
    // Never resend old submissions after that protection expires.
    if (
      Date.now() - enquiry.createdAt.getTime() >=
      23 * 60 * 60 * 1000
    ) {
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
      "Open your inbox: http://localhost:3000/dashboard/enquiries",
      "The local link works on the computer running UrbanNest.",
      "",
      "Reply to this email to contact the buyer.",
      `Enquiry reference: ${enquiry.id}`,
      "Test notification sent to your configured Resend account email.",
    ].join("\n");

    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "Idempotency-Key": `enquiry-notification/${enquiry.id}`,
      },
      body: JSON.stringify({
        from: "UrbanNest <onboarding@resend.dev>",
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
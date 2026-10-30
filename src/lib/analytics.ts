export const SOURCES = {
  direct: "Direct / untagged",
  facebook: "Facebook",
  instagram: "Instagram",
  whatsapp: "WhatsApp",
  linkedin: "LinkedIn",
  email: "Email",
  qr: "QR code",
  other: "Other tagged links",
} as const;

export type TrafficSource = keyof typeof SOURCES;

export function trafficSource(value: unknown): TrafficSource {
  if (typeof value !== "string" || !value.trim()) {
    return "direct";
  }

  const source = value.trim().toLowerCase();

  const aliases: Record<string, TrafficSource> = {
    fb: "facebook",
    ig: "instagram",
    wa: "whatsapp",
    newsletter: "email",
  };

  if (Object.hasOwn(aliases, source)) {
    return aliases[source];
  }

  return Object.hasOwn(SOURCES, source)
    ? (source as TrafficSource)
    : "other";
}

export function analyticsWindow(
  days: 7 | 30,
  now = new Date(),
) {
  const start = new Date(now);

  start.setUTCHours(0, 0, 0, 0);
  start.setUTCDate(start.getUTCDate() - days + 1);

  return { start, end: now };
}

export function conversion(
  enquiries: number,
  views: number,
) {
  return views
    ? `${((enquiries / views) * 100).toFixed(1)}%`
    : "—";
}
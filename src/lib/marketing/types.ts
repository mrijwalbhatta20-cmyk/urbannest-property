import type { PropertyPresentation } from "@/lib/property-templates";

export type MarketingData = {
  property: PropertyPresentation;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  publicUrl: string;
  canShare: boolean;
};

export const FORMATS = {
  square: {
    label: "Square · 1080 × 1080",
    width: 1080,
    height: 1080,
  },
  portrait: {
    label: "Portrait · 1080 × 1350",
    width: 1080,
    height: 1350,
  },
  story: {
    label: "Story · 1080 × 1920",
    width: 1080,
    height: 1920,
  },
  flyer: {
    label: "PDF flyer · A4",
    width: 1654,
    height: 2339,
  },
} as const;

export type Format = keyof typeof FORMATS;
export type Design = "clean" | "editorial" | "bold";

export type ExportOptions = {
  format: Format;
  design: Design;
  headline: string;
  subheading: string;
  photoIds: string[];
  includeQR: boolean;
};

export function readableAccent(colour: string) {
  if (!/^#[0-9a-f]{6}$/i.test(colour)) return "#25483e";

  const components = [1, 3, 5].map((start) => {
    const value = parseInt(colour.slice(start, start + 2), 16) / 255;

    return value <= 0.04045
      ? value / 12.92
      : ((value + 0.055) / 1.055) ** 2.4;
  });

  const luminance =
    components[0] * 0.2126 +
    components[1] * 0.7152 +
    components[2] * 0.0722;

  return luminance > 0.18 ? "#202723" : colour;
}
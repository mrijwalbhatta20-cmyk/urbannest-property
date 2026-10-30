import type { PublicLocation } from "@/lib/property-location";
export const PROPERTY_TEMPLATES = [
  {
    id: "modern",
    name: "Modern",
    description: "Wide photography, clean lines and clear details.",
  },
  {
    id: "editorial",
    name: "Editorial",
    description: "A warm, split layout with generous typography.",
  },
  {
    id: "classic",
    name: "Classic",
    description: "A centred introduction and timeless presentation.",
  },
] as const;

export type PropertyTemplate = (typeof PROPERTY_TEMPLATES)[number]["id"];

export function isPropertyTemplate(value: unknown): value is PropertyTemplate {
  return PROPERTY_TEMPLATES.some((template) => template.id === value);
}

export type AgentBrand = {
  agentName: string;
  brokerage: string;
  email: string;
  phone: string;
  website: string;
  brandColor: string;
  logo: string | null;
  headshot: string | null;
};

export type PropertyPresentation = {
  mapLocation?: PublicLocation | null;
  numericPrice?: number;
  currency?: string;
  listingIntent?: string;
  parking?: number | null;
  features?: string[];
  brand?: AgentBrand | null;
  id: string;
  title: string;
  location: string;
  address: string;
  price: string;
  description: string;
  template: PropertyTemplate;
  facts: { label: string; value: string }[];
  details: { label: string; value: string }[];
  coverPhotoId: string | null;
  photos: {
    id: string;
    src: string;
    alt: string;
    caption?: string;
    category?: string;
  }[];
};

import "server-only";
import { publicLocation, emptyLocation } from "@/lib/property-location";

import { db } from "@/lib/db";
import {
  isPropertyTemplate,
  type PropertyPresentation,
} from "@/lib/property-templates";
import type { MarketingData } from "@/lib/marketing/types";

const countries = {
  US: "United States",
  GB: "United Kingdom",
  CA: "Canada",
  AE: "United Arab Emirates",
};

const locales = {
  US: "en-US",
  GB: "en-GB",
  CA: "en-CA",
  AE: "en-AE",
};

export async function getPropertyPresentation(
  id: string,
  viewer: { clerkId: string } | "public",
): Promise<MarketingData | null> {
  const property = await db.property.findFirst({
    where:
      viewer === "public"
        ? { id, status: "PUBLISHED" }
        : { id, user: { clerkId: viewer.clerkId } },
    include: {
      user: {
        select: {
          brandProfile: true,
        },
      },
      photos: {
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
        select: {
          id: true,
          altText: true,
          caption: true,
          category: true,
        },
      },
    },
  });

  if (!property) return null;

  const country = countries[property.market];
  const locale = locales[property.market];

  const price = new Intl.NumberFormat(locale, {
    style: "currency",
    currency: property.currency,
    currencyDisplay: "code",
    maximumFractionDigits: 2,
  }).format(Number(property.price.toString()));

  const facts: PropertyPresentation["facts"] = [];

  if (property.bedrooms != null) {
    facts.push({
      label: "Bedrooms",
      value: String(property.bedrooms),
    });
  }

  if (property.bathrooms != null) {
    facts.push({
      label: "Bathrooms",
      value: property.bathrooms.toString(),
    });
  }

  if (property.floorArea != null) {
    facts.push({
      label: property.floorAreaUnit === "SQ_M" ? "Area · sq m" : "Area · sq ft",
      value: new Intl.NumberFormat(locale, {
        maximumFractionDigits: 2,
      }).format(Number(property.floorArea.toString())),
    });
  }

  const publicPath = `/p/${encodeURIComponent(property.id)}`;

  let origin = "";
  let canShare = false;

  try {
    const url = new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "");

    if (
      ["http:", "https:"].includes(url.protocol) &&
      !url.username &&
      !url.password
    ) {
      origin = url.origin;

      canShare =
        url.protocol === "https:" &&
        !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) &&
        !url.hostname.endsWith(".local");
    }
  } catch {
    // A public domain can be configured after local development.
  }

  const brand = property.user.brandProfile;

  const asset = (slot: "logo" | "headshot") =>
    viewer === "public"
      ? `/api/public/properties/${property.id}/assets/${slot}`
      : `/api/brand-kit/assets/${slot}?v=${encodeURIComponent(
          brand!.updatedAt.toISOString(),
        )}`;

  let website = "";

  try {
    const url = new URL(brand?.website ?? "");

    if (
      ["https:", "http:"].includes(url.protocol) &&
      !url.username &&
      !url.password
    ) {
      website = url.href;
    }
  } catch {
    // Agent website is optional.
  }

  return {
    status: property.status,
    publicUrl: origin ? origin + publicPath : "",
    canShare,
    property: {
      id: property.id,
      title: property.title,
      price,
      numericPrice: Number(property.price),
      currency: property.currency,
      listingIntent: property.listingIntent,
      parking: property.parking,
      features: property.features,
      mapLocation: publicLocation(
        {
          ...emptyLocation,
          lat: property.latitude == null ? null : Number(property.latitude),
          lng: property.longitude == null ? null : Number(property.longitude),
          formattedAddress: property.formattedAddress ?? "",
          showExactLocation: property.showExactLocation,
        },
        [property.city, property.region, country].filter(Boolean).join(", "),
      ),

      location: [property.city, property.region, country]
        .filter(Boolean)
        .join(", "),
      address: (property.showExactLocation
        ? [
            property.addressLine1,
            property.city,
            property.region,
            property.postalCode,
            country,
          ]
        : [property.city, property.region, country]
      )
        .filter(Boolean)
        .join(", "),
      description: property.description?.trim() ?? "",
      template: isPropertyTemplate(property.websiteTemplate)
        ? property.websiteTemplate
        : "modern",
      coverPhotoId: property.coverPhotoId,
      facts,
      details: [
        { label: "Asking price", value: price },
        { label: "City", value: property.city },
        ...(property.region
          ? [{ label: "State / region", value: property.region }]
          : []),
        { label: "Country", value: country },
        ...(property.showExactLocation && property.postalCode
          ? [{ label: "Postal code", value: property.postalCode }]
          : []),
        ...facts,
      ],
      photos: property.photos.map((photo, index) => ({
        id: photo.id,
        caption: photo.caption ?? "",
        category: photo.category,
        src:
          viewer === "public"
            ? `/api/public/properties/${property.id}/assets/${photo.id}`
            : `/api/property-photos/${photo.id}`,
        alt: photo.altText?.trim() || `${property.title} — photo ${index + 1}`,
      })),
      brand: brand
        ? {
            agentName: brand.agentName,
            brokerage: brand.brokerage,
            email: brand.email,
            phone: brand.phone,
            website,
            brandColor: /^#[0-9a-f]{6}$/i.test(brand.brandColor)
              ? brand.brandColor
              : "#25483e",
            logo: brand.logoKey ? asset("logo") : null,
            headshot: brand.headshotKey ? asset("headshot") : null,
          }
        : null,
    },
  };
}

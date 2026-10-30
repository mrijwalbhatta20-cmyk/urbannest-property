import type { Metadata } from "next";
import { cache } from "react";
import { notFound } from "next/navigation";

import { getPropertyPresentation } from "@/server/properties/presentation";
import { PropertySite } from "@/components/property-website/website-preview";

import PropertyEnquiryForm, {
  PropertyEnquiryProvider,
} from "@/components/enquiries/property-enquiry-form";

import PropertyView from "@/components/analytics/property-view";
import { createViewToken } from "@/server/analytics";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

const getPublic = cache((id: string) =>
  getPropertyPresentation(id, "public"),
);

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const data = await getPublic((await params).id);

  if (!data) {
    return {
      title: "Property unavailable",
      robots: { index: false },
    };
  }

  const property = data.property;

  const description =
    property.description.slice(0, 160) ||
    `${property.title} in ${property.location}. ${property.price}.`;

  const cover =
    property.photos.find(
      (photo) => photo.id === property.coverPhotoId,
    ) ?? property.photos[0];

  return {
    title: property.title,
    description,

    ...(data.canShare
      ? { alternates: { canonical: data.publicUrl } }
      : { robots: { index: false } }),

    openGraph: {
      title: property.title,
      description,
      type: "website",

      ...(data.canShare
        ? {
            url: data.publicUrl,
            images: cover
              ? [
                  {
                    url: new URL(
                      cover.src,
                      data.publicUrl,
                    ).href,
                    alt: cover.alt,
                  },
                ]
              : [],
          }
        : {}),
    },
  };
}

export default async function PublicPropertyPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{
    utm_source?: string | string[];
  }>;
}) {
  const data = await getPublic((await params).id);

  if (!data) notFound();

  const query = await searchParams;

  const token = createViewToken(
    data.property.id,
    query.utm_source,
  );

  return (
    <PropertyEnquiryProvider propertyId={data.property.id}>
      <PropertyView
        propertyId={data.property.id}
        token={token}
      />

      <PropertySite
        data={data.property}
        template={data.property.template}
      />

      {!data.property.brand && (
        <section className="mx-auto max-w-3xl">
          <PropertyEnquiryForm />
        </section>
      )}
    </PropertyEnquiryProvider>
  );
}
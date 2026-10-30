import type { Metadata } from "next";
import { auth } from "@clerk/nextjs/server";
import { notFound } from "next/navigation";
import { getPropertyPresentation } from "@/server/properties/presentation";
import WebsitePreview from "@/components/property-website/website-preview";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Property preview | UrbanNest",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function PreviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { userId } = await auth();

  if (!userId) notFound();

  const { id } = await params;

  const data = await getPropertyPresentation(id, {
    clerkId: userId,
  });

  if (!data) notFound();

  return (
    <WebsitePreview
      key={`${id}:${data.property.template}`}
      data={data.property}
    />
  );
}
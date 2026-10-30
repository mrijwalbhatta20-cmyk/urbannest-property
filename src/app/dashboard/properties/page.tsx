import PropertyListing from "@/components/dashboard/property-listing";
import type { ListingParams } from "@/components/dashboard/property-listing";
export const dynamic = "force-dynamic";
export default function PropertiesPage({
  searchParams,
}: {
  searchParams: Promise<ListingParams>;
}) {
  return <PropertyListing searchParams={searchParams} />;
}

import PropertyListing from "@/components/dashboard/property-listing";
import type { ListingParams } from "@/components/dashboard/property-listing";
export const dynamic = "force-dynamic";
export default function WebsiteDesignPage({
  searchParams,
}: {
  searchParams: Promise<ListingParams>;
}) {
  return <PropertyListing purpose="design" searchParams={searchParams} />;
}

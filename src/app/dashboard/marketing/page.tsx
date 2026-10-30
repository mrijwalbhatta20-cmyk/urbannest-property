import PropertyListing from "@/components/dashboard/property-listing";
import type { ListingParams } from "@/components/dashboard/property-listing";
export const dynamic = "force-dynamic";
export default function MarketingPage({
  searchParams,
}: {
  searchParams: Promise<ListingParams>;
}) {
  return <PropertyListing purpose="marketing" searchParams={searchParams} />;
}

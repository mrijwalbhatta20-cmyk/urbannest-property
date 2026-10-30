import { auth } from "@clerk/nextjs/server";
import { notFound } from "next/navigation";
import { getPropertyPresentation } from "@/server/properties/presentation";
import MarketingStudio from "@/components/marketing/marketing-studio";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function MarketingPage({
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

  return <MarketingStudio data={data} />;
}
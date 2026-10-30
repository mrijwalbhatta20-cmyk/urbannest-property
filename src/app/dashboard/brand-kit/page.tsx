import type { Metadata } from "next";
import { db } from "@/lib/db";
import { getOrCreateUser } from "@/lib/auth/get-or-create-user";
import BrandKitForm from "@/components/brand/brand-kit-form";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Brand kit | UrbanNest",
};

export default async function BrandKitPage() {
  const user = await getOrCreateUser();

  const brand = await db.brandProfile.findUnique({
    where: { userId: user.id },
  });

  return (
    <div className="space-y-6">
      <div><h1 className="text-2xl font-semibold tracking-tight">Brand kit</h1>
      <p className="mt-1 text-sm text-stone-500">Your identity, ready for every listing.</p></div>
      <BrandKitForm initial={{
        agentName: brand?.agentName ?? user.name ?? "",
        brokerage: brand?.brokerage ?? "", email: brand?.email ?? user.email ?? "",
        phone: brand?.phone ?? "", website: brand?.website ?? "",
        brandColor: brand?.brandColor ?? "#25483e",
        revision: brand?.updatedAt.toISOString() ?? "new",
        hasLogo: !!brand?.logoKey, hasHeadshot: !!brand?.headshotKey,
      }} />
    </div>
  );
}
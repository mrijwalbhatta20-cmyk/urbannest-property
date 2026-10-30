import type { ReactNode } from "react";
import Link from "next/link";
import AppIcon from "@/components/ui/app-icon";

export default async function EditPropertyLayout({ children, params }: {
  children: ReactNode;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const propertyId = encodeURIComponent(id);
  const linkStyle = "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-[#dedfd8] bg-white px-3 text-xs font-medium text-[#343c34] transition-colors hover:border-[#bfc7b8] hover:bg-[#f0f2ea] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#68745c]";

  return (
    <>
      <div className="mx-auto mb-5 flex max-w-5xl flex-wrap items-center justify-between gap-3 border-b border-[#dedfd8] pb-4">
        <p className="text-xs leading-5 text-stone-500">Save your changes before switching to design or marketing.</p>
        <nav aria-label="Property tools" className="flex flex-wrap items-center gap-2">
          <Link href={`/preview/properties/${propertyId}`} className={linkStyle}>
            <AppIcon name="design" size={14} />
            <span>Website design</span>
          </Link>
          <Link href={`/dashboard/properties/${propertyId}/marketing`} className={linkStyle}>
            <AppIcon name="marketing" size={14} />
            <span>Marketing &amp; publish</span>
          </Link>
        </nav>
      </div>
      {children}
    </>
  );
}

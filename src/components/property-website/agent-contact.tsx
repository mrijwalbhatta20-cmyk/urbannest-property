import Image from "next/image";
import type { AgentBrand } from "@/lib/property-templates";
import PropertyEnquiryForm from "@/components/enquiries/property-enquiry-form";

export default function AgentContact({
  brand,
  title,
}: {
  brand: AgentBrand;
  title: string;
}) {
  const phone = brand.phone.replace(/[^+\d]/g, "");

  const email = `mailto:${encodeURIComponent(
    brand.email,
  )}?subject=${encodeURIComponent(`Enquiry: ${title}`)}`;

  return (
    <section
      id="contact"
      className="mx-auto max-w-6xl scroll-mt-8 px-6 py-12 sm:py-16"
    >
      <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white">
        <div
          className="h-2"
          style={{ backgroundColor: brand.brandColor }}
        />

        <div className="grid gap-8 p-7 sm:p-10 md:grid-cols-[1fr_auto] md:items-center">
          <div className="flex items-center gap-5">
            {brand.headshot && (
              <Image
                unoptimized
                src={brand.headshot}
                alt={brand.agentName}
                width={96}
                height={96}
                className="h-20 w-20 shrink-0 rounded-full object-cover sm:h-24 sm:w-24"
              />
            )}

            <div className="min-w-0">
              <p className="text-xs uppercase tracking-widest text-stone-500">
                Your property contact
              </p>

              <h2 className="mt-2 break-words text-2xl font-semibold">
                {brand.agentName}
              </h2>

              {brand.brokerage && (
                <p className="mt-1 break-words text-sm text-stone-500">
                  {brand.brokerage}
                </p>
              )}

              <a
                href={email}
                className="mt-4 block break-all text-sm underline underline-offset-4"
              >
                {brand.email}
              </a>

              {phone && (
                <a
                  href={`tel:${phone}`}
                  className="mt-2 block text-sm"
                >
                  {brand.phone}
                </a>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-3 md:flex-col">
            <a
              href={email}
              className="rounded-lg bg-stone-900 px-6 py-3 text-center text-sm font-medium text-white"
            >
              Email agent
            </a>

            {phone && (
              <a
                href={`tel:${phone}`}
                className="rounded-lg border border-stone-300 px-6 py-3 text-center text-sm font-medium"
              >
                Call agent
              </a>
            )}

            {brand.website && (
              <a
                href={brand.website}
                target="_blank"
                rel="noopener noreferrer"
                className="px-2 py-2 text-center text-sm underline underline-offset-4"
              >
                Agent website ↗
              </a>
            )}
          </div>
        </div>

        <PropertyEnquiryForm />
      </div>
    </section>
  );
}
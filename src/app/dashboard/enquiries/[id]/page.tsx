import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getOrCreateUser } from "@/lib/auth/get-or-create-user";
import AppIcon from "@/components/ui/app-icon";
import EnquiryStatus from "@/components/enquiries/enquiry-status";
export const dynamic = "force-dynamic";
export default async function EnquiryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getOrCreateUser();
  const { id } = await params;
  const item = await db.enquiry.findFirst({
    where: { id, property: { userId: user.id } },
    include: { property: { select: { id: true, title: true } } },
  });
  if (!item) notFound();
  const date = (value: Date) =>
    new Intl.DateTimeFormat("en-GB", {
      dateStyle: "medium",
      timeZone: "UTC",
    }).format(value);
  return (
    <div className="mx-auto max-w-3xl">
      <Link
        href="/dashboard/enquiries"
        className="inline-flex min-h-11 items-center gap-2 text-sm text-[#25483e]"
      >
        <AppIcon name="back" size={14} />
        Back to enquiries
      </Link>
      <article className="mt-4 rounded-2xl border border-stone-200 bg-white p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-xl font-semibold">{item.name}</h1>
            <Link
              href={`/dashboard/properties/${item.property.id}/edit`}
              className="mt-2 block text-sm text-[#25483e] hover:underline"
            >
              {item.property.title}
            </Link>
            <p className="mt-2 text-xs text-stone-400">
              {item.kind === "VIEWING" ? "Viewing request" : "General enquiry"}{" "}
              · {date(item.createdAt)} UTC
            </p>
          </div>
          <EnquiryStatus
            key={`${item.id}:${item.status}`}
            id={item.id}
            initial={item.status}
          />
        </div>
        {item.preferredDate && (
          <p className="mt-6 rounded-xl bg-[#f6f3eb] p-4 text-sm">
            Requested viewing: {date(item.preferredDate)}. The agent must
            confirm this request.
          </p>
        )}
        <p className="mt-6 whitespace-pre-wrap break-words text-sm leading-7 text-stone-600">
          {item.message}
        </p>
        <div className="mt-6 flex flex-wrap gap-5 border-t border-stone-100 pt-5 text-sm">
          <a
            href={`mailto:${encodeURIComponent(item.email)}`}
            className="break-all text-[#25483e] underline underline-offset-4"
          >
            Email {item.email}
          </a>
          {item.phone && (
            <a
              href={`tel:${item.phone.replace(/[^+\d]/g, "")}`}
              className="text-[#25483e] underline underline-offset-4"
            >
              Call {item.phone}
            </a>
          )}
        </div>
      </article>
    </div>
  );
}

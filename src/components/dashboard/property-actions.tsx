"use client";

import Link from "next/link";
import AppIcon from "@/components/ui/app-icon";
import { useEffect, useRef } from "react";
import DeletePropertyButton from "@/components/property/delete-property-button";

export default function PropertyActions({
  id,
  title,
  published,
  compact = false,
}: {
  id: string;
  title: string;
  published: boolean;
  compact?: boolean;
}) {
  const details = useRef<HTMLDetailsElement>(null);
  const summary = useRef<HTMLElement>(null);
  useEffect(() => {
    function closeOutside(event: PointerEvent) {
      // Keep the disclosure open while its delete dialog is active.
      if (details.current?.querySelector("dialog[open]")) return;
      if (
        event.target instanceof Node &&
        !details.current?.contains(event.target)
      ) {
        if (details.current) details.current.open = false;
      }
    }
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, []);

  const propertyId = encodeURIComponent(id);
  const button =
    "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-3.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#526250]";
  const item =
    "flex min-h-11 items-center gap-2.5 rounded-md px-3 text-sm text-stone-700 hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-[#526250]";

  const editHref = `/dashboard/properties/${propertyId}/edit`;
  const designHref = `/preview/properties/${propertyId}`;
  const marketingHref = `/dashboard/properties/${propertyId}/marketing`;
  return (
    <div className="flex flex-wrap items-center gap-2">
      {!compact && (
        <>
          <Link
            href={`/dashboard/properties/${propertyId}/edit`}
            className={`${button} bg-[#252a26] text-white hover:bg-[#414a42]`}
          >
            <AppIcon name="edit" size={14} />
            <span>Edit property</span>
          </Link>
          <Link
            href={`/preview/properties/${propertyId}`}
            className={`${button} border border-[#dddfd8] bg-white text-[#343c34] hover:bg-[#f4f5f0]`}
          >
            <AppIcon name="design" size={14} />
            <span>Website design</span>
          </Link>
          <Link
            href={`/dashboard/properties/${propertyId}/marketing`}
            className={`${button} text-[#465747] hover:bg-[#edf0e8]`}
          >
            <AppIcon name="marketing" size={14} />
            <span>Marketing & publish</span>
          </Link>
        </>
      )}
      <details
        ref={details}
        className="relative ml-auto"
        onKeyDown={(event) => {
          if (
            event.key === "Escape" &&
            !details.current?.querySelector("dialog[open]")
          ) {
            if (details.current) details.current.open = false;
            summary.current?.focus();
          }
        }}
      >
        <summary
          ref={summary}
          aria-label={`More actions for ${title}`}
          className={`${button} cursor-pointer list-none border border-stone-100 bg-white text-stone-500 shadow-sm hover:bg-stone-50 [&::-webkit-details-marker]:hidden`}
        >
          <AppIcon name="more" size={18} />
        </summary>
        <div className="absolute right-0 top-full z-20 mt-1 w-52 rounded-lg border border-stone-200 bg-white p-1.5 shadow-lg">
          {compact && (
            <>
              <Link href={editHref} className={item}>
                <AppIcon name="edit" size={14} />
                Edit property
              </Link>
              <Link href={designHref} className={item}>
                <AppIcon name="design" size={14} />
                Website design
              </Link>
              <Link href={marketingHref} className={item}>
                <AppIcon name="marketing" size={14} />
                Marketing &amp; publish
              </Link>
            </>
          )}
          {published && (
            <Link
              href={`/p/${propertyId}`}
              target="_blank"
              rel="noopener noreferrer"
              className={item}
            >
              <AppIcon name="external" size={14} />
              <span>
                Open website
                <span className="sr-only"> (opens in a new tab)</span>
              </span>
            </Link>
          )}
          <Link
            href={`/dashboard/analytics?property=${propertyId}`}
            className={item}
          >
            <AppIcon name="analytics" size={14} />
            <span>View analytics</span>
          </Link>
          <div className="mt-1 border-t border-stone-100 pt-1">
            <DeletePropertyButton propertyId={id} title={title} />
          </div>
        </div>
      </details>
    </div>
  );
}

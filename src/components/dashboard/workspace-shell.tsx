"use client";
import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { UserButton, useClerk } from "@clerk/nextjs";
import BrandLogo from "@/components/brand-logo";
import AppIcon from "@/components/ui/app-icon";
import WorkspaceNav from "./workspace-nav";
import GlobalSearch from "./global-search";

type HeaderData = {
  count: number;
  notifications: {
    id: string;
    name: string;
    createdAt: string;
    property: { title: string };
  }[];
};
export function WorkspaceRefresh() {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={() => router.refresh()}
      className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-stone-200 bg-white px-3 text-xs text-stone-500 hover:bg-stone-50"
    >
      <AppIcon name="retry" size={13} />
      Refresh
    </button>
  );
}
export default function WorkspaceShell({
  children,
  header,
}: {
  children: ReactNode;
  header: HeaderData;
}) {
  const [collapsed, setCollapsed] = useState(false),
    [mobilePath, setMobilePath] = useState<string | null>(null);
  const pathname = usePathname();
  const mobileOpen = mobilePath === pathname;
  const { openUserProfile } = useClerk();
  const bell = useRef<HTMLDetailsElement>(null),
    bellButton = useRef<HTMLElement>(null);
  const mobileButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    try {
      setCollapsed(localStorage.getItem("urbannest-sidebar-collapsed") === "1");
    } catch {}
    const outside = (event: PointerEvent) => {
      if (
        event.target instanceof Node &&
        !bell.current?.contains(event.target) &&
        bell.current
      )
        bell.current.open = false;
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, []);
  function toggle() {
    setCollapsed((value) => {
      try {
        localStorage.setItem("urbannest-sidebar-collapsed", value ? "0" : "1");
      } catch {}
      return !value;
    });
  }
  const back = (
    <Link
      href="/"
      className="mt-4 flex min-h-11 items-center gap-2 rounded-lg px-3 text-xs text-stone-500 hover:bg-white"
      title={collapsed ? "Back to website" : undefined}
    >
      <AppIcon name="back" size={14} />
      <span className={collapsed ? "sr-only" : ""}>Back to website</span>
    </Link>
  );
  return (
    <div className="min-h-dvh bg-[#f7f8f7] text-[#252a26] lg:flex">
      <a
        href="#workspace-content"
        className="sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:not-sr-only focus:rounded-xl focus:bg-white focus:p-3"
      >
        Skip to content
      </a>
      <aside
        className={`hidden border-r border-stone-200/70 bg-[#f9faf9] px-3 py-6 lg:sticky lg:top-0 lg:flex lg:h-dvh lg:shrink-0 lg:flex-col lg:overflow-y-auto ${collapsed ? "lg:w-20" : "lg:w-[260px]"}`}
      >
        <div
          className={`mb-8 flex items-center gap-2 ${collapsed ? "flex-col" : "justify-between px-2"}`}
        >
          {collapsed ? (
            <Link href="/dashboard" aria-label="UrbanNest dashboard">
              <Image src="/logo.png" alt="" width={32} height={32} />
            </Link>
          ) : (
            <BrandLogo size="sm" priority />
          )}
          <button
            type="button"
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-expanded={!collapsed}
            onClick={toggle}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-stone-400 hover:bg-stone-100"
          >
            <AppIcon name={collapsed ? "expand" : "collapse"} size={12} />
          </button>
        </div>
        <WorkspaceNav collapsed={collapsed} />
        <div className="mt-auto pt-6">
          {!collapsed && (
            <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
              <span className="inline-flex rounded-lg border border-stone-100 p-2 text-[#b99040]">
                <AppIcon name="properties" />
              </span>
              <p className="mt-3 text-sm font-medium">New property on hand?</p>
              <p className="mt-1 text-xs leading-5 text-stone-400">
                Add the details and start your next listing.
              </p>
              <Link
                href="/dashboard/properties/new"
                className="mt-4 flex min-h-10 items-center justify-center gap-2 rounded-lg bg-[#25483e] px-3 text-xs font-medium text-white hover:bg-[#19362e]"
              >
                <AppIcon name="plus" size={12} />
                Add property
              </Link>
            </div>
          )}
          {back}
        </div>
      </aside>
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 border-b border-stone-200/60 bg-white/95 px-4 backdrop-blur-sm sm:px-6 lg:px-7">
          <div className="flex min-h-20 items-center justify-between gap-3">
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <button
                ref={mobileButton}
                type="button"
                aria-label={
                  mobileOpen ? "Close workspace menu" : "Open workspace menu"
                }
                aria-expanded={mobileOpen}
                aria-controls="mobile-workspace-nav"
                onClick={() => setMobilePath(mobileOpen ? null : pathname)}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl hover:bg-stone-100 lg:hidden"
              >
                <AppIcon name={mobileOpen ? "close" : "menu"} />
              </button>
              <GlobalSearch />
            </div>
            <div className="flex shrink-0 items-center gap-1 sm:gap-3">
              <details
                ref={bell}
                className="relative"
                onKeyDown={(e) => {
                  if (e.key === "Escape") {
                    if (bell.current) bell.current.open = false;
                    bellButton.current?.focus();
                  }
                }}
              >
                <summary
                  ref={bellButton}
                  aria-label={`New enquiries: ${header.count}`}
                  className="relative flex h-11 w-11 cursor-pointer list-none items-center justify-center rounded-full border border-stone-100 text-stone-500 hover:bg-stone-50 [&::-webkit-details-marker]:hidden"
                >
                  <AppIcon name="bell" />
                  {header.count > 0 && (
                    <span className="absolute right-1 top-1 flex min-h-4 min-w-4 items-center justify-center rounded-full bg-[#b99040] px-1 text-[9px] text-white">
                      {header.count > 99 ? "99+" : header.count}
                    </span>
                  )}
                </summary>
                <div className="absolute right-[-88px] top-full mt-2 w-[min(320px,calc(100vw-2rem))] rounded-2xl border border-stone-200 bg-white p-4 shadow-xl sm:right-0">
                  <h2 className="text-sm font-semibold">New enquiries</h2>
                  {!header.notifications.length && (
                    <p className="py-5 text-sm text-stone-400">
                      You’re all caught up.
                    </p>
                  )}
                  {header.notifications.map((item) => (
                    <Link
                      key={item.id}
                      href={`/dashboard/enquiries/${encodeURIComponent(item.id)}`}
                      onClick={() => {
                        if (bell.current) bell.current.open = false;
                      }}
                      className="mt-2 block rounded-lg p-2 hover:bg-stone-50"
                    >
                      <p className="text-sm font-medium">{item.name}</p>
                      <p className="truncate text-xs text-stone-500">
                        {item.property.title}
                      </p>
                    </Link>
                  ))}
                  <Link
                    href="/dashboard/enquiries?status=NEW"
                    className="mt-3 block border-t border-stone-100 pt-3 text-xs font-medium text-[#25483e]"
                  >
                    View all new enquiries
                  </Link>
                </div>
              </details>
              <button
                type="button"
                aria-label="Account settings"
                onClick={() => openUserProfile()}
                className="flex h-11 w-11 items-center justify-center rounded-full border border-stone-100 text-stone-500 hover:bg-stone-50"
              >
                <AppIcon name="settings" />
              </button>
              <div className="hidden max-w-52 truncate sm:block">
                <UserButton showName />
              </div>
              <div className="sm:hidden">
                <UserButton />
              </div>
            </div>
          </div>
          <div
            id="mobile-workspace-nav"
            hidden={!mobileOpen}
            className="max-h-[65dvh] overflow-y-auto border-t border-stone-100 py-4 lg:hidden"
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                setMobilePath(null);
                mobileButton.current?.focus();
              }
            }}
          >
            <div className="mb-5 px-3">
              <BrandLogo size="sm" />
            </div>
            <WorkspaceNav onNavigate={() => setMobilePath(null)} />
            <Link
              href="/dashboard/properties/new"
              onClick={() => setMobilePath(null)}
              className="mt-4 flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#25483e] text-sm text-white"
            >
              <AppIcon name="plus" size={14} />
              Add property
            </Link>
            <Link
              href="/"
              className="mt-2 flex min-h-11 items-center gap-2 px-3 text-xs text-stone-500"
            >
              <AppIcon name="back" size={13} />
              Back to website
            </Link>
          </div>
        </header>
        <main
          id="workspace-content"
          tabIndex={-1}
          className="mx-auto w-full min-w-0 max-w-[1680px] px-4 py-6 outline-none sm:px-6 lg:px-7 lg:py-7"
        >
          {children}
        </main>
      </div>
    </div>
  );
}

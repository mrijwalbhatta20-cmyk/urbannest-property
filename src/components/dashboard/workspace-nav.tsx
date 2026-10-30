"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import AppIcon from "@/components/ui/app-icon";
import type { AppIconName } from "@/components/ui/app-icon";

type Item = {
  label: string;
  icon: AppIconName;
  href?: string;
  download?: boolean;
};
const groups: { label: string; items: Item[] }[] = [
  {
    label: "Main menu",
    items: [{ label: "Dashboard", icon: "dashboard", href: "/dashboard" }],
  },
  {
    label: "Sales data",
    items: [
      {
        label: "Properties",
        icon: "properties",
        href: "/dashboard/properties",
      },
      { label: "Analytics", icon: "analytics", href: "/dashboard/analytics" },
      { label: "Enquiries", icon: "enquiries", href: "/dashboard/enquiries" },
      { label: "Map", icon: "map" },
      { label: "Team", icon: "team" },
      {
        label: "Reports",
        icon: "reports",
        href: "/api/dashboard/report",
        download: true,
      },
    ],
  },
  {
    label: "Workspace",
    items: [
      { label: "Brand kit", icon: "brand", href: "/dashboard/brand-kit" },
      {
        label: "Website design",
        icon: "design",
        href: "/dashboard/website-design",
      },
      {
        label: "Marketing & publish",
        icon: "marketing",
        href: "/dashboard/marketing",
      },
    ],
  },
];
export default function WorkspaceNav({
  collapsed = false,
  onNavigate,
}: {
  collapsed?: boolean;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  return (
    <nav aria-label="Workspace" className="space-y-5">
      {groups.map((group) => (
        <div key={group.label}>
          <p
            className={
              collapsed
                ? "sr-only"
                : "mb-2 px-3 text-[10px] font-medium uppercase tracking-wider text-stone-400"
            }
          >
            {group.label}
          </p>
          <div className="space-y-1">
            {group.items.map((item) => {
              const active =
                item.href === "/dashboard"
                  ? pathname === item.href
                  : !!item.href &&
                    (pathname === item.href ||
                      pathname.startsWith(item.href + "/"));
              const style = `flex min-h-11 w-full items-center gap-3 rounded-xl border px-3 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#25483e] ${collapsed ? "justify-center" : ""} ${active ? "border-stone-200 bg-white font-medium text-[#25483e] shadow-sm" : "border-transparent text-stone-500 hover:bg-white hover:text-[#252a26]"}`;
              const content = (
                <>
                  <AppIcon name={item.icon} size={16} />
                  <span className={collapsed ? "sr-only" : "min-w-0"}>
                    {item.label}
                  </span>
                </>
              );
              if (!item.href)
                return (
                  <button
                    key={item.label}
                    disabled
                    title={`${item.label} — not yet available`}
                    className={`${style} cursor-not-allowed opacity-45`}
                  >
                    {content}
                    {!collapsed && (
                      <span className="ml-auto text-[9px]">Soon</span>
                    )}
                  </button>
                );
              if (item.download)
                return (
                  <a
                    key={item.label}
                    href={item.href}
                    download
                    title="Download listing report (CSV)"
                    onClick={onNavigate}
                    className={style}
                  >
                    {content}
                  </a>
                );
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  title={collapsed ? item.label : undefined}
                  onClick={onNavigate}
                  className={style}
                >
                  {content}
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );
}

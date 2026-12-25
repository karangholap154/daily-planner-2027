"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { PRIMARY_NAV_ITEMS, SETTINGS_NAV_ITEM } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { NavIcon } from "./nav-icon";

function isActiveRoute(pathname: string, href: string): boolean {
  if (href === "/dashboard") return pathname === "/dashboard";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside
      aria-label="Primary navigation"
      className="sticky top-0 hidden h-dvh w-[208px] shrink-0 flex-col justify-between bg-card px-3 py-5 min-[900px]:flex"
    >
      <div className="flex flex-col gap-5 overflow-y-auto">
        <Link
          href="/dashboard"
          className="flex items-center gap-2.5 rounded-[12px] px-2.5 py-1.5 text-foreground"
        >
          <span
            className="inline-block h-2.5 w-2.5 rounded-full bg-now"
            aria-hidden="true"
          />
          <span className="font-display text-[20px] font-bold tracking-[-0.02em]">
            Daymark
          </span>
        </Link>

        <nav className="flex flex-col gap-1">
          {PRIMARY_NAV_ITEMS.map((item) => {
            const active = isActiveRoute(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-[42px] items-center gap-3 rounded-[12px] px-3 text-[14px] transition-colors",
                  active
                    ? "bg-background font-semibold text-foreground"
                    : "font-medium text-muted-foreground hover:bg-background hover:text-foreground",
                )}
              >
                <NavIcon name={item.icon} />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="pt-3 border-t border-border">
        <Link
          href={SETTINGS_NAV_ITEM.href}
          aria-current={
            isActiveRoute(pathname, SETTINGS_NAV_ITEM.href) ? "page" : undefined
          }
          className={cn(
            "flex h-[42px] items-center gap-3 rounded-[12px] px-3 text-[14px] transition-colors",
            isActiveRoute(pathname, SETTINGS_NAV_ITEM.href)
              ? "bg-background font-semibold text-foreground"
              : "font-medium text-muted-foreground hover:bg-background hover:text-foreground",
          )}
        >
          <NavIcon name={SETTINGS_NAV_ITEM.icon} />
          <span className="truncate">{SETTINGS_NAV_ITEM.label}</span>
        </Link>
      </div>
    </aside>
  );
}

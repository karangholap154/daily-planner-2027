"use client";

import { useCallback, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { PRIMARY_NAV_ITEMS, SETTINGS_NAV_ITEM, type NavItem } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { NavIcon } from "./nav-icon";

const STORAGE_KEY = "daymark.sidebar.collapsed";
const STORAGE_EVENT = "daymark-sidebar-change";

function isActiveRoute(pathname: string, href: string): boolean {
  if (href === "/dashboard") return pathname === "/dashboard";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function subscribeSidebar(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handleStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) callback();
  };
  window.addEventListener("storage", handleStorage);
  window.addEventListener(STORAGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(STORAGE_EVENT, callback);
  };
}

function getSidebarSnapshot(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

export function setSidebarCollapsed(next: boolean) {
  try {
    window.localStorage.setItem(STORAGE_KEY, next ? "1" : "0");
  } catch {
    // Ignore storage quota or private browsing errors
  }
  window.dispatchEvent(new Event(STORAGE_EVENT));
}

export function useSidebarCollapsed(): [boolean, () => void] {
  const collapsed = useSyncExternalStore(
    subscribeSidebar,
    getSidebarSnapshot,
    () => false,
  );
  const toggle = useCallback(() => {
    setSidebarCollapsed(!getSidebarSnapshot());
  }, []);
  return [collapsed, toggle];
}

interface TooltipState {
  label: string;
  top: number;
  left: number;
}

export function Sidebar({
  collapsed,
  onToggleCollapse,
}: {
  collapsed: boolean;
  onToggleCollapse: () => void;
}) {
  const pathname = usePathname();
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);

  function showTooltip(label: string, element: HTMLElement) {
    if (!collapsed || !label) return;
    const rect = element.getBoundingClientRect();
    setTooltip({
      label,
      top: rect.top + rect.height / 2,
      left: rect.right + 10,
    });
  }

  function hideTooltip() {
    setTooltip(null);
  }

  function renderNavLink(item: NavItem) {
    const active = isActiveRoute(pathname, item.href);
    return (
      <Link
        key={item.href}
        href={item.href}
        aria-current={active ? "page" : undefined}
        aria-label={collapsed ? item.label : undefined}
        onMouseEnter={(e) => showTooltip(item.label, e.currentTarget)}
        onMouseLeave={hideTooltip}
        onFocus={(e) => showTooltip(item.label, e.currentTarget)}
        onBlur={hideTooltip}
        className={cn(
          "relative flex h-[42px] items-center rounded-[12px] text-[14px] transition-colors",
          collapsed
            ? "mx-auto w-[42px] justify-center px-0"
            : "gap-3 px-3",
          active
            ? "bg-background font-semibold text-foreground"
            : "font-medium text-muted-foreground hover:bg-background hover:text-foreground",
        )}
      >
        <NavIcon name={item.icon} />
        {!collapsed && <span className="truncate">{item.label}</span>}
      </Link>
    );
  }

  return (
    <>
      <aside
        aria-label="Primary navigation"
        data-collapsed={collapsed ? "true" : "false"}
        className={cn(
          "sticky top-0 hidden h-dvh shrink-0 flex-col justify-between border-r border-border bg-card py-4 transition-[width] duration-180 ease-out min-[900px]:flex",
          collapsed ? "w-[68px] px-2" : "w-[216px] px-3",
        )}
      >
        <div className="flex min-h-0 flex-1 flex-col gap-4">
          {/* Header: wordmark + collapse toggle */}
          <div
            className={cn(
              "flex items-center",
              collapsed ? "flex-col gap-2" : "justify-between gap-2 px-1",
            )}
          >
            <Link
              href="/dashboard"
              aria-label={collapsed ? "Daymark dashboard" : undefined}
              onMouseEnter={(e) => showTooltip("Daymark", e.currentTarget)}
              onMouseLeave={hideTooltip}
              onFocus={(e) => showTooltip("Daymark", e.currentTarget)}
              onBlur={hideTooltip}
              className={cn(
                "flex items-center rounded-[12px] text-foreground transition-colors hover:opacity-85",
                collapsed ? "h-10 w-10 justify-center" : "gap-2.5 px-1.5 py-1.5",
              )}
            >
              <span
                className="inline-block h-2.5 w-2.5 shrink-0 rounded-full bg-now"
                aria-hidden="true"
              />
              {!collapsed && (
                <span className="font-display text-[20px] font-bold tracking-[-0.02em]">
                  Daymark
                </span>
              )}
            </Link>

            <button
              type="button"
              onClick={() => {
                hideTooltip();
                onToggleCollapse();
              }}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              aria-expanded={!collapsed}
              aria-keyshortcuts="Control+b Meta+b"
              title={
                collapsed
                  ? "Expand sidebar (Ctrl/⌘ + B)"
                  : "Collapse sidebar (Ctrl/⌘ + B)"
              }
              onMouseEnter={(e) =>
                showTooltip(
                  collapsed ? "Expand sidebar · Ctrl/⌘ B" : "",
                  e.currentTarget,
                )
              }
              onMouseLeave={hideTooltip}
              onFocus={(e) =>
                showTooltip(
                  collapsed ? "Expand sidebar · Ctrl/⌘ B" : "",
                  e.currentTarget,
                )
              }
              onBlur={hideTooltip}
              className={cn(
                "inline-flex shrink-0 items-center justify-center rounded-[12px] text-muted-foreground transition-colors hover:bg-background hover:text-foreground cursor-pointer",
                collapsed ? "h-[42px] w-[42px]" : "h-10 w-10",
              )}
            >
              {collapsed ? (
                <PanelLeftOpen
                  className="h-[18px] w-[18px]"
                  strokeWidth={1.8}
                  aria-hidden="true"
                />
              ) : (
                <PanelLeftClose
                  className="h-[18px] w-[18px]"
                  strokeWidth={1.8}
                  aria-hidden="true"
                />
              )}
            </button>
          </div>

          {/* Primary navigation (scrolls vertically if viewport is short) */}
          <nav
            className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto"
            onScroll={hideTooltip}
          >
            {PRIMARY_NAV_ITEMS.slice(0, 5).map(renderNavLink)}
            <div className="my-1.5 border-t border-border/70" aria-hidden="true" />
            {PRIMARY_NAV_ITEMS.slice(5, 9).map(renderNavLink)}
            <div className="my-1.5 border-t border-border/70" aria-hidden="true" />
            {PRIMARY_NAV_ITEMS.slice(9).map(renderNavLink)}
          </nav>
        </div>

        {/* Footer: Settings */}
        <div className="mt-3 border-t border-border pt-3">
          {renderNavLink(SETTINGS_NAV_ITEM)}
        </div>
      </aside>

      {/* Fixed floating tooltip pill when collapsed — never clipped by overflow-y-auto */}
      {collapsed && tooltip && (
        <div
          role="tooltip"
          style={{
            top: tooltip.top,
            left: tooltip.left,
            transform: "translateY(-50%)",
          }}
          className="pointer-events-none fixed z-50 hidden rounded-[8px] border border-border bg-popover px-2.5 py-1.5 text-[12.5px] font-semibold whitespace-nowrap text-popover-foreground shadow-[var(--floating-shadow)] min-[900px]:block"
        >
          {tooltip.label}
        </div>
      )}
    </>
  );
}

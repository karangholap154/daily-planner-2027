"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Plus, X } from "lucide-react";
import { MOBILE_MORE_ITEMS } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { NavIcon } from "./nav-icon";

function isActiveRoute(pathname: string, href: string): boolean {
  if (href === "/dashboard") return pathname === "/dashboard";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function TabBar({ onOpenQuickAdd }: { onOpenQuickAdd: () => void }) {
  const pathname = usePathname();
  const [moreOpen, setMoreOpen] = useState(false);
  const moreDialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = moreDialogRef.current;
    if (!dialog) return;

    if (moreOpen && !dialog.open) {
      dialog.showModal();
    } else if (!moreOpen && dialog.open) {
      dialog.close();
    }
  }, [moreOpen]);

  const moreActive = MOBILE_MORE_ITEMS.some((item) =>
    isActiveRoute(pathname, item.href),
  );

  return (
    <>
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-border bg-card px-1 pb-[env(safe-area-inset-bottom)] min-[900px]:hidden"
      >
        <Link
          href="/dashboard"
          aria-current={isActiveRoute(pathname, "/dashboard") ? "page" : undefined}
          className={cn(
            "flex min-h-[56px] flex-col items-center justify-center gap-1 text-[11px] font-semibold",
            isActiveRoute(pathname, "/dashboard")
              ? "text-foreground"
              : "text-muted-foreground",
          )}
        >
          <NavIcon name="layout-dashboard" />
          <span>Today</span>
        </Link>

        <Link
          href="/calendar"
          aria-current={
            isActiveRoute(pathname, "/calendar") ? "page" : undefined
          }
          className={cn(
            "flex min-h-[56px] flex-col items-center justify-center gap-1 text-[11px] font-semibold",
            isActiveRoute(pathname, "/calendar")
              ? "text-foreground"
              : "text-muted-foreground",
          )}
        >
          <NavIcon name="calendar-days" />
          <span>Calendar</span>
        </Link>

        <button
          type="button"
          onClick={onOpenQuickAdd}
          aria-label="Quick add"
          className="flex min-h-[56px] flex-col items-center justify-center gap-1 text-[11px] font-semibold text-primary cursor-pointer"
        >
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <Plus className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
          </span>
          <span>Add</span>
        </button>

        <Link
          href="/tasks"
          aria-current={isActiveRoute(pathname, "/tasks") ? "page" : undefined}
          className={cn(
            "flex min-h-[56px] flex-col items-center justify-center gap-1 text-[11px] font-semibold",
            isActiveRoute(pathname, "/tasks")
              ? "text-foreground"
              : "text-muted-foreground",
          )}
        >
          <NavIcon name="check-square" />
          <span>Tasks</span>
        </Link>

        <button
          type="button"
          onClick={() => setMoreOpen(true)}
          aria-expanded={moreOpen}
          className={cn(
            "flex min-h-[56px] flex-col items-center justify-center gap-1 text-[11px] font-semibold cursor-pointer",
            moreActive ? "text-foreground" : "text-muted-foreground",
          )}
        >
          <Menu className="h-[18px] w-[18px]" strokeWidth={1.8} aria-hidden="true" />
          <span>More</span>
        </button>
      </nav>

      <dialog
        ref={moreDialogRef}
        aria-labelledby="mobile-more-title"
        onClose={() => {
          if (moreDialogRef.current) {
            moreDialogRef.current.returnValue = "";
          }
          setMoreOpen(false);
        }}
        onPointerDown={(event) => {
          const dialog = moreDialogRef.current;
          if (!dialog) return;
          const rect = dialog.getBoundingClientRect();
          const outside =
            event.clientX < rect.left ||
            event.clientX > rect.right ||
            event.clientY < rect.top ||
            event.clientY > rect.bottom;
          if (outside) {
            dialog.close();
          }
        }}
        className="m-0 mt-auto w-full max-w-full rounded-t-[20px] bg-card p-[22px] text-foreground shadow-[var(--floating-shadow)]"
      >
        <div className="mb-3 flex items-center justify-between gap-3">
          <h1
            id="mobile-more-title"
            className="font-display text-[18px] font-bold tracking-[-0.01em]"
          >
            More destinations
          </h1>
          <button
            type="button"
            onClick={() => moreDialogRef.current?.close()}
            aria-label="Close menu"
            className="inline-flex h-11 w-11 items-center justify-center rounded-[12px] text-muted-foreground hover:bg-background hover:text-foreground cursor-pointer"
          >
            <X className="h-[18px] w-[18px]" strokeWidth={1.8} aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {MOBILE_MORE_ITEMS.map((item) => {
            const active = isActiveRoute(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => moreDialogRef.current?.close()}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-[48px] items-center gap-2.5 rounded-[12px] px-3 text-[14px] transition-colors",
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
        </div>
      </dialog>
    </>
  );
}

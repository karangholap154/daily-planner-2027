"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { X } from "lucide-react";
import { NavIcon } from "./nav-icon";
import type { NavItem } from "@/lib/constants";

const QUICK_ADD_DESTINATIONS: Array<{
  label: string;
  description: string;
  href: string;
  icon: NavItem["icon"];
  phase: string;
}> = [
  {
    label: "Add task",
    description: "Capture a task or deadline",
    href: "/tasks",
    icon: "check-square",
    phase: "Open",
  },
  {
    label: "Add event or time block",
    description: "Place a block on today’s schedule",
    href: "/calendar",
    icon: "calendar-days",
    phase: "Open",
  },
  {
    label: "Log habit",
    description: "Mark a habit completed or skipped",
    href: "/habits",
    icon: "repeat",
    phase: "Open",
  },
  {
    label: "Add expense or income",
    description: "Record a personal finance entry",
    href: "/finance",
    icon: "wallet",
    phase: "Open",
  },
  {
    label: "Log weight or steps",
    description: "Update health measurements",
    href: "/health",
    icon: "activity",
    phase: "Open",
  },
  {
    label: "Add journal entry",
    description: "Private reflection and mood",
    href: "/journal",
    icon: "notebook-pen",
    phase: "Open",
  },
];

export function QuickAddDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="quick-add-title"
      onClose={() => {
        if (dialogRef.current) {
          dialogRef.current.returnValue = "";
        }
        onClose();
      }}
      onPointerDown={(event) => {
        const dialog = dialogRef.current;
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
      className="m-0 mt-auto w-full max-w-full rounded-t-[20px] bg-card p-[22px] text-foreground shadow-[var(--floating-shadow)] min-[900px]:m-auto min-[900px]:max-w-[460px] min-[900px]:rounded-[20px]"
    >
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <h1
            id="quick-add-title"
            className="font-display text-[18px] leading-[1.3] font-bold tracking-[-0.01em]"
          >
            Quick add
          </h1>
          <p className="mt-0.5 text-[12.5px] text-muted-foreground">
            Choose a destination to add or log a record.
          </p>
        </div>
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          aria-label="Close quick add"
          className="inline-flex h-11 w-11 items-center justify-center rounded-[12px] text-muted-foreground hover:bg-background hover:text-foreground cursor-pointer"
        >
          <X className="h-[18px] w-[18px]" strokeWidth={1.8} aria-hidden="true" />
        </button>
      </div>

      <div className="flex flex-col">
        {QUICK_ADD_DESTINATIONS.map((item, idx) => (
          <Link
            key={item.href}
            href={item.href}
            autoFocus={idx === 0}
            onClick={() => dialogRef.current?.close()}
            className={`flex min-h-[52px] items-center justify-between gap-3 rounded-[10px] px-2 py-2.5 transition-colors hover:bg-background ${
              idx > 0 ? "border-t border-border" : ""
            }`}
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-background text-primary">
                <NavIcon name={item.icon} />
              </span>
              <div className="min-w-0">
                <div className="text-[14px] font-medium text-foreground">
                  {item.label}
                </div>
                <div className="text-[12.5px] text-muted-foreground">
                  {item.description}
                </div>
              </div>
            </div>
            <span className="shrink-0 rounded-[6px] bg-background px-[9px] py-[3px] text-[12px] font-semibold text-muted-foreground">
              {item.phase}
            </span>
          </Link>
        ))}
      </div>

      <div className="mt-3 hidden flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-[12px] text-muted-foreground min-[900px]:flex">
        <span className="inline-flex items-center gap-1.5">
          <kbd className="rounded-[4px] bg-background px-1.5 py-0.5 font-sans text-[11px] font-semibold text-foreground">
            Ctrl/⌘ K
          </kbd>
          <span>Search</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <kbd className="rounded-[4px] bg-background px-1.5 py-0.5 font-sans text-[11px] font-semibold text-foreground">
            N
          </kbd>
          <span>Quick add</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <kbd className="rounded-[4px] bg-background px-1.5 py-0.5 font-sans text-[11px] font-semibold text-foreground">
            Esc
          </kbd>
          <span>Close</span>
        </span>
      </div>
    </dialog>
  );
}

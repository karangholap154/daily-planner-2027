"use client";

import { useEffect, useRef, useState } from "react";
import { Bell, Plus, Search, X } from "lucide-react";
import { Button } from "@/components/daymark";
import { ThemeToggle } from "./theme-toggle";
import { QuickAddDialog } from "./quick-add";

export function HeaderUtilities({
  showQuickAdd = true,
}: {
  showQuickAdd?: boolean;
}) {
  const [notice, setNotice] = useState<"search" | "notifications" | null>(null);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const noticeRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = noticeRef.current;
    if (!dialog) return;

    if (notice && !dialog.open) {
      dialog.showModal();
    } else if (!notice && dialog.open) {
      dialog.close();
    }
  }, [notice]);

  return (
    <>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setNotice("search")}
          aria-label="Global search"
          title="Global search (coming in Phase 11)"
          className="inline-flex h-11 w-11 items-center justify-center rounded-[12px] border border-white/25 text-hero-foreground transition-colors hover:bg-white/10 cursor-pointer"
        >
          <Search className="h-[18px] w-[18px]" strokeWidth={1.8} aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => setNotice("notifications")}
          aria-label="Notifications"
          title="Notifications (coming in Phase 11)"
          className="inline-flex h-11 w-11 items-center justify-center rounded-[12px] border border-white/25 text-hero-foreground transition-colors hover:bg-white/10 cursor-pointer"
        >
          <Bell className="h-[18px] w-[18px]" strokeWidth={1.8} aria-hidden="true" />
        </button>

        <ThemeToggle onHero />

        {showQuickAdd && (
          <Button
            variant="primary-hero"
            onClick={() => setQuickAddOpen(true)}
            className="hidden min-[900px]:inline-flex"
          >
            <Plus className="h-[18px] w-[18px]" strokeWidth={2} aria-hidden="true" />
            <span>Quick add</span>
          </Button>
        )}
      </div>

      <QuickAddDialog open={quickAddOpen} onClose={() => setQuickAddOpen(false)} />

      <dialog
        ref={noticeRef}
        aria-labelledby="utility-dialog-title"
        onClose={() => {
          if (noticeRef.current) noticeRef.current.returnValue = "";
          setNotice(null);
        }}
        onPointerDown={(event) => {
          const dialog = noticeRef.current;
          if (!dialog) return;
          const rect = dialog.getBoundingClientRect();
          const outside =
            event.clientX < rect.left ||
            event.clientX > rect.right ||
            event.clientY < rect.top ||
            event.clientY > rect.bottom;
          if (outside) dialog.close();
        }}
        className="m-auto w-[calc(100%-28px)] max-w-[420px] rounded-[20px] bg-card p-[22px] text-foreground shadow-[var(--floating-shadow)]"
      >
        <div className="mb-2 flex items-center justify-between gap-3">
          <h1
            id="utility-dialog-title"
            className="font-display text-[18px] font-bold tracking-[-0.01em]"
          >
            {notice === "search" ? "Global search" : "Notifications"}
          </h1>
          <button
            type="button"
            onClick={() => noticeRef.current?.close()}
            aria-label="Close"
            className="inline-flex h-11 w-11 items-center justify-center rounded-[12px] text-muted-foreground hover:bg-background hover:text-foreground cursor-pointer"
          >
            <X className="h-[18px] w-[18px]" strokeWidth={1.8} aria-hidden="true" />
          </button>
        </div>
        <p className="text-[14px] leading-[1.45] text-muted-foreground">
          {notice === "search"
            ? "Global search across tasks, goals, habits, calendar, finance, career, learning, and health lands in Phase 11. Journal body text will stay excluded by default."
            : "In-app notifications for deadlines, overdue tasks, events, habits, and interviews land in Phase 11."}
        </p>
      </dialog>
    </>
  );
}

"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { Bell, CheckCheck, Plus, Search, X } from "lucide-react";
import { Button, Input, Tag } from "@/components/daymark";
import {
  markAllNotificationsReadAction,
  markNotificationReadAction,
  syncAndLoadNotificationsAction,
} from "@/lib/actions/notifications";
import type { NotificationRow } from "@/lib/supabase/database.types";
import { ThemeToggle } from "./theme-toggle";
import { QuickAddDialog } from "./quick-add";

interface SearchHit {
  id: string;
  title: string;
  subtitle: string;
  href: string;
}

interface SearchGroup {
  module: string;
  items: SearchHit[];
}

export function HeaderUtilities({
  showQuickAdd = true,
}: {
  showQuickAdd?: boolean;
}) {
  const [panel, setPanel] = useState<"search" | "notifications" | null>(null);
  const [quickAddOpen, setQuickAddOpen] = useState(false);

  // Search state
  const [query, setQuery] = useState("");
  const [groups, setGroups] = useState<SearchGroup[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  // Notification state
  const [notifications, setNotifications] = useState<NotificationRow[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifError, setNotifError] = useState<string | null>(null);
  const [loadingNotif, setLoadingNotif] = useState(false);

  const dialogRef = useRef<HTMLDialogElement>(null);
  const [, startTransition] = useTransition();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (panel && !dialog.open) dialog.showModal();
    else if (!panel && dialog.open) dialog.close();
  }, [panel]);

  useEffect(() => {
    if (panel !== "search") return;
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setSearching(true);
      setSearchError(null);
      try {
        const res = await fetch(
          `/api/search?q=${encodeURIComponent(trimmed)}`,
          { signal: controller.signal },
        );
        if (!res.ok) {
          setSearchError("Search failed. Try again.");
          return;
        }
        const json = (await res.json()) as { groups?: SearchGroup[] };
        setGroups(json.groups ?? []);
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          setSearchError("Could not reach search right now.");
        }
      } finally {
        setSearching(false);
      }
    }, 220);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [panel, query]);

  async function openNotifications() {
    setPanel("notifications");
    setLoadingNotif(true);
    setNotifError(null);
    try {
      const result = await syncAndLoadNotificationsAction();
      setNotifications(result.notifications);
      setUnreadCount(result.unreadCount);
      setNotifError(result.error);
    } finally {
      setLoadingNotif(false);
    }
  }

  return (
    <>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setPanel("search")}
          aria-label="Global search"
          title="Global search"
          className="inline-flex h-11 w-11 items-center justify-center rounded-[12px] border border-white/25 text-hero-foreground transition-colors hover:bg-white/10 cursor-pointer"
        >
          <Search className="h-[18px] w-[18px]" strokeWidth={1.8} aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={openNotifications}
          aria-label="Notifications"
          title="Notifications"
          className="relative inline-flex h-11 w-11 items-center justify-center rounded-[12px] border border-white/25 text-hero-foreground transition-colors hover:bg-white/10 cursor-pointer"
        >
          <Bell className="h-[18px] w-[18px]" strokeWidth={1.8} aria-hidden="true" />
          {unreadCount > 0 && (
            <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-now" />
          )}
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
        ref={dialogRef}
        aria-labelledby="utility-dialog-title"
        onClose={() => {
          if (dialogRef.current) dialogRef.current.returnValue = "";
          setPanel(null);
        }}
        onPointerDown={(event) => {
          const dialog = dialogRef.current;
          if (!dialog) return;
          const rect = dialog.getBoundingClientRect();
          if (
            event.clientX < rect.left ||
            event.clientX > rect.right ||
            event.clientY < rect.top ||
            event.clientY > rect.bottom
          ) {
            dialog.close();
          }
        }}
        className="m-0 mt-auto max-h-[85dvh] w-full max-w-full overflow-y-auto rounded-t-[20px] bg-card p-[22px] text-foreground shadow-[var(--floating-shadow)] min-[900px]:m-auto min-[900px]:max-w-[540px] min-[900px]:rounded-[20px]"
      >
        <div className="mb-3 flex items-center justify-between gap-3">
          <h1
            id="utility-dialog-title"
            className="font-display text-[18px] font-bold tracking-[-0.01em]"
          >
            {panel === "search" ? "Global search" : "Notifications"}
          </h1>
          <div className="flex items-center gap-1">
            {panel === "notifications" && unreadCount > 0 && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  startTransition(async () => {
                    await markAllNotificationsReadAction();
                    setNotifications((prev) =>
                      prev.map((n) => ({ ...n, is_read: true })),
                    );
                    setUnreadCount(0);
                  });
                }}
              >
                <CheckCheck className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
                <span>Mark all read</span>
              </Button>
            )}
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              aria-label="Close"
              className="inline-flex h-11 w-11 items-center justify-center rounded-[12px] text-muted-foreground hover:bg-background hover:text-foreground cursor-pointer"
            >
              <X className="h-[18px] w-[18px]" strokeWidth={1.8} aria-hidden="true" />
            </button>
          </div>
        </div>

        {panel === "search" && (
          <div className="flex flex-col gap-3">
            <Input
              type="search"
              autoFocus
              enterKeyHint="search"
              placeholder="Search tasks, goals, habits, events, finance, career..."
              value={query}
              onChange={(e) => {
                const next = e.target.value;
                setQuery(next);
                if (next.trim().length < 2) setGroups([]);
              }}
            />
            <p className="text-[12px] text-muted-foreground">
              Private journal text is excluded from global search.
            </p>

            {searchError && (
              <p className="text-[13px] text-destructive" role="alert">
                {searchError}
              </p>
            )}

            {searching && (
              <p className="text-[13px] text-muted-foreground">Searching…</p>
            )}

            {!searching &&
              query.trim().length >= 2 &&
              groups.length === 0 &&
              !searchError && (
                <p className="text-[13.5px] text-muted-foreground">
                  No matches found for &ldquo;{query.trim()}&rdquo;.
                </p>
              )}

            {groups.map((group) => (
              <div key={group.module} className="flex flex-col gap-1">
                <div className="text-[12px] font-semibold text-muted-foreground">
                  {group.module}
                </div>
                {group.items.map((item) => (
                  <Link
                    key={item.id}
                    href={item.href}
                    onClick={() => dialogRef.current?.close()}
                    className="flex flex-col rounded-[10px] bg-background px-3 py-2 hover:opacity-85"
                  >
                    <span className="text-[14px] font-medium text-foreground">
                      {item.title}
                    </span>
                    <span className="text-[12px] text-muted-foreground">
                      {item.subtitle}
                    </span>
                  </Link>
                ))}
              </div>
            ))}
          </div>
        )}

        {panel === "notifications" && (
          <div className="flex flex-col gap-2">
            {notifError && (
              <p className="text-[13px] text-destructive" role="alert">
                {notifError}
              </p>
            )}

            {loadingNotif ? (
              <p className="text-[13.5px] text-muted-foreground">
                Checking deadlines, events, and follow-ups…
              </p>
            ) : notifications.length === 0 && !notifError ? (
              <p className="text-[13.5px] text-muted-foreground">
                You are all caught up. No in-app alerts right now.
              </p>
            ) : (
              notifications.map((item) => (
                <div
                  key={item.id}
                  className="flex items-start justify-between gap-3 rounded-[12px] bg-background p-3"
                >
                  <Link
                    href={item.link_href}
                    onClick={() => {
                      if (!item.is_read) {
                        startTransition(async () => {
                          await markNotificationReadAction(item.id);
                        });
                      }
                      dialogRef.current?.close();
                    }}
                    className="min-w-0 flex-1"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-[14px] font-semibold ${
                          item.is_read
                            ? "text-muted-foreground"
                            : "text-foreground"
                        }`}
                      >
                        {item.title}
                      </span>
                      {!item.is_read && <Tag variant="ok">New</Tag>}
                    </div>
                    {item.body && (
                      <p className="mt-0.5 text-[12.5px] text-muted-foreground">
                        {item.body}
                      </p>
                    )}
                  </Link>

                  {!item.is_read && (
                    <button
                      type="button"
                      onClick={() => {
                        startTransition(async () => {
                          await markNotificationReadAction(item.id);
                          setNotifications((prev) =>
                            prev.map((n) =>
                              n.id === item.id ? { ...n, is_read: true } : n,
                            ),
                          );
                          setUnreadCount((c) => Math.max(0, c - 1));
                        });
                      }}
                      className="shrink-0 text-[12px] font-semibold text-primary hover:underline cursor-pointer"
                    >
                      Read
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        )}
      </dialog>
    </>
  );
}

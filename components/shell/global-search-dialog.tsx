"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { X } from "lucide-react";
import { Input } from "@/components/daymark";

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

export function GlobalSearchDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const [groups, setGroups] = useState<SearchGroup[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      inputRef.current?.focus();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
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
  }, [open, query]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="global-search-title"
      onClose={() => {
        if (dialogRef.current) dialogRef.current.returnValue = "";
        onClose();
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
          id="global-search-title"
          className="font-display text-[18px] font-bold tracking-[-0.01em]"
        >
          Global search
        </h1>
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          aria-label="Close global search"
          className="inline-flex h-11 w-11 items-center justify-center rounded-[12px] text-muted-foreground hover:bg-background hover:text-foreground cursor-pointer"
        >
          <X className="h-[18px] w-[18px]" strokeWidth={1.8} aria-hidden="true" />
        </button>
      </div>

      <div className="flex flex-col gap-3">
        <Input
          ref={inputRef}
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
        <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-muted-foreground">
          <span>Private journal text is excluded from global search.</span>
          <span className="hidden items-center gap-1 min-[900px]:inline-flex">
            <kbd className="rounded-[4px] bg-background px-1.5 py-0.5 font-sans text-[11px] font-semibold text-foreground">
              Esc
            </kbd>
            <span>to close</span>
          </span>
        </div>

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
    </dialog>
  );
}

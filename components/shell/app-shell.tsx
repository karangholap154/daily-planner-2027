"use client";

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { resolveGlobalShortcut } from "@/lib/shortcuts";
import { Sidebar, useSidebarCollapsed } from "./sidebar";
import { TabBar } from "./tab-bar";
import { QuickAddDialog } from "./quick-add";
import { GlobalSearchDialog } from "./global-search-dialog";
import { ShellActionsProvider } from "./shell-actions";

export function AppShell({ children }: { children: ReactNode }) {
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [sidebarCollapsed, toggleSidebar] = useSidebarCollapsed();

  const openSearch = useCallback(() => {
    setQuickAddOpen(false);
    setSearchOpen(true);
  }, []);

  const openQuickAdd = useCallback(() => {
    setSearchOpen(false);
    setQuickAddOpen(true);
  }, []);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      const action = resolveGlobalShortcut(
        {
          key: event.key,
          metaKey: event.metaKey,
          ctrlKey: event.ctrlKey,
          altKey: event.altKey,
          shiftKey: event.shiftKey,
          repeat: event.repeat,
          isComposing: event.isComposing,
          target,
        },
        {
          hasOpenDialog: document.querySelector("dialog[open]") !== null,
        },
      );

      if (action === "search") {
        event.preventDefault();
        openSearch();
      } else if (action === "quick-add") {
        event.preventDefault();
        openQuickAdd();
      } else if (action === "toggle-sidebar") {
        event.preventDefault();
        toggleSidebar();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [openQuickAdd, openSearch, toggleSidebar]);

  const shellActions = useMemo(
    () => ({ openSearch, openQuickAdd }),
    [openQuickAdd, openSearch],
  );

  return (
    <ShellActionsProvider value={shellActions}>
      <div className="flex min-h-dvh bg-background text-foreground">
        <Sidebar
          collapsed={sidebarCollapsed}
          onToggleCollapse={toggleSidebar}
        />

        <div className="flex min-w-0 flex-1 flex-col">
          <main className="mx-auto flex w-full max-w-[1280px] flex-1 flex-col gap-[12px] p-[14px] pb-24 min-[900px]:gap-[18px] min-[900px]:p-[22px] min-[900px]:pb-[28px]">
            {children}
          </main>
        </div>

        <TabBar onOpenQuickAdd={openQuickAdd} />
        <QuickAddDialog
          open={quickAddOpen}
          onClose={() => setQuickAddOpen(false)}
        />
        <GlobalSearchDialog
          open={searchOpen}
          onClose={() => setSearchOpen(false)}
        />
      </div>
    </ShellActionsProvider>
  );
}

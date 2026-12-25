"use client";

import { useState, type ReactNode } from "react";
import { Sidebar } from "./sidebar";
import { TabBar } from "./tab-bar";
import { QuickAddDialog } from "./quick-add";

export function AppShell({ children }: { children: ReactNode }) {
  const [quickAddOpen, setQuickAddOpen] = useState(false);

  return (
    <div className="flex min-h-dvh bg-background text-foreground">
      <Sidebar />

      <div className="flex min-w-0 flex-1 flex-col">
        <main className="mx-auto flex w-full max-w-[1280px] flex-1 flex-col gap-[12px] p-[14px] pb-24 min-[900px]:gap-[18px] min-[900px]:p-[22px] min-[900px]:pb-[28px]">
          {children}
        </main>
      </div>

      <TabBar onOpenQuickAdd={() => setQuickAddOpen(true)} />
      <QuickAddDialog
        open={quickAddOpen}
        onClose={() => setQuickAddOpen(false)}
      />
    </div>
  );
}

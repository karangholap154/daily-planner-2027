"use client";

import { createContext, useContext, type ReactNode } from "react";

interface ShellActionsValue {
  openSearch: () => void;
  openQuickAdd: () => void;
}

const ShellActionsContext = createContext<ShellActionsValue | null>(null);

export function ShellActionsProvider({
  value,
  children,
}: {
  value: ShellActionsValue;
  children: ReactNode;
}) {
  return (
    <ShellActionsContext.Provider value={value}>
      {children}
    </ShellActionsContext.Provider>
  );
}

export function useShellActions(): ShellActionsValue {
  const ctx = useContext(ShellActionsContext);
  if (!ctx) {
    throw new Error("useShellActions must be used inside AppShell.");
  }
  return ctx;
}

"use client";

import { ThemeProvider } from "next-themes";
import { Toaster } from "sonner";
import type { ReactNode } from "react";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
    >
      {children}
      <Toaster
        position="bottom-right"
        toastOptions={{
          className:
            "bg-card text-foreground border border-border rounded-[12px] shadow-[var(--floating-shadow)] font-sans text-[13.5px]",
        }}
      />
    </ThemeProvider>
  );
}

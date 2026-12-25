"use client";

import { useSyncExternalStore } from "react";
import { useTheme } from "next-themes";
import { Monitor, Moon, Sun } from "lucide-react";

const emptySubscribe = () => () => {};

export function ThemeToggle({ onHero = false }: { onHero?: boolean }) {
  const { theme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  const current = mounted ? (theme ?? "system") : "system";

  const nextTheme =
    current === "system" ? "light" : current === "light" ? "dark" : "system";

  const label = `Theme: ${current}. Switch to ${nextTheme}`;

  return (
    <button
      type="button"
      onClick={() => setTheme(nextTheme)}
      aria-label={label}
      title={label}
      className={
        onHero
          ? "inline-flex h-11 w-11 items-center justify-center rounded-[12px] border border-white/25 text-hero-foreground transition-colors hover:bg-white/10 cursor-pointer"
          : "inline-flex h-11 w-11 items-center justify-center rounded-[12px] border border-input text-foreground transition-colors hover:bg-background cursor-pointer"
      }
    >
      {current === "dark" ? (
        <Moon className="h-[18px] w-[18px]" strokeWidth={1.8} aria-hidden="true" />
      ) : current === "light" ? (
        <Sun className="h-[18px] w-[18px]" strokeWidth={1.8} aria-hidden="true" />
      ) : (
        <Monitor className="h-[18px] w-[18px]" strokeWidth={1.8} aria-hidden="true" />
      )}
    </button>
  );
}

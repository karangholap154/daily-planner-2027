import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function PageHeader({
  title,
  subtitle,
  actions,
  utilities,
  compact = false,
  children,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  utilities?: ReactNode;
  compact?: boolean;
  children?: ReactNode;
}) {
  return (
    <header
      className={cn(
        "hero-surface flex flex-col gap-[18px] rounded-[24px] bg-hero text-hero-foreground",
        compact
          ? "p-5 min-[900px]:px-[28px] min-[900px]:py-[22px]"
          : "p-5 min-[900px]:px-[28px] min-[900px]:py-[26px]",
      )}
    >
      <div className="flex flex-col gap-3 min-[900px]:flex-row min-[900px]:items-start min-[900px]:justify-between">
        <div className="min-w-0">
          <h1 className="font-display text-[28px] leading-[1.1] font-bold tracking-[-0.025em] min-[900px]:text-[34px]">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-1.5 max-w-[68ch] text-[14px] leading-[1.45] text-hero-muted">
              {subtitle}
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {utilities}
          {actions}
        </div>
      </div>
      {children}
    </header>
  );
}

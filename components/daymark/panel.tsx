import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Panel({
  title,
  meta,
  action,
  className,
  children,
}: {
  title: string;
  meta?: string;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      className={cn(
        "flex min-w-0 flex-col gap-3 rounded-[20px] bg-card p-[22px]",
        className,
      )}
    >
      <header className="flex items-center justify-between gap-3">
        <h2 className="font-display text-[18px] leading-[1.45] font-bold tracking-[-0.01em] text-foreground">
          {title}
        </h2>
        <div className="flex items-center gap-3">
          {meta && (
            <span className="text-right text-[12.5px] leading-[1.45] text-muted-foreground">
              {meta}
            </span>
          )}
          {action}
        </div>
      </header>
      {children}
    </section>
  );
}

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Row({
  leading,
  title,
  note,
  trailing,
  first = false,
  className,
}: {
  leading?: ReactNode;
  title: ReactNode;
  note?: ReactNode;
  trailing?: ReactNode;
  first?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex min-h-[44px] items-center justify-between gap-3 py-2.5",
        !first && "border-t border-border",
        className,
      )}
    >
      <div className="flex min-w-0 items-center gap-3">
        {leading && <div className="shrink-0">{leading}</div>}
        <div className="min-w-0">
          <div className="text-[14px] leading-[1.45] text-foreground">
            {title}
          </div>
          {note && (
            <div className="text-[12.5px] leading-[1.45] text-muted-foreground">
              {note}
            </div>
          )}
        </div>
      </div>
      {trailing && (
        <div className="shrink-0 text-right text-[12.5px] text-muted-foreground">
          {trailing}
        </div>
      )}
    </div>
  );
}

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Tag({
  variant = "default",
  className,
  children,
}: {
  variant?: "default" | "overdue" | "ok";
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-[6px] bg-background px-[9px] py-[3px] text-[12px] font-semibold whitespace-nowrap",
        variant === "default" && "text-foreground",
        variant === "overdue" && "text-destructive",
        variant === "ok" && "text-success",
        className,
      )}
    >
      {children}
    </span>
  );
}

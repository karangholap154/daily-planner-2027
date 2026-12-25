import type { ReactNode } from "react";

export function EmptyState({
  message,
  action,
}: {
  message: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-start gap-3 py-2">
      <p className="max-w-[65ch] text-[14px] leading-[1.45] text-muted-foreground">
        {message}
      </p>
      {action}
    </div>
  );
}

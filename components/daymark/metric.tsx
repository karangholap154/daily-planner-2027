import { cn } from "@/lib/utils";

export function Metric({
  value,
  context,
  change,
  tone = "neutral",
}: {
  value: string;
  context: string;
  change?: string;
  tone?: "good" | "bad" | "neutral";
}) {
  return (
    <div className="flex flex-col gap-1">
      <div className="font-display text-[34px] leading-none font-bold tracking-[-0.03em] text-foreground tabular-nums">
        {value}
      </div>
      <div className="text-[12.5px] leading-[1.45] text-muted-foreground">
        {context}
      </div>
      {change && (
        <div
          className={cn(
            "text-[12.5px] leading-[1.45] font-medium",
            tone === "good" && "text-success",
            tone === "bad" && "text-destructive",
            tone === "neutral" && "text-muted-foreground",
          )}
        >
          {change}
        </div>
      )}
    </div>
  );
}

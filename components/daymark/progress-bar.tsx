import { cn } from "@/lib/utils";

export function ProgressBar({
  label,
  valueLabel,
  percent,
  color = "primary",
}: {
  label: string;
  valueLabel: string;
  percent: number;
  color?: "primary" | "success" | "amber";
}) {
  const clamped = Math.max(0, Math.min(100, percent));

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-[13.5px] text-foreground">{label}</span>
        <span className="text-[12.5px] text-muted-foreground tabular-nums">
          {valueLabel}
        </span>
      </div>
      <div
        className="h-2 w-full overflow-hidden rounded-[4px] bg-border"
        role="progressbar"
        aria-label={label}
        aria-valuenow={Math.round(clamped)}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className={cn(
            "h-full rounded-[4px] transition-[width] duration-200 ease-out",
            color === "primary" && "bg-primary",
            color === "success" && "bg-success",
            color === "amber" && "bg-chart-3",
          )}
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}

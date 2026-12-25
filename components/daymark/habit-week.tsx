import { cn } from "@/lib/utils";

export type HabitDayState = "done" | "skipped" | "missed" | "unscheduled";

export interface HabitDayEntry {
  label: string;
  state: HabitDayState;
}

export function HabitWeek({ days }: { days: HabitDayEntry[] }) {
  return (
    <div className="flex items-center gap-[6px]" aria-label="Weekly habit history">
      {days.map((day) => (
        <span
          key={day.label}
          title={`${day.label}: ${day.state}`}
          aria-label={`${day.label}: ${day.state}`}
          className={cn(
            "inline-block h-[14px] w-[14px] rounded-[4px]",
            day.state === "done" && "bg-success",
            day.state === "skipped" && "border-2 border-success bg-transparent",
            day.state === "missed" && "bg-border",
            day.state === "unscheduled" && "border border-border bg-transparent opacity-50",
          )}
        />
      ))}
    </div>
  );
}

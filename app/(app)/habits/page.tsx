import type { Metadata } from "next";
import { ModulePlaceholder } from "@/components/shell/module-placeholder";

export const metadata: Metadata = { title: "Habits" };

export default function HabitsPage() {
  return (
    <ModulePlaceholder
      title="Habits"
      subtitle="Consistency tracking with daily or weekday schedules and intentional skipped days."
      phase="Phase 3"
      emptyMessage="Habit definitions, logs, and streak rules land in Phase 3."
      plannedItems={[
        "Daily or selected-weekday frequency",
        "Completed vs. skipped vs. missed day logs",
        "Streaks that pause cleanly on skipped days",
        "Archive habits while preserving historical logs",
      ]}
    />
  );
}

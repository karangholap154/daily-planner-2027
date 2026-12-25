import type { Metadata } from "next";
import { ModulePlaceholder } from "@/components/shell/module-placeholder";

export const metadata: Metadata = { title: "Calendar" };

export default function CalendarPage() {
  return (
    <ModulePlaceholder
      title="Calendar"
      subtitle="Day, week, and month views for tasks, events, and time blocks."
      phase="Phase 2"
      emptyMessage="Your internal planner calendar arrives in Phase 2. No external calendar sync is included in the initial release."
      plannedItems={[
        "Day, week, and month calendar views",
        "Events and all-day items",
        "Time blocks shown on the Dashboard day line",
        "Linked tasks, multi-day spans, and completed styling",
      ]}
    />
  );
}

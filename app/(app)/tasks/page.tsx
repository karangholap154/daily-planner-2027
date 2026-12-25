import type { Metadata } from "next";
import { ModulePlaceholder } from "@/components/shell/module-placeholder";

export const metadata: Metadata = { title: "Tasks" };

export default function TasksPage() {
  return (
    <ModulePlaceholder
      title="Tasks"
      subtitle="Capture tasks when needed, manage subtasks, multi-day deadlines, and recurrences."
      phase="Phase 2"
      emptyMessage="Task management lands in Phase 2. Daily task lists are never mandatory."
      plannedItems={[
        "Tasks with priority, status, start date, and due date",
        "Calculated overdue status (never stored permanently)",
        "Optional subtasks under a parent task",
        "Recurring tasks kept separate from habits",
      ]}
    />
  );
}

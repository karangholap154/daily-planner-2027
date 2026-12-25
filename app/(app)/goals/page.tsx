import type { Metadata } from "next";
import { ModulePlaceholder } from "@/components/shell/module-placeholder";

export const metadata: Metadata = { title: "Goals" };

export default function GoalsPage() {
  return (
    <ModulePlaceholder
      title="Goals"
      subtitle="Meaningful outcomes with milestones and explicit links to tasks, habits, and learning."
      phase="Phase 3"
      emptyMessage="Goals and milestones land in Phase 3."
      plannedItems={[
        "Career, FI, health, learning, personal, and custom categories",
        "Milestones with optional target dates",
        "Explicit goal links (no hidden automatic updates)",
        "Preserve completed and abandoned goals in history",
      ]}
    />
  );
}

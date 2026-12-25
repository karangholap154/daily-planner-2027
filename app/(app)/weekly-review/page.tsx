import type { Metadata } from "next";
import { ModulePlaceholder } from "@/components/shell/module-placeholder";

export const metadata: Metadata = { title: "Weekly review" };

export default function WeeklyReviewPage() {
  return (
    <ModulePlaceholder
      title="Weekly review"
      subtitle="Explainable weekly summary and normalized productivity score snapshots."
      phase="Phase 10"
      emptyMessage="Weekly review snapshots land in Phase 10, starting Mondays by default."
      plannedItems={[
        "Tasks, habits, goals, finance, career, learning, and health summary",
        "Normalized weekly productivity score (never daily)",
        "Aggregate mood trends only (no journal body text)",
        "Saved historical snapshots with recalculation support",
      ]}
    />
  );
}

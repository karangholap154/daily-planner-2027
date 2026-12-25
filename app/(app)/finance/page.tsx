import type { Metadata } from "next";
import { ModulePlaceholder } from "@/components/shell/module-placeholder";

export const metadata: Metadata = { title: "Finance" };

export default function FinancePage() {
  return (
    <ModulePlaceholder
      title="Finance"
      subtitle="Manual-entry income, expenses, monthly budgets, emergency fund, savings goals, and FI planning."
      phase="Phase 4–5"
      emptyMessage="Personal finance modules land in Phase 4, followed by the Financial Independence calculator in Phase 5."
      plannedItems={[
        "Income and expense tracking in INR (default)",
        "Overall and category-level monthly budgets",
        "Emergency fund and named savings goals without double-counting",
        "Financial Independence calculator with editable assumptions (Phase 5)",
      ]}
    />
  );
}

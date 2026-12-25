import type { Metadata } from "next";
import { ModulePlaceholder } from "@/components/shell/module-placeholder";

export const metadata: Metadata = { title: "Health" };

export default function HealthPage() {
  return (
    <ModulePlaceholder
      title="Health"
      subtitle="Dated weight, steps, activity records, and body measurements."
      phase="Phase 8"
      emptyMessage="Health measurements and range charts land in Phase 8. Calorie, water, sleep, and gym programming are intentionally out of scope."
      plannedItems={[
        "Weight records with selectable date-range charts",
        "Daily steps and simple activity entries",
        "Configurable body measurements preserving history",
      ]}
    />
  );
}

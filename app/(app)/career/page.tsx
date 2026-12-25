import type { Metadata } from "next";
import { ModulePlaceholder } from "@/components/shell/module-placeholder";

export const metadata: Metadata = { title: "Career" };

export default function CareerPage() {
  return (
    <ModulePlaceholder
      title="Career"
      subtitle="Employment history, append-only appraisals, job applications, and interviews."
      phase="Phase 6"
      emptyMessage="Career tracking lands in Phase 6."
      plannedItems={[
        "Employment timeline across current and previous roles",
        "Appraisal and salary history without overwriting past figures",
        "Job application pipeline and follow-up dates",
        "Interview rounds, notes, and outcomes",
      ]}
    />
  );
}

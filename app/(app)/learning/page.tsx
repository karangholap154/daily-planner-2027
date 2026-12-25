import type { Metadata } from "next";
import { ModulePlaceholder } from "@/components/shell/module-placeholder";

export const metadata: Metadata = { title: "Learning" };

export default function LearningPage() {
  return (
    <ModulePlaceholder
      title="Learning"
      subtitle="Technologies, proficiency levels, and learning topic completion without daily study targets."
      phase="Phase 7"
      emptyMessage="Learning and technology tracking lands in Phase 7."
      plannedItems={[
        "Technologies with Beginner to Expert proficiency",
        "Topic checklists under each technology",
        "Completion percentage rolled up automatically",
        "No mandatory daily learning targets",
      ]}
    />
  );
}

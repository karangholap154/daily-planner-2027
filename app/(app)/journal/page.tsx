import type { Metadata } from "next";
import { ModulePlaceholder } from "@/components/shell/module-placeholder";

export const metadata: Metadata = { title: "Journal" };

export default function JournalPage() {
  return (
    <ModulePlaceholder
      title="Journal"
      subtitle="Private date-based reflection and mood entries. Content never appears outside this module."
      phase="Phase 9"
      emptyMessage="The private journal and mood calendar land in Phase 9."
      plannedItems={[
        "Date-based entries with optional reflection prompts",
        "Mood indicator calendar",
        "Strict isolation from dashboard, reports, and default search",
      ]}
    />
  );
}

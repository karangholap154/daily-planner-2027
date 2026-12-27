import { Suspense } from "react";
import { io } from "next/cache";
import type { Metadata } from "next";
import { GoalsWorkspace } from "@/components/goals/goals-workspace";
import { getGoalsWithRelations } from "@/lib/dal/goals";

export const metadata: Metadata = {
  title: "Goals",
};

function GoalsSkeleton() {
  return (
    <div className="flex flex-col gap-[18px]" aria-busy="true">
      <div className="h-[112px] rounded-[24px] bg-hero/85" />
      <div className="h-[320px] rounded-[20px] bg-card" />
    </div>
  );
}

async function GoalsContent() {
  await io();
  const data = await getGoalsWithRelations();

  return (
    <GoalsWorkspace
      goals={data.goals}
      tasks={data.tasks}
      habits={data.habits}
      technologies={data.technologies}
      loadError={data.loadError}
    />
  );
}

export default function GoalsPage() {
  return (
    <Suspense fallback={<GoalsSkeleton />}>
      <GoalsContent />
    </Suspense>
  );
}

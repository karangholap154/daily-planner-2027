import { Suspense } from "react";
import { io } from "next/cache";
import type { Metadata } from "next";
import { TasksWorkspace } from "@/components/tasks/tasks-workspace";
import {
  getAuthenticatedContext,
  resolveProfileDefaults,
} from "@/lib/dal/auth";
import { getTasksWithRelations } from "@/lib/dal/tasks";
import { getTodayIsoInTimezone } from "@/lib/planning/rules";

export const metadata: Metadata = {
  title: "Tasks",
};

function TasksSkeleton() {
  return (
    <div className="flex flex-col gap-[18px]" aria-busy="true">
      <div className="h-[112px] rounded-[24px] bg-hero/85" />
      <div className="flex gap-2">
        <div className="h-10 w-24 rounded-[12px] bg-card" />
        <div className="h-10 w-24 rounded-[12px] bg-card" />
        <div className="h-10 w-24 rounded-[12px] bg-card" />
      </div>
      <div className="h-[320px] rounded-[20px] bg-card" />
    </div>
  );
}

async function TasksContent() {
  await io();
  const [{ email, profile }, { tasks, loadError }] = await Promise.all([
    getAuthenticatedContext(),
    getTasksWithRelations(),
  ]);
  const prefs = resolveProfileDefaults(profile, email);
  const todayIso = getTodayIsoInTimezone(new Date(), prefs.timezone);

  return (
    <TasksWorkspace
      initialTasks={tasks}
      todayIso={todayIso}
      loadError={loadError}
    />
  );
}

export default function TasksPage() {
  return (
    <Suspense fallback={<TasksSkeleton />}>
      <TasksContent />
    </Suspense>
  );
}

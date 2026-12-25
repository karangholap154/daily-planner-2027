import { Suspense } from "react";
import { io } from "next/cache";
import type { Metadata } from "next";
import { HabitsWorkspace } from "@/components/habits/habits-workspace";
import {
  getAuthenticatedContext,
  resolveProfileDefaults,
} from "@/lib/dal/auth";
import { getHabitsWithLogs } from "@/lib/dal/habits";
import { getTodayIsoInTimezone } from "@/lib/planning/rules";

export const metadata: Metadata = {
  title: "Habits",
};

function HabitsSkeleton() {
  return (
    <div className="flex flex-col gap-[18px]" aria-busy="true">
      <div className="h-[112px] rounded-[24px] bg-hero/85" />
      <div className="h-[320px] rounded-[20px] bg-card" />
    </div>
  );
}

async function HabitsContent() {
  await io();
  const [{ email, profile }, { habits, loadError }] = await Promise.all([
    getAuthenticatedContext(),
    getHabitsWithLogs(),
  ]);
  const prefs = resolveProfileDefaults(profile, email);
  const todayIso = getTodayIsoInTimezone(new Date(), prefs.timezone);

  return (
    <HabitsWorkspace
      habits={habits}
      todayIso={todayIso}
      weekStart={prefs.weekStart}
      loadError={loadError}
    />
  );
}

export default function HabitsPage() {
  return (
    <Suspense fallback={<HabitsSkeleton />}>
      <HabitsContent />
    </Suspense>
  );
}

import { Suspense } from "react";
import { io } from "next/cache";
import type { Metadata } from "next";
import { CalendarWorkspace } from "@/components/calendar/calendar-workspace";
import {
  getAuthenticatedContext,
  resolveProfileDefaults,
} from "@/lib/dal/auth";
import { getPlanningBundle } from "@/lib/dal/calendar";
import { getTodayIsoInTimezone } from "@/lib/planning/rules";

export const metadata: Metadata = {
  title: "Calendar",
};

function CalendarSkeleton() {
  return (
    <div className="flex flex-col gap-[18px]" aria-busy="true">
      <div className="h-[112px] rounded-[24px] bg-hero/85" />
      <div className="h-[440px] rounded-[20px] bg-card" />
      <div className="h-[220px] rounded-[20px] bg-card" />
    </div>
  );
}

async function CalendarContent() {
  await io();
  const [{ email, profile }, bundle] = await Promise.all([
    getAuthenticatedContext(),
    getPlanningBundle(),
  ]);
  const prefs = resolveProfileDefaults(profile, email);
  const todayIso = getTodayIsoInTimezone(new Date(), prefs.timezone);

  return (
    <CalendarWorkspace
      events={bundle.events}
      timeBlocks={bundle.timeBlocks}
      tasks={bundle.tasks}
      todayIso={todayIso}
      timezone={prefs.timezone}
      weekStart={prefs.weekStart}
      loadError={bundle.loadError}
    />
  );
}

export default function CalendarPage() {
  return (
    <Suspense fallback={<CalendarSkeleton />}>
      <CalendarContent />
    </Suspense>
  );
}

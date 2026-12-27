import { Suspense } from "react";
import { io } from "next/cache";
import type { Metadata } from "next";
import { HealthWorkspace } from "@/components/health/health-workspace";
import {
  getAuthenticatedContext,
  resolveProfileDefaults,
} from "@/lib/dal/auth";
import { getHealthData } from "@/lib/dal/health";
import { getTodayIsoInTimezone } from "@/lib/planning/rules";

export const metadata: Metadata = {
  title: "Health",
};

function HealthSkeleton() {
  return (
    <div className="flex flex-col gap-[18px]" aria-busy="true">
      <div className="h-[112px] rounded-[24px] bg-hero/85" />
      <div className="grid grid-cols-1 gap-[18px] min-[640px]:grid-cols-3">
        <div className="h-[130px] rounded-[20px] bg-card" />
        <div className="h-[130px] rounded-[20px] bg-card" />
        <div className="h-[130px] rounded-[20px] bg-card" />
      </div>
      <div className="h-[260px] rounded-[20px] bg-card" />
    </div>
  );
}

async function HealthContent() {
  await io();
  const [{ email, profile }, healthData] = await Promise.all([
    getAuthenticatedContext(),
    getHealthData(),
  ]);
  const prefs = resolveProfileDefaults(profile, email);
  const todayIso = getTodayIsoInTimezone(new Date(), prefs.timezone);

  return (
    <HealthWorkspace
      records={healthData.records}
      measurements={healthData.measurements}
      todayIso={todayIso}
      loadError={healthData.loadError}
    />
  );
}

export default function HealthPage() {
  return (
    <Suspense fallback={<HealthSkeleton />}>
      <HealthContent />
    </Suspense>
  );
}

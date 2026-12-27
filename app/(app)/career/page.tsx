import { Suspense } from "react";
import { io } from "next/cache";
import type { Metadata } from "next";
import { CareerWorkspace } from "@/components/career/career-workspace";
import {
  getAuthenticatedContext,
  resolveProfileDefaults,
} from "@/lib/dal/auth";
import { getCareerData } from "@/lib/dal/career";
import { getTodayIsoInTimezone } from "@/lib/planning/rules";

export const metadata: Metadata = {
  title: "Career",
};

function CareerSkeleton() {
  return (
    <div className="flex flex-col gap-[18px]" aria-busy="true">
      <div className="h-[112px] rounded-[24px] bg-hero/85" />
      <div className="grid grid-cols-1 gap-[18px] min-[640px]:grid-cols-2">
        <div className="h-[150px] rounded-[20px] bg-card" />
        <div className="h-[150px] rounded-[20px] bg-card" />
      </div>
      <div className="h-[260px] rounded-[20px] bg-card" />
    </div>
  );
}

async function CareerContent() {
  await io();
  const [{ email, profile }, careerData] = await Promise.all([
    getAuthenticatedContext(),
    getCareerData(),
  ]);
  const prefs = resolveProfileDefaults(profile, email);
  const todayIso = getTodayIsoInTimezone(new Date(), prefs.timezone);

  return (
    <CareerWorkspace
      employments={careerData.employments}
      appraisals={careerData.appraisals}
      applications={careerData.applications}
      todayIso={todayIso}
      currency={prefs.currency}
      loadError={careerData.loadError}
    />
  );
}

export default function CareerPage() {
  return (
    <Suspense fallback={<CareerSkeleton />}>
      <CareerContent />
    </Suspense>
  );
}

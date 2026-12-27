import { Suspense } from "react";
import { io } from "next/cache";
import type { Metadata } from "next";
import { WeeklyReviewWorkspace } from "@/components/review/weekly-review-workspace";
import {
  getAuthenticatedContext,
  resolveProfileDefaults,
} from "@/lib/dal/auth";
import {
  computeWeeklyReviewSnapshot,
  getSavedWeeklyReviews,
} from "@/lib/dal/weekly-review";
import {
  addDaysIso,
  getTodayIsoInTimezone,
  getWeekRangeIso,
} from "@/lib/planning/rules";

export const metadata: Metadata = {
  title: "Weekly review",
};

function ReviewSkeleton() {
  return (
    <div className="flex flex-col gap-[18px]" aria-busy="true">
      <div className="h-[112px] rounded-[24px] bg-hero/85" />
      <div className="h-[220px] rounded-[20px] bg-card" />
      <div className="grid grid-cols-1 gap-[18px] min-[640px]:grid-cols-3">
        <div className="h-[130px] rounded-[20px] bg-card" />
        <div className="h-[130px] rounded-[20px] bg-card" />
        <div className="h-[130px] rounded-[20px] bg-card" />
      </div>
    </div>
  );
}

async function ReviewContent({
  searchParams,
}: {
  searchParams: Promise<{ week?: string }>;
}) {
  await io();
  const params = await searchParams;
  const { email, profile } = await getAuthenticatedContext();
  const prefs = resolveProfileDefaults(profile, email);
  const todayIso = getTodayIsoInTimezone(new Date(), prefs.timezone);
  const currentRange = getWeekRangeIso(todayIso, prefs.weekStart);

  const validWeekParam =
    params.week && /^\d{4}-\d{2}-\d{2}$/.test(params.week)
      ? getWeekRangeIso(params.week, prefs.weekStart).start
      : currentRange.start;
  const weekEnd = addDaysIso(validWeekParam, 6);

  const [liveSnapshot, savedResult] = await Promise.all([
    computeWeeklyReviewSnapshot(validWeekParam, weekEnd, prefs.timezone),
    getSavedWeeklyReviews(),
  ]);

  const savedForWeek =
    savedResult.reviews.find((r) => r.week_start === validWeekParam) ?? null;

  return (
    <WeeklyReviewWorkspace
      key={validWeekParam}
      liveSnapshot={liveSnapshot}
      savedForWeek={savedForWeek}
      allSavedReviews={savedResult.reviews}
      currentWeekStart={currentRange.start}
      timezone={prefs.timezone}
      currency={prefs.currency}
      loadError={savedResult.loadError}
    />
  );
}

export default function WeeklyReviewPage({
  searchParams,
}: {
  searchParams: Promise<{ week?: string }>;
}) {
  return (
    <Suspense fallback={<ReviewSkeleton />}>
      <ReviewContent searchParams={searchParams} />
    </Suspense>
  );
}

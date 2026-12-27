"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight, Lock, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import {
  Button,
  FormField,
  Metric,
  PageHeader,
  Panel,
  Row,
  ScoreRing,
  Tag,
} from "@/components/daymark";
import { HeaderUtilities } from "@/components/shell/header-utilities";
import { saveWeeklyReviewAction } from "@/lib/actions/weekly-review";
import { MOOD_LABELS } from "@/lib/journal/mood";
import { addDaysIso, formatShortIsoDate } from "@/lib/planning/rules";
import type { WeeklyReviewSnapshot } from "@/lib/review/score";
import type { JournalMood, WeeklyReviewRow } from "@/lib/supabase/database.types";
import { formatMoney } from "@/lib/utils";

export function WeeklyReviewWorkspace({
  liveSnapshot,
  savedForWeek,
  allSavedReviews,
  currentWeekStart,
  timezone,
  currency,
  loadError,
}: {
  liveSnapshot: WeeklyReviewSnapshot;
  savedForWeek: WeeklyReviewRow | null;
  allSavedReviews: WeeklyReviewRow[];
  currentWeekStart: string;
  timezone: string;
  currency: string;
  loadError: string | null;
}) {
  const router = useRouter();
  const [useSaved, setUseSaved] = useState(Boolean(savedForWeek));
  const [achievements, setAchievements] = useState(
    savedForWeek?.achievements ?? "",
  );
  const [improvements, setImprovements] = useState(
    savedForWeek?.improvements ?? "",
  );
  const [isPending, startTransition] = useTransition();

  const snapshot =
    useSaved && savedForWeek
      ? (savedForWeek.snapshot as unknown as WeeklyReviewSnapshot)
      : liveSnapshot;

  const isCurrentWeek = liveSnapshot.weekStart === currentWeekStart;

  function navigateWeek(nextStart: string) {
    router.push(`/weekly-review?week=${nextStart}`);
  }

  function handleSaveSnapshot() {
    startTransition(async () => {
      const res = await saveWeeklyReviewAction({
        weekStart: liveSnapshot.weekStart,
        weekEnd: liveSnapshot.weekEnd,
        timezone,
        achievements,
        improvements,
      });
      if (!res.ok) {
        toast.error(res.message);
        return;
      }
      setUseSaved(true);
      toast.success(res.message);
      router.refresh();
    });
  }

  const moodEntries = (Object.keys(snapshot.mood.counts) as JournalMood[])
    .map((key) => ({ key, count: snapshot.mood.counts[key] }))
    .filter((item) => item.count > 0);

  return (
    <>
      <PageHeader
        compact
        title="Weekly review"
        subtitle={`${formatShortIsoDate(liveSnapshot.weekStart)} – ${formatShortIsoDate(liveSnapshot.weekEnd)} · ${
          savedForWeek && useSaved ? "Saved snapshot" : "Live calculation"
        }`}
        utilities={<HeaderUtilities showQuickAdd={false} />}
        actions={
          <Button
            variant="primary-hero"
            disabled={isPending}
            onClick={handleSaveSnapshot}
          >
            <RefreshCw className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            <span>{savedForWeek ? "Recalculate & save" : "Save snapshot"}</span>
          </Button>
        }
      />

      {loadError && (
        <div
          role="alert"
          className="rounded-[16px] border border-destructive bg-card px-[22px] py-3.5 text-[13.5px] text-destructive"
        >
          {loadError}
        </div>
      )}

      {/* Week navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Previous week"
            onClick={() =>
              navigateWeek(addDaysIso(liveSnapshot.weekStart, -7))
            }
            className="inline-flex h-10 w-10 items-center justify-center rounded-[12px] border border-input bg-card text-foreground hover:bg-background cursor-pointer"
          >
            <ChevronLeft className="h-[18px] w-[18px]" strokeWidth={1.8} aria-hidden="true" />
          </button>
          <span className="text-[14px] font-semibold text-foreground">
            {formatShortIsoDate(liveSnapshot.weekStart)} –{" "}
            {formatShortIsoDate(liveSnapshot.weekEnd)}
          </span>
          <button
            type="button"
            aria-label="Next week"
            onClick={() => navigateWeek(addDaysIso(liveSnapshot.weekStart, 7))}
            className="inline-flex h-10 w-10 items-center justify-center rounded-[12px] border border-input bg-card text-foreground hover:bg-background cursor-pointer"
          >
            <ChevronRight className="h-[18px] w-[18px]" strokeWidth={1.8} aria-hidden="true" />
          </button>
          {!isCurrentWeek && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => navigateWeek(currentWeekStart)}
            >
              This week
            </Button>
          )}
        </div>

        {savedForWeek && (
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setUseSaved((prev) => !prev)}
          >
            {useSaved ? "Preview live recalculation" : "View saved snapshot"}
          </Button>
        )}
      </div>

      {/* Explainable Productivity Score */}
      <Panel
        title="Weekly productivity score"
        meta={
          snapshot.score.overallScore === null
            ? "Not enough data"
            : snapshot.score.isPartialData
              ? `Based on ${snapshot.score.eligibleCategoriesCount} of ${snapshot.score.totalCategoriesCount} categories`
              : "All 5 categories included"
        }
      >
        <ScoreRing
          score={snapshot.score.overallScore}
          breakdown={snapshot.score.categories.map((c) => ({
            label: c.label,
            weightLabel: c.eligible
              ? `${c.effectiveWeight}% eff.`
              : `${c.baseWeight}% base · skipped`,
            valueLabel:
              c.rawScore !== null ? `${c.rawScore} · ${c.detail}` : c.detail,
          }))}
          note="Planning indicator only, never a daily score or measure of personal worth. Empty categories are excluded and weights rescale to 100%. Health measures logged activity days, never weight."
        />
      </Panel>

      {/* Cross-module summary grid */}
      <div className="grid grid-cols-1 gap-[14px] min-[640px]:grid-cols-2 min-[1024px]:grid-cols-3 min-[900px]:gap-[18px]">
        <Panel title="Tasks" meta="This week">
          <Metric
            value={String(snapshot.tasks.completed)}
            context={`Completed · ${snapshot.tasks.outstanding} outstanding`}
          />
        </Panel>

        <Panel title="Habits" meta="Skipped excluded">
          <Metric
            value={
              snapshot.habits.consistencyPercent !== null
                ? `${snapshot.habits.consistencyPercent}%`
                : "—"
            }
            context={`${snapshot.habits.completed}/${snapshot.habits.scheduledNonSkipped} scheduled · ${snapshot.habits.skipped} skipped`}
          />
        </Panel>

        <Panel title="Finance" meta={currency}>
          <Metric
            value={formatMoney(snapshot.finance.expenseTotal, currency)}
            context={`Spent · Income ${formatMoney(snapshot.finance.incomeTotal, currency)}`}
            change={`Net ${formatMoney(snapshot.finance.net, currency)}`}
          />
        </Panel>

        <Panel title="Goals & learning" meta="Progress">
          <div className="flex flex-col">
            <Row
              first
              title="Milestones completed"
              trailing={<Tag>{snapshot.goals.milestonesCompleted}</Tag>}
            />
            <Row
              title="Learning topics completed"
              trailing={<Tag>{snapshot.learning.topicsCompleted}</Tag>}
            />
          </div>
        </Panel>

        <Panel title="Career & health" meta="Activity">
          <div className="flex flex-col">
            <Row
              first
              title="Job applications submitted"
              trailing={<Tag>{snapshot.career.applicationsSubmitted}</Tag>}
            />
            <Row
              title="Interviews scheduled"
              trailing={<Tag>{snapshot.career.interviewsScheduled}</Tag>}
            />
            <Row
              title="Health days logged"
              note={
                snapshot.health.latestWeightLabel
                  ? `Latest weight: ${snapshot.health.latestWeightLabel}`
                  : undefined
              }
              trailing={<Tag>{snapshot.health.daysLogged}</Tag>}
            />
          </div>
        </Panel>

        <Panel
          title="Mood summary"
          meta="Aggregate only"
          action={
            <Lock
              className="h-4 w-4 text-muted-foreground"
              strokeWidth={1.8}
              aria-label="Journal text kept private"
            />
          }
        >
          {moodEntries.length === 0 ? (
            <p className="text-[13.5px] text-muted-foreground">
              No moods logged this week. Private journal text is never shown here.
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {moodEntries.map((m) => (
                <Tag key={m.key}>
                  {MOOD_LABELS[m.key]}: {m.count}
                </Tag>
              ))}
            </div>
          )}
        </Panel>
      </div>

      {/* Achievements & improvements reflection */}
      <Panel title="Weekly reflection" meta="Saved with snapshot">
        <div className="grid grid-cols-1 gap-4 min-[760px]:grid-cols-2">
          <FormField id="wr-achieve" label="Key achievements" help="Optional">
            <textarea
              id="wr-achieve"
              rows={3}
              value={achievements}
              onChange={(e) => setAchievements(e.target.value)}
              placeholder="What went well this week?"
              className="w-full rounded-[12px] border border-input bg-card px-3.5 py-2.5 text-[14px] text-foreground placeholder:text-muted-foreground"
            />
          </FormField>

          <FormField id="wr-improve" label="Areas to improve" help="Optional">
            <textarea
              id="wr-improve"
              rows={3}
              value={improvements}
              onChange={(e) => setImprovements(e.target.value)}
              placeholder="One small adjustment for next week?"
              className="w-full rounded-[12px] border border-input bg-card px-3.5 py-2.5 text-[14px] text-foreground placeholder:text-muted-foreground"
            />
          </FormField>
        </div>
        <Button
          disabled={isPending}
          onClick={handleSaveSnapshot}
          className="w-fit"
        >
          {isPending ? "Saving..." : "Save weekly snapshot"}
        </Button>
      </Panel>

      {/* Historical saved reviews */}
      {allSavedReviews.length > 0 && (
        <Panel title="Saved historical reviews" meta={`${allSavedReviews.length} weeks`}>
          <div className="flex flex-col">
            {allSavedReviews.map((review, idx) => (
              <Row
                key={review.id}
                first={idx === 0}
                title={
                  <button
                    type="button"
                    onClick={() => navigateWeek(review.week_start)}
                    className="font-semibold text-foreground hover:underline cursor-pointer"
                  >
                    {formatShortIsoDate(review.week_start)} –{" "}
                    {formatShortIsoDate(review.week_end)}
                  </button>
                }
                note={`Saved ${formatShortIsoDate(review.updated_at.slice(0, 10))}`}
                trailing={
                  <Tag variant={review.overall_score !== null ? "ok" : "default"}>
                    {review.overall_score !== null
                      ? `Score ${review.overall_score}`
                      : "No data"}
                  </Tag>
                }
              />
            ))}
          </div>
        </Panel>
      )}
    </>
  );
}

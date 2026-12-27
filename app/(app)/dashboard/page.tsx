import { Suspense } from "react";
import { io } from "next/cache";
import Link from "next/link";
import type { Metadata } from "next";
import {
  DayLine,
  EmptyState,
  Metric,
  PageHeader,
  Panel,
  ProgressBar,
  Row,
  ScoreRing,
  Tag,
  buttonVariants,
} from "@/components/daymark";
import { TodayTasksPanel } from "@/components/dashboard/today-tasks-panel";
import { HeaderUtilities } from "@/components/shell/header-utilities";
import { getAuthenticatedContext, resolveProfileDefaults } from "@/lib/dal/auth";
import { getPlanningBundle } from "@/lib/dal/calendar";
import { getFinanceFullData } from "@/lib/dal/finance";
import { getGoalsWithRelations } from "@/lib/dal/goals";
import { getHabitsWithLogs } from "@/lib/dal/habits";
import { computeWeeklyReviewSnapshot } from "@/lib/dal/weekly-review";
import { calculateMonthlySummary, formatMonthLabel, getMonthKey } from "@/lib/finance/summary";
import { calculateEmergencyFundProgress } from "@/lib/finance/savings";
import { calculateGoalProgress } from "@/lib/goals/progress";
import { isHabitScheduledOnDate } from "@/lib/habits/stats";
import { buildDayLineItems } from "@/lib/planning/calendar";
import {
  addDaysIso,
  formatShortIsoDate,
  formatShortTime,
  getTodayIsoInTimezone,
  getWeekRangeIso,
  isTaskOverdue,
  taskOverlapsDate,
} from "@/lib/planning/rules";
import { formatHeaderDate, formatMoney } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Dashboard",
};

function DashboardSkeleton() {
  return (
    <div className="flex flex-col gap-[18px]" aria-busy="true">
      <div className="h-[196px] rounded-[24px] bg-hero/85" />
      <div className="grid grid-cols-1 gap-[18px] min-[900px]:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <div className="h-[220px] rounded-[20px] bg-card" />
        <div className="h-[220px] rounded-[20px] bg-card" />
      </div>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(290px,1fr))] gap-[18px]">
        <div className="h-[160px] rounded-[20px] bg-card" />
        <div className="h-[160px] rounded-[20px] bg-card" />
        <div className="h-[160px] rounded-[20px] bg-card" />
      </div>
    </div>
  );
}

async function DashboardContent() {
  await io();
  const [
    { email, profile, profileLoadError },
    bundle,
    habitsData,
    goalsData,
    financeData,
  ] = await Promise.all([
    getAuthenticatedContext(),
    getPlanningBundle(),
    getHabitsWithLogs(),
    getGoalsWithRelations(),
    getFinanceFullData(),
  ]);

  const prefs = resolveProfileDefaults(profile, email);
  const now = new Date();
  const todayLabel = formatHeaderDate(now, prefs.timezone);
  const todayIso = getTodayIsoInTimezone(now, prefs.timezone);
  const nextWeekIso = addDaysIso(todayIso, 7);
  const weekRange = getWeekRangeIso(todayIso, prefs.weekStart);
  const weeklySnapshot = await computeWeeklyReviewSnapshot(
    weekRange.start,
    weekRange.end,
    prefs.timezone,
  );
  const currentMonthKey = getMonthKey(todayIso);
  const financeSummary = calculateMonthlySummary(
    currentMonthKey,
    financeData.income,
    financeData.expenses,
    financeData.budgets,
  );
  const efProgress = calculateEmergencyFundProgress(
    financeData.emergencyFund,
    financeData.contributions,
  );

  const dayLineItems = buildDayLineItems(
    bundle.timeBlocks,
    bundle.events,
    todayIso,
  );

  const overdueTasks = bundle.tasks.filter((task) =>
    isTaskOverdue(task.due_date, task.status, todayIso),
  );
  const todayTasks = bundle.tasks.filter(
    (task) =>
      task.status !== "cancelled" &&
      !isTaskOverdue(task.due_date, task.status, todayIso) &&
      taskOverlapsDate(task.start_date, task.due_date, todayIso),
  );

  const upcomingEvents = bundle.events
    .filter((ev) => ev.end_date >= todayIso && ev.start_date <= nextWeekIso)
    .slice(0, 5);

  const activeHabitsToday = habitsData.habits.filter(
    (h) => !h.is_archived && isHabitScheduledOnDate(h, todayIso),
  );
  const habitsDoneToday = activeHabitsToday.filter((h) =>
    h.logs.some((l) => l.log_date === todayIso && l.status === "completed"),
  ).length;
  const habitsSkippedToday = activeHabitsToday.filter((h) =>
    h.logs.some((l) => l.log_date === todayIso && l.status === "skipped"),
  ).length;

  const activeGoals = goalsData.goals
    .filter((g) => g.status === "in_progress" || g.status === "not_started")
    .slice(0, 3);

  const loadWarning =
    profileLoadError ??
    bundle.loadError ??
    habitsData.loadError ??
    goalsData.loadError ??
    financeData.loadError;

  return (
    <>
      <PageHeader
        title={`Good day, ${prefs.displayName}`}
        subtitle={`${todayLabel} · ${prefs.timezone} · Week starts ${
          prefs.weekStart === "monday" ? "Monday" : "Sunday"
        }`}
        utilities={<HeaderUtilities />}
      >
        <DayLine items={dayLineItems} timezone={prefs.timezone} />
      </PageHeader>

      {loadWarning && (
        <div
          role="alert"
          className="rounded-[16px] border border-destructive bg-card px-[22px] py-3.5 text-[13.5px] leading-[1.45] text-destructive"
        >
          {loadWarning}
        </div>
      )}

      <div className="grid grid-cols-1 gap-[12px] min-[900px]:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] min-[900px]:gap-[18px]">
        <TodayTasksPanel
          overdueTasks={overdueTasks}
          todayTasks={todayTasks}
          todayIso={todayIso}
        />

        <Panel
          title="Weekly score"
          meta={
            weeklySnapshot.score.overallScore === null
              ? "No data yet"
              : `${formatShortIsoDate(weekRange.start)} – ${formatShortIsoDate(weekRange.end)}`
          }
          action={
            <Link
              href="/weekly-review"
              className="text-[13px] font-semibold text-primary hover:underline"
            >
              Review
            </Link>
          }
        >
          <ScoreRing
            score={weeklySnapshot.score.overallScore}
            breakdown={weeklySnapshot.score.categories.map((c) => ({
              label: c.label,
              weightLabel: c.eligible
                ? `${c.effectiveWeight}%`
                : `${c.baseWeight}%`,
              valueLabel: c.rawScore !== null ? String(c.rawScore) : "—",
            }))}
            note={
              weeklySnapshot.score.overallScore === null
                ? "Empty weeks are never scored as zero."
                : weeklySnapshot.score.isPartialData
                  ? `Based on ${weeklySnapshot.score.eligibleCategoriesCount} of 5 categories with data.`
                  : "All 5 categories included this week."
            }
          />
        </Panel>
      </div>

      <div className="grid grid-cols-1 gap-[12px] min-[640px]:grid-cols-[repeat(auto-fit,minmax(290px,1fr))] min-[900px]:gap-[18px]">
        <Panel
          title="Habits today"
          meta={`${habitsDoneToday}/${activeHabitsToday.length} done`}
          action={
            <Link
              href="/habits"
              className="text-[13px] font-semibold text-primary hover:underline"
            >
              Open
            </Link>
          }
        >
          {activeHabitsToday.length === 0 ? (
            <EmptyState
              message="No habits scheduled for today yet."
              action={
                <Link
                  href="/habits"
                  className={buttonVariants({ variant: "secondary" })}
                >
                  Open habits
                </Link>
              }
            />
          ) : (
            <div className="flex flex-col gap-3">
              <ProgressBar
                label="Today’s progress"
                valueLabel={
                  habitsSkippedToday > 0
                    ? `${habitsDoneToday} done · ${habitsSkippedToday} skipped`
                    : `${habitsDoneToday} of ${activeHabitsToday.length}`
                }
                percent={
                  Math.max(activeHabitsToday.length - habitsSkippedToday, 1) > 0
                    ? (habitsDoneToday /
                        Math.max(
                          activeHabitsToday.length - habitsSkippedToday,
                          1,
                        )) *
                      100
                    : 0
                }
                color="success"
              />
              <div className="flex flex-col">
                {activeHabitsToday.slice(0, 4).map((habit, idx) => {
                  const log = habit.logs.find((l) => l.log_date === todayIso);
                  return (
                    <Row
                      key={habit.id}
                      first={idx === 0}
                      title={habit.name}
                      trailing={
                        log?.status === "completed" ? (
                          <Tag variant="ok">Done</Tag>
                        ) : log?.status === "skipped" ? (
                          <Tag>Skipped</Tag>
                        ) : (
                          <Tag>Pending</Tag>
                        )
                      }
                    />
                  );
                })}
              </div>
            </div>
          )}
        </Panel>

        <Panel
          title="Active goals"
          meta={`${activeGoals.length} shown`}
          action={
            <Link
              href="/goals"
              className="text-[13px] font-semibold text-primary hover:underline"
            >
              Open
            </Link>
          }
        >
          {activeGoals.length === 0 ? (
            <EmptyState
              message="No active goals yet. Add a goal and track progress via milestones or manual updates."
              action={
                <Link
                  href="/goals"
                  className={buttonVariants({ variant: "secondary" })}
                >
                  Open goals
                </Link>
              }
            />
          ) : (
            <div className="flex flex-col gap-3">
              {activeGoals.map((goal) => {
                const p = calculateGoalProgress(goal);
                return (
                  <ProgressBar
                    key={goal.id}
                    label={goal.title}
                    valueLabel={`${p.percent}%`}
                    percent={p.percent}
                    color="primary"
                  />
                );
              })}
            </div>
          )}
        </Panel>

        <Panel
          title="Upcoming events"
          meta="Next 7 days"
          action={
            <Link
              href="/calendar"
              className="text-[13px] font-semibold text-primary hover:underline"
            >
              Calendar
            </Link>
          }
        >
          {upcomingEvents.length === 0 ? (
            <EmptyState
              message="No events scheduled over the next 7 days."
              action={
                <Link
                  href="/calendar"
                  className={buttonVariants({ variant: "secondary" })}
                >
                  Open calendar
                </Link>
              }
            />
          ) : (
            <div className="flex flex-col">
              {upcomingEvents.map((ev, idx) => (
                <Row
                  key={ev.id}
                  first={idx === 0}
                  title={ev.title}
                  note={
                    ev.is_all_day
                      ? `${formatShortIsoDate(ev.start_date)} · All day`
                      : `${formatShortIsoDate(ev.start_date)} · ${formatShortTime(
                          ev.start_time,
                        )}–${formatShortTime(ev.end_time)}`
                  }
                  trailing={
                    ev.start_date === todayIso ? (
                      <Tag variant="ok">Today</Tag>
                    ) : undefined
                  }
                />
              ))}
            </div>
          )}
        </Panel>

        <Panel
          title="Finance"
          meta={formatMonthLabel(currentMonthKey)}
          action={
            <Link
              href="/finance"
              className="text-[13px] font-semibold text-primary hover:underline"
            >
              Open
            </Link>
          }
        >
          <Metric
            value={formatMoney(financeSummary.expenseTotal, prefs.currency)}
            context={`Spent · Income ${formatMoney(financeSummary.incomeTotal, prefs.currency)}`}
            change={
              financeSummary.overallBudget !== null
                ? financeSummary.isOverBudget
                  ? `Over budget by ${formatMoney(Math.abs(financeSummary.budgetRemaining ?? 0), prefs.currency)}`
                  : `${formatMoney(financeSummary.budgetRemaining ?? 0, prefs.currency)} left in budget`
                : `Net ${formatMoney(financeSummary.netDifference, prefs.currency)}`
            }
            tone={
              financeSummary.overallBudget !== null
                ? financeSummary.isOverBudget
                  ? "bad"
                  : "good"
                : financeSummary.netDifference >= 0
                  ? "good"
                  : "bad"
            }
          />
          {efProgress.targetAmount > 0 && (
            <ProgressBar
              label="Emergency fund"
              valueLabel={`${efProgress.percentComplete}%`}
              percent={efProgress.percentComplete}
              color="success"
            />
          )}
        </Panel>
      </div>
    </>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardContent />
    </Suspense>
  );
}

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
  Row,
  ScoreRing,
  Tag,
  buttonVariants,
} from "@/components/daymark";
import { TodayTasksPanel } from "@/components/dashboard/today-tasks-panel";
import { HeaderUtilities } from "@/components/shell/header-utilities";
import {
  getAuthenticatedContext,
  resolveProfileDefaults,
} from "@/lib/dal/auth";
import { getPlanningBundle } from "@/lib/dal/calendar";
import { buildDayLineItems } from "@/lib/planning/calendar";
import {
  addDaysIso,
  formatShortIsoDate,
  formatShortTime,
  getTodayIsoInTimezone,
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
  const [{ email, profile, profileLoadError }, bundle] = await Promise.all([
    getAuthenticatedContext(),
    getPlanningBundle(),
  ]);
  const prefs = resolveProfileDefaults(profile, email);
  const now = new Date();
  const todayLabel = formatHeaderDate(now, prefs.timezone);
  const todayIso = getTodayIsoInTimezone(now, prefs.timezone);
  const nextWeekIso = addDaysIso(todayIso, 7);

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

  const loadWarning = profileLoadError ?? bundle.loadError;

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

        <Panel title="Weekly score" meta="No data yet">
          <ScoreRing
            score={null}
            breakdown={[
              { label: "Tasks", weightLabel: "35%", valueLabel: "—" },
              { label: "Habits", weightLabel: "30%", valueLabel: "—" },
              { label: "Goals", weightLabel: "20%", valueLabel: "—" },
              { label: "Learning", weightLabel: "10%", valueLabel: "—" },
              { label: "Health", weightLabel: "5%", valueLabel: "—" },
            ]}
            note="The weekly score appears in Phase 10 once eligible activity is recorded."
          />
        </Panel>
      </div>

      <div className="grid grid-cols-1 gap-[12px] min-[640px]:grid-cols-[repeat(auto-fit,minmax(290px,1fr))] min-[900px]:gap-[18px]">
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

        <Panel title="Finance" meta={`Currency: ${prefs.currency}`}>
          <Metric
            value={formatMoney(0, prefs.currency)}
            context="Monthly spending · Phase 4"
            change="No expenses recorded this month."
          />
          <Link
            href="/finance"
            className="text-[13.5px] font-semibold text-primary hover:underline"
          >
            Open finance
          </Link>
        </Panel>

        <Panel title="Habits & goals" meta="Phase 3">
          <EmptyState
            message="Track daily or weekday habits with skipped-day support, plus goals and explicit milestones."
            action={
              <Link
                href="/habits"
                className={buttonVariants({ variant: "secondary" })}
              >
                Open habits
              </Link>
            }
          />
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

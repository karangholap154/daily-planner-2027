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
import { HeaderUtilities } from "@/components/shell/header-utilities";
import {
  getAuthenticatedContext,
  resolveProfileDefaults,
} from "@/lib/dal/auth";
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
  const { email, profile, profileLoadError } = await getAuthenticatedContext();
  const prefs = resolveProfileDefaults(profile, email);
  const todayLabel = formatHeaderDate(new Date(), prefs.timezone);

  return (
    <>
      <PageHeader
        title={`Good day, ${prefs.displayName}`}
        subtitle={`${todayLabel} · ${prefs.timezone} · Week starts ${
          prefs.weekStart === "monday" ? "Monday" : "Sunday"
        }`}
        utilities={<HeaderUtilities />}
      >
        <DayLine items={[]} timezone={prefs.timezone} />
      </PageHeader>

      {profileLoadError && (
        <div
          role="alert"
          className="rounded-[16px] border border-destructive bg-card px-[22px] py-3.5 text-[13.5px] leading-[1.45] text-destructive"
        >
          {profileLoadError}
        </div>
      )}

      <div className="grid grid-cols-1 gap-[12px] min-[900px]:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] min-[900px]:gap-[18px]">
        <Panel title="Today’s tasks" meta="0 pending · 0 overdue">
          <EmptyState
            message="No tasks scheduled for today yet. Task management and multi-day deadlines arrive in Phase 2."
            action={
              <Link
                href="/tasks"
                className={buttonVariants({ variant: "secondary" })}
              >
                Open tasks
              </Link>
            }
          />
        </Panel>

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
            note="The weekly score appears once eligible activity is recorded. Empty weeks are never scored as zero."
          />
        </Panel>
      </div>

      <div className="grid grid-cols-1 gap-[12px] min-[640px]:grid-cols-[repeat(auto-fit,minmax(290px,1fr))] min-[900px]:gap-[18px]">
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

        <Panel title="Foundation status" meta="Phase 1">
          <div className="flex flex-col">
            <Row
              first
              title="Authentication & session"
              note={email}
              trailing={<Tag variant="ok">Active</Tag>}
            />
            <Row
              title="Profile & preferences"
              note={`${prefs.currency} · ${
                prefs.weekStart === "monday" ? "Monday" : "Sunday"
              } start`}
              trailing={
                profile ? (
                  <Tag variant="ok">Connected</Tag>
                ) : (
                  <Tag variant="overdue">Setup needed</Tag>
                )
              }
            />
            <Row
              title="Private journal isolation"
              note="Journal text never renders outside Journal."
              trailing={<Tag>Enforced</Tag>}
            />
          </div>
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

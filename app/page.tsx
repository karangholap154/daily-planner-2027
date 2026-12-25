import Link from "next/link";
import type { Metadata } from "next";
import {
  Activity,
  ArrowRight,
  BookOpen,
  Briefcase,
  CalendarDays,
  ChartColumn,
  CheckSquare,
  Download,
  Lock,
  NotebookPen,
  Repeat,
  ShieldCheck,
  Target,
  Wallet,
} from "lucide-react";
import {
  HabitWeek,
  Panel,
  ProgressBar,
  Row,
  ScoreRing,
  Tag,
  buttonVariants,
} from "@/components/daymark";
import { ThemeToggle } from "@/components/shell/theme-toggle";

export const metadata: Metadata = {
  title: "Daymark — Personal Life OS",
  description:
    "One private, calm workspace for daily planning, tasks, habits, goals, personal finance, career, learning, health, and reflection.",
};

const MODULES = [
  {
    group: "Planning",
    items: [
      {
        title: "Calendar & day line",
        description:
          "Day, week, and month views combining events, time blocks, multi-day tasks, and recurring occurrences.",
        status: "Live",
        icon: CalendarDays,
      },
      {
        title: "Task management",
        description:
          "Capture tasks only when needed with priorities, start and due dates, subtasks, and repeating rules. Overdue is always calculated live.",
        status: "Live",
        icon: CheckSquare,
      },
      {
        title: "Habit tracking",
        description:
          "Daily or weekday schedules with intentional skipped days that never break streaks or distort consistency percentages.",
        status: "Live",
        icon: Repeat,
      },
      {
        title: "Goals & milestones",
        description:
          "Outcome tracking with milestone progress, manual overrides, and explicit links to the tasks and habits that move them forward.",
        status: "Live",
        icon: Target,
      },
    ],
  },
  {
    group: "Personal",
    items: [
      {
        title: "Finance & FI calculator",
        description:
          "Manual-entry income, expenses, monthly budgets, emergency fund, savings goals without double-counting, and editable FI projections.",
        status: "Planned",
        icon: Wallet,
      },
      {
        title: "Career & interviews",
        description:
          "Employment timeline, append-only salary and appraisal history, job applications, and interview round tracking.",
        status: "Planned",
        icon: Briefcase,
      },
      {
        title: "Learning & skills",
        description:
          "Track technologies, proficiency levels, and completed topics with no forced daily study targets.",
        status: "Planned",
        icon: BookOpen,
      },
      {
        title: "Health measurements",
        description:
          "Weight history, daily steps, simple activity entries, and configurable body measurements with range charts.",
        status: "Planned",
        icon: Activity,
      },
      {
        title: "Private journal & mood",
        description:
          "Date-based reflections with optional prompts and mood calendar. Journal text stays isolated inside this module.",
        status: "Planned",
        icon: NotebookPen,
      },
    ],
  },
  {
    group: "Reports & utilities",
    items: [
      {
        title: "Weekly review & score",
        description:
          "Snapshot weekly summaries across every module with an explainable, normalized productivity score—never a daily score.",
        status: "Planned",
        icon: ChartColumn,
      },
      {
        title: "Search, alerts & exports",
        description:
          "Global search (excluding journal body text by default), in-app notifications, and user-scoped CSV and JSON backups.",
        status: "Planned",
        icon: Download,
      },
    ],
  },
] as const;

const PRINCIPLES = [
  {
    title: "Today first",
    detail:
      "Every overview answers what needs attention right now before showing history or charts.",
  },
  {
    title: "Calm, data-rich",
    detail:
      "Clear type, open space, and tabular numbers instead of clutter, gradients, or gamification.",
  },
  {
    title: "Connected, not coupled",
    detail:
      "Links between goals, tasks, and habits are explicit and visible. Nothing updates silently behind your back.",
  },
  {
    title: "Honest numbers",
    detail:
      "Every score and projection shows what it measures. Skipped habits never count as failures; empty weeks never score zero.",
  },
  {
    title: "Historical records matter",
    detail:
      "Past salaries, measurements, completed tasks, archived habits, and weekly snapshots stay preserved over time.",
  },
  {
    title: "Private by default",
    detail:
      "No public profiles, no sharing, no third-party tracking, and strict database Row Level Security on every user record.",
  },
] as const;

const EXCLUSIONS = [
  "No bank account sync or credit-card integration",
  "No calorie, water, or sleep tracking",
  "No gym workout programming, sets, or reps",
  "No Google Calendar sync in the initial release",
  "No mandatory daily task lists or study targets",
  "No AI daily planning or AI reading your journal",
] as const;

const PREVIEW_BLOCKS = [
  { time: "07:30", title: "Morning walk", left: "14%", width: "16%" },
  { time: "09:30", title: "Deep work: backend", left: "26%", width: "22%" },
  { time: "14:00", title: "System design review", left: "50%", width: "18%" },
  { time: "19:00", title: "Weekly planning", left: "76%", width: "16%" },
] as const;

export default function LandingPage() {
  return (
    <div className="min-h-dvh bg-background text-foreground">
      {/* Top navigation */}
      <header className="sticky top-0 z-20 border-b border-border bg-card/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-4 px-4 min-[900px]:px-[22px]">
          <Link
            href="/"
            className="flex items-center gap-2.5 text-foreground"
          >
            <span
              className="inline-block h-2.5 w-2.5 rounded-full bg-now"
              aria-hidden="true"
            />
            <span className="font-display text-[20px] font-bold tracking-[-0.02em]">
              Daymark
            </span>
          </Link>

          <nav
            aria-label="Page sections"
            className="hidden items-center gap-6 text-[13.5px] font-medium text-muted-foreground min-[760px]:flex"
          >
            <a href="#modules" className="hover:text-foreground">
              Modules
            </a>
            <a href="#principles" className="hover:text-foreground">
              Principles
            </a>
            <a href="#scope" className="hover:text-foreground">
              Scope
            </a>
            <a href="#privacy" className="hover:text-foreground">
              Privacy
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link
              href="/login"
              className={buttonVariants({ variant: "primary", size: "sm" })}
            >
              <span>Sign in</span>
              <ArrowRight className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto flex max-w-[1280px] flex-col gap-[22px] p-[14px] min-[900px]:gap-[28px] min-[900px]:p-[22px]">
        {/* Hero band */}
        <section className="hero-surface flex flex-col gap-6 rounded-[24px] bg-hero p-6 text-hero-foreground min-[900px]:p-10">
          <div className="flex flex-col gap-5 min-[960px]:flex-row min-[960px]:items-end min-[960px]:justify-between">
            <div className="max-w-[680px]">
              <div className="mb-3 inline-flex items-center gap-2 rounded-[6px] bg-white/12 px-2.5 py-1 text-[12px] font-semibold text-hero-muted">
                Personal Life OS · Built with Next.js & Supabase
              </div>
              <h1 className="font-display text-[32px] leading-[1.08] font-bold tracking-[-0.03em] min-[900px]:text-[44px]">
                One calm place for your days, goals, and progress.
              </h1>
              <p className="mt-3 max-w-[60ch] text-[15px] leading-[1.55] text-hero-muted">
                Daymark brings daily scheduling, tasks, habits, goals, finances,
                career, learning, health, and private reflection into one
                focused application—without turning life into a complex project
                board.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                href="/login"
                className={buttonVariants({ variant: "primary-hero" })}
              >
                <span>Open workspace</span>
                <ArrowRight className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              </Link>
              <a
                href="#modules"
                className={buttonVariants({ variant: "secondary-hero" })}
              >
                Explore modules
              </a>
            </div>
          </div>

          {/* Static signature Day line preview */}
          <div className="rounded-[14px] bg-white/10 p-4">
            <div className="mb-2 flex items-center justify-between text-[12px] text-hero-muted">
              <span>Example day line · 06:00 – 23:00</span>
              <span className="tabular-nums">Now 11:30</span>
            </div>

            <div className="relative hidden h-[52px] w-full min-[720px]:block">
              {[0, 20, 40, 60, 80, 100].map((pct) => (
                <div
                  key={pct}
                  className="pointer-events-none absolute top-0 bottom-0 border-l border-white/15"
                  style={{ left: `${pct}%` }}
                />
              ))}

              {PREVIEW_BLOCKS.map((block) => (
                <div
                  key={block.title}
                  className="absolute top-[7px] flex h-[38px] items-center overflow-hidden rounded-[10px] bg-hero-event px-2.5 text-[12.5px] font-semibold text-hero-event-foreground"
                  style={{ left: block.left, width: block.width }}
                >
                  <span className="truncate">
                    {block.time} {block.title}
                  </span>
                </div>
              ))}

              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-1 -bottom-1 w-[2px] rounded-full bg-now"
                style={{ left: "34%" }}
              >
                <span className="absolute -top-1.5 -left-[3px] h-2 w-2 rounded-full bg-now" />
              </div>
            </div>

            <div className="mt-2 hidden justify-between text-[11px] text-hero-muted tabular-nums min-[720px]:flex">
              <span>06:00</span>
              <span>09:00</span>
              <span>12:00</span>
              <span>15:00</span>
              <span>18:00</span>
              <span>21:00</span>
              <span>23:00</span>
            </div>

            {/* Mobile agenda preview */}
            <div className="flex flex-col gap-2 min-[720px]:hidden">
              {PREVIEW_BLOCKS.map((block) => (
                <div
                  key={block.title}
                  className="flex items-center justify-between rounded-[10px] bg-hero-event px-3 py-2 text-[13px] font-semibold text-hero-event-foreground"
                >
                  <span>{block.title}</span>
                  <span className="tabular-nums">{block.time}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Live visual snapshot */}
        <section
          aria-label="Product preview"
          className="grid grid-cols-1 gap-[18px] min-[900px]:grid-cols-3"
        >
          <Panel title="Habit consistency" meta="Illustrative week">
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[14px] font-medium">Evening walk</span>
                <HabitWeek
                  days={[
                    { label: "Mon", state: "done" },
                    { label: "Tue", state: "done" },
                    { label: "Wed", state: "skipped" },
                    { label: "Thu", state: "done" },
                    { label: "Fri", state: "done" },
                    { label: "Sat", state: "missed" },
                    { label: "Sun", state: "unscheduled" },
                  ]}
                />
              </div>
              <p className="text-[12.5px] leading-[1.45] text-muted-foreground">
                Outlined green squares are intentional skips. They protect your
                streak without inflating completion.
              </p>
            </div>
          </Panel>

          <Panel title="Goal milestones" meta="Explicit links">
            <div className="flex flex-col gap-3">
              <ProgressBar
                label="Emergency fund target"
                valueLabel="68%"
                percent={68}
                color="success"
              />
              <ProgressBar
                label="Backend interview prep"
                valueLabel="3/5 milestones"
                percent={60}
                color="primary"
              />
            </div>
          </Panel>

          <Panel title="Weekly score" meta="Weekly only">
            <ScoreRing
              score={null}
              breakdown={[
                { label: "Tasks", weightLabel: "35%", valueLabel: "—" },
                { label: "Habits", weightLabel: "30%", valueLabel: "—" },
                { label: "Goals", weightLabel: "20%", valueLabel: "—" },
                { label: "Learning", weightLabel: "10%", valueLabel: "—" },
                { label: "Health", weightLabel: "5%", valueLabel: "—" },
              ]}
              note="Explainable category weights with no daily pressure score."
            />
          </Panel>
        </section>

        {/* Modules section */}
        <section id="modules" className="scroll-mt-24 flex flex-col gap-5">
          <div>
            <h2 className="font-display text-[26px] leading-[1.15] font-bold tracking-[-0.02em] text-foreground">
              What Daymark covers
            </h2>
            <p className="mt-1.5 max-w-[65ch] text-[14px] leading-[1.5] text-muted-foreground">
              Built incrementally phase by phase. Planning modules are live
              today; personal tracking and reporting modules follow on the same
              multi-user foundation.
            </p>
          </div>

          {MODULES.map((section) => (
            <div key={section.group} className="flex flex-col gap-3">
              <h3 className="font-display text-[16px] font-bold text-foreground">
                {section.group}
              </h3>
              <div className="grid grid-cols-1 gap-[14px] min-[640px]:grid-cols-2 min-[1024px]:grid-cols-3">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <article
                      key={item.title}
                      className="flex flex-col gap-3 rounded-[20px] bg-card p-[22px]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex h-10 w-10 items-center justify-center rounded-[12px] bg-background text-primary">
                          <Icon
                            className="h-[18px] w-[18px]"
                            strokeWidth={1.8}
                            aria-hidden="true"
                          />
                        </span>
                        <Tag variant={item.status === "Live" ? "ok" : "default"}>
                          {item.status}
                        </Tag>
                      </div>
                      <div>
                        <h4 className="font-display text-[16px] font-bold tracking-[-0.01em] text-foreground">
                          {item.title}
                        </h4>
                        <p className="mt-1 text-[13.5px] leading-[1.5] text-muted-foreground">
                          {item.description}
                        </p>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          ))}
        </section>

        {/* Principles & Intentional Scope */}
        <section
          id="principles"
          className="scroll-mt-24 grid grid-cols-1 gap-[18px] min-[900px]:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]"
        >
          <Panel title="Product principles" meta="How it behaves">
            <div className="flex flex-col">
              {PRINCIPLES.map((item, idx) => (
                <Row
                  key={item.title}
                  first={idx === 0}
                  title={
                    <span className="font-semibold text-foreground">
                      {item.title}
                    </span>
                  }
                  note={item.detail}
                />
              ))}
            </div>
          </Panel>

          <div id="scope" className="scroll-mt-24">
            <Panel
              title="Intentionally excluded"
              meta="Focused scope"
              className="h-full"
            >
              <p className="text-[13.5px] leading-[1.5] text-muted-foreground">
                Daymark stays calm by choosing what not to build in the core
                release:
              </p>
              <div className="flex flex-col">
                {EXCLUSIONS.map((item, idx) => (
                  <Row key={item} first={idx === 0} title={item} />
                ))}
              </div>
            </Panel>
          </div>
        </section>

        {/* Privacy & Architecture */}
        <section
          id="privacy"
          className="scroll-mt-24 grid grid-cols-1 gap-[18px] min-[760px]:grid-cols-2"
        >
          <article className="flex flex-col gap-3 rounded-[20px] bg-card p-[22px]">
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-[12px] bg-background text-success">
              <ShieldCheck
                className="h-[18px] w-[18px]"
                strokeWidth={1.8}
                aria-hidden="true"
              />
            </div>
            <h2 className="font-display text-[18px] font-bold tracking-[-0.01em] text-foreground">
              User-level isolation from day one
            </h2>
            <p className="max-w-[60ch] text-[14px] leading-[1.5] text-muted-foreground">
              Every record is scoped to its owner through Supabase Row Level
              Security (RLS) and composite foreign keys so child items can never
              attach to another account. Built for one personal user today,
              ready for multi-user accounts later without redesigning the schema.
            </p>
          </article>

          <article className="flex flex-col gap-3 rounded-[20px] bg-card p-[22px]">
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-[12px] bg-background text-primary">
              <Lock
                className="h-[18px] w-[18px]"
                strokeWidth={1.8}
                aria-hidden="true"
              />
            </div>
            <h2 className="font-display text-[18px] font-bold tracking-[-0.01em] text-foreground">
              Private journal boundaries
            </h2>
            <p className="max-w-[60ch] text-[14px] leading-[1.5] text-muted-foreground">
              Journal reflections never surface on the Dashboard, default global
              search, or weekly review text. Weekly reports will only display
              aggregate mood counts when Phase 9 and Phase 10 land.
            </p>
          </article>
        </section>

        {/* Footer */}
        <footer className="flex flex-col items-start justify-between gap-4 border-t border-border py-6 min-[640px]:flex-row min-[640px]:items-center">
          <div className="flex items-center gap-2.5">
            <span
              className="inline-block h-2.5 w-2.5 rounded-full bg-now"
              aria-hidden="true"
            />
            <span className="font-display text-[16px] font-bold tracking-[-0.02em]">
              Daymark
            </span>
            <span className="text-[12.5px] text-muted-foreground">
              · Personal Life OS · Responsive light & dark
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/login"
              className={buttonVariants({ variant: "secondary", size: "sm" })}
            >
              Sign in
            </Link>
            <Link
              href="/dashboard"
              className={buttonVariants({ variant: "primary", size: "sm" })}
            >
              Dashboard
            </Link>
          </div>
        </footer>
      </main>
    </div>
  );
}

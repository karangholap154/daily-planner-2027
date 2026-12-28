import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft, Lock, ShieldCheck, Sparkles } from "lucide-react";
import { LoginForm } from "@/components/auth/login-form";
import { ThemeToggle } from "@/components/shell/theme-toggle";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to your private Daymark workspace.",
};

const MINI_BLOCKS = [
  { label: "Deep work", left: "12%", width: "32%", top: "top-0" },
  { label: "Review", left: "45%", width: "24%", top: "top-[30px]" },
  { label: "Walk", left: "71%", width: "20%", top: "top-0" },
] as const;

export default function LoginPage() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-background p-4 min-[768px]:p-6">
      <div className="w-full max-w-[420px] min-[768px]:max-w-[820px]">
        {/* Top utility bar outside card — minimal, balanced */}
        <div className="mb-3 flex items-center justify-between px-1">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-[10px] px-2 py-1.5 text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft
              className="h-3.5 w-3.5"
              strokeWidth={1.8}
              aria-hidden="true"
            />
            <span>Overview</span>
          </Link>
          <ThemeToggle />
        </div>

        {/* Compact horizontal split card */}
        <main className="grid grid-cols-1 overflow-hidden rounded-[24px] bg-card min-[768px]:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
          {/* Left / Top signature Daymark hero surface */}
          <aside className="hero-surface flex flex-col justify-between gap-6 bg-hero p-6 text-hero-foreground min-[768px]:p-8">
            <div className="flex items-center justify-between gap-3">
              <Link
                href="/"
                className="flex items-center gap-2.5 text-hero-foreground hover:opacity-90"
              >
                <span
                  className="inline-block h-2.5 w-2.5 rounded-full bg-now"
                  aria-hidden="true"
                />
                <span className="font-display text-[20px] font-bold tracking-[-0.02em]">
                  Daymark
                </span>
              </Link>
              <span className="inline-flex items-center gap-1.5 rounded-[6px] bg-white/12 px-2.5 py-1 text-[11.5px] font-semibold text-hero-foreground">
                <Lock className="h-3 w-3" strokeWidth={2} aria-hidden="true" />
                <span>Private</span>
              </span>
            </div>

            {/* Compact headline + signature day-line anchor */}
            <div className="flex flex-col gap-5">
              <div>
                <h1 className="font-display text-[26px] leading-[1.12] font-bold tracking-[-0.025em] min-[768px]:text-[28px]">
                  A quieter place to run your day.
                </h1>
                <p className="mt-2 max-w-[34ch] text-[13.5px] leading-[1.45] text-hero-muted">
                  Plan today, track habits and finances, and keep reflections
                  strictly yours.
                </p>
              </div>

              {/* Desktop miniature Day Line signature graphic */}
              <div
                aria-hidden="true"
                className="hidden flex-col gap-2 rounded-[14px] bg-white/8 p-3.5 min-[768px]:flex"
              >
                <div className="flex items-center justify-between text-[11px] font-medium text-hero-muted">
                  <span>06:00</span>
                  <span>12:00</span>
                  <span>18:00</span>
                  <span>23:00</span>
                </div>

                <div className="relative h-[54px]">
                  {/* Baseline track */}
                  <div className="absolute inset-x-0 top-1/2 h-[2px] -translate-y-1/2 rounded-full bg-white/20" />

                  {/* Mini event blocks */}
                  {MINI_BLOCKS.map((block) => (
                    <div
                      key={block.label}
                      style={{ left: block.left, width: block.width }}
                      className={`absolute ${block.top} flex h-[24px] items-center justify-between rounded-[7px] bg-hero-event px-2 text-[10.5px] font-semibold text-hero-event-foreground`}
                    >
                      <span className="truncate">{block.label}</span>
                    </div>
                  ))}

                  {/* Buoy-yellow "now" marker */}
                  <div
                    style={{ left: "41%" }}
                    className="absolute inset-y-0 flex flex-col items-center"
                  >
                    <span className="h-2 w-2 rounded-full bg-now" />
                    <span className="w-[2px] flex-1 rounded-full bg-now" />
                  </div>
                </div>
              </div>

              {/* Mobile subtle accent rule mirroring the day line */}
              <div
                aria-hidden="true"
                className="relative flex h-[3px] w-full items-center rounded-full bg-white/20 min-[768px]:hidden"
              >
                <span className="h-[3px] w-2/5 rounded-full bg-hero-event" />
                <span className="ml-2 h-2 w-2 rounded-full bg-now" />
              </div>
            </div>

            {/* Quiet trust row (desktop only so mobile stays compact) */}
            <div className="hidden flex-wrap items-center gap-x-4 gap-y-2 border-t border-white/15 pt-4 text-[12px] text-hero-muted min-[768px]:flex">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck
                  className="h-3.5 w-3.5"
                  strokeWidth={1.8}
                  aria-hidden="true"
                />
                <span>RLS protected</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Sparkles
                  className="h-3.5 w-3.5"
                  strokeWidth={1.8}
                  aria-hidden="true"
                />
                <span>Private journal</span>
              </span>
            </div>
          </aside>

          {/* Right / Bottom calm sign-in panel */}
          <section className="flex flex-col justify-center gap-6 p-6 min-[768px]:p-9">
            <div>
              <h2 className="font-display text-[24px] leading-[1.15] font-bold tracking-[-0.02em] text-foreground">
                Welcome back
              </h2>
              <p className="mt-1 text-[13.5px] leading-[1.45] text-muted-foreground">
                Sign in with your account to open your workspace.
              </p>
            </div>

            <Suspense
              fallback={
                <div className="flex flex-col gap-4" aria-busy="true">
                  <div className="h-[68px] animate-pulse rounded-[12px] bg-border/60" />
                  <div className="h-[68px] animate-pulse rounded-[12px] bg-border/60" />
                  <div className="h-11 animate-pulse rounded-[12px] bg-border/60" />
                </div>
              }
            >
              <LoginForm />
            </Suspense>

            <p className="border-t border-border pt-4 text-[12.5px] leading-[1.45] text-muted-foreground">
              Invite-only workspace. Public registration is disabled.
            </p>
          </section>
        </main>
      </div>
    </div>
  );
}

import { Suspense } from "react";
import { io } from "next/cache";
import type { Metadata } from "next";
import { Download } from "lucide-react";
import {
  Button,
  PageHeader,
  Panel,
  Row,
  Tag,
  buttonVariants,
} from "@/components/daymark";
import { HeaderUtilities } from "@/components/shell/header-utilities";
import { NotificationPrefsForm } from "@/components/settings/notification-prefs-form";
import { ProfileForm } from "@/components/settings/profile-form";
import { signOutAction } from "@/lib/actions/auth";
import {
  getAuthenticatedContext,
  resolveProfileDefaults,
} from "@/lib/dal/auth";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Settings",
};

const CSV_EXPORTS = [
  { module: "tasks", label: "Tasks CSV" },
  { module: "habits", label: "Habits CSV" },
  { module: "goals", label: "Goals CSV" },
  { module: "income", label: "Income CSV" },
  { module: "expenses", label: "Expenses CSV" },
  { module: "career", label: "Career CSV" },
  { module: "learning", label: "Learning CSV" },
  { module: "health", label: "Health CSV" },
] as const;

function SettingsSkeleton() {
  return (
    <div className="flex flex-col gap-[18px]" aria-busy="true">
      <div className="h-[112px] rounded-[24px] bg-hero/85" />
      <div className="mx-auto h-[420px] w-full max-w-[680px] rounded-[20px] bg-card" />
    </div>
  );
}

async function SettingsContent() {
  await io();
  const { userId, email, profile, profileLoadError } =
    await getAuthenticatedContext();
  const prefs = resolveProfileDefaults(profile, email);
  const supabase = await createClient();

  const { data: notifPrefs } = await supabase
    .from("notification_preferences")
    .select(
      "overdue_tasks_enabled, upcoming_deadlines_enabled, upcoming_events_enabled, habit_reminders_enabled, interview_followups_enabled",
    )
    .eq("user_id", userId)
    .maybeSingle();

  return (
    <>
      <PageHeader
        compact
        title="Settings"
        subtitle="Profile, locale defaults, appearance, notifications, and data exports."
        utilities={<HeaderUtilities />}
      />

      <div className="mx-auto flex w-full max-w-[680px] flex-col gap-[18px]">
        <Panel
          title="Profile & preferences"
          meta={profile ? "Synced with Supabase" : "Using defaults"}
        >
          <ProfileForm
            initialValues={{
              display_name: prefs.displayName,
              timezone: prefs.timezone,
              week_start: prefs.weekStart,
              currency: prefs.currency,
              date_format: prefs.dateFormat,
              theme_preference: prefs.themePreference,
            }}
            migrationWarning={profileLoadError}
          />
        </Panel>

        <Panel title="Notifications" meta="In-app only">
          <NotificationPrefsForm
            initialPrefs={{
              overdue_tasks_enabled: notifPrefs?.overdue_tasks_enabled ?? true,
              upcoming_deadlines_enabled:
                notifPrefs?.upcoming_deadlines_enabled ?? true,
              upcoming_events_enabled:
                notifPrefs?.upcoming_events_enabled ?? true,
              habit_reminders_enabled:
                notifPrefs?.habit_reminders_enabled ?? true,
              interview_followups_enabled:
                notifPrefs?.interview_followups_enabled ?? true,
            }}
          />
        </Panel>

        <Panel title="Data & backup" meta="User-scoped exports">
          <p className="max-w-[65ch] text-[13.5px] leading-[1.5] text-muted-foreground">
            Download your own Daymark records at any time. User-initiated exports are a personal copy and not a substitute for platform database backups.
          </p>

          <div className="pt-1">
            <a
              href="/api/export?format=json"
              className={buttonVariants({ variant: "primary" })}
            >
              <Download className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              <span>Export full JSON archive</span>
            </a>
          </div>

          <div className="grid grid-cols-2 gap-2 border-t border-border pt-3 min-[560px]:grid-cols-4">
            {CSV_EXPORTS.map((item) => (
              <a
                key={item.module}
                href={`/api/export?format=csv&module=${item.module}`}
                className={buttonVariants({ variant: "secondary", size: "sm" })}
              >
                {item.label}
              </a>
            ))}
          </div>
        </Panel>

        <Panel title="Account & session" meta="Private access">
          <div className="flex flex-col">
            <Row
              first
              title="Email"
              note={email || "No email on account"}
              trailing={<Tag variant="ok">Signed in</Tag>}
            />
            <Row
              title="Account ID"
              note="Scoped via Row Level Security (RLS)"
              trailing={
                <span className="font-mono text-[12px] text-muted-foreground">
                  {userId.slice(0, 8)}…
                </span>
              }
            />
          </div>

          <form action={signOutAction} className="pt-2">
            <Button type="submit" variant="destructive">
              Sign out
            </Button>
          </form>
        </Panel>
      </div>
    </>
  );
}

export default function SettingsPage() {
  return (
    <Suspense fallback={<SettingsSkeleton />}>
      <SettingsContent />
    </Suspense>
  );
}

import { Suspense } from "react";
import type { Metadata } from "next";
import { Button, PageHeader, Panel, Row, Tag } from "@/components/daymark";
import { HeaderUtilities } from "@/components/shell/header-utilities";
import { ProfileForm } from "@/components/settings/profile-form";
import { signOutAction } from "@/lib/actions/auth";
import {
  getAuthenticatedContext,
  resolveProfileDefaults,
} from "@/lib/dal/auth";

export const metadata: Metadata = {
  title: "Settings",
};

function SettingsSkeleton() {
  return (
    <div className="flex flex-col gap-[18px]" aria-busy="true">
      <div className="h-[112px] rounded-[24px] bg-hero/85" />
      <div className="mx-auto h-[420px] w-full max-w-[680px] rounded-[20px] bg-card" />
    </div>
  );
}

async function SettingsContent() {
  const { userId, email, profile, profileLoadError } =
    await getAuthenticatedContext();
  const prefs = resolveProfileDefaults(profile, email);

  return (
    <>
      <PageHeader
        compact
        title="Settings"
        subtitle="Profile, locale defaults, appearance, and account access."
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

        <Panel title="Data & backup" meta="Phase 11">
          <p className="max-w-[65ch] text-[14px] leading-[1.45] text-muted-foreground">
            CSV and full JSON user-scoped exports will be added in Phase 11. Export is a user-initiated backup and not a substitute for platform database backups.
          </p>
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

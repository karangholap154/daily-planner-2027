import { Suspense } from "react";
import { io } from "next/cache";
import type { Metadata } from "next";
import { JournalWorkspace } from "@/components/journal/journal-workspace";
import {
  getAuthenticatedContext,
  resolveProfileDefaults,
} from "@/lib/dal/auth";
import { getPrivateJournalEntries } from "@/lib/dal/journal";
import { getTodayIsoInTimezone } from "@/lib/planning/rules";

export const metadata: Metadata = {
  title: "Journal",
};

function JournalSkeleton() {
  return (
    <div className="flex flex-col gap-[18px]" aria-busy="true">
      <div className="h-[112px] rounded-[24px] bg-hero/85" />
      <div className="h-[340px] rounded-[20px] bg-card" />
    </div>
  );
}

async function JournalContent() {
  await io();
  const [{ email, profile }, journalData] = await Promise.all([
    getAuthenticatedContext(),
    getPrivateJournalEntries(),
  ]);
  const prefs = resolveProfileDefaults(profile, email);
  const todayIso = getTodayIsoInTimezone(new Date(), prefs.timezone);

  return (
    <JournalWorkspace
      entries={journalData.entries}
      todayIso={todayIso}
      weekStart={prefs.weekStart}
      loadError={journalData.loadError}
    />
  );
}

export default function JournalPage() {
  return (
    <Suspense fallback={<JournalSkeleton />}>
      <JournalContent />
    </Suspense>
  );
}

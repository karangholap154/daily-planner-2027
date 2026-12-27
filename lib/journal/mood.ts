import type { JournalMood } from "@/lib/supabase/database.types";

export const MOOD_LABELS: Record<JournalMood, string> = {
  great: "Great",
  good: "Good",
  okay: "Okay",
  low: "Low",
  rough: "Rough",
};

export interface MoodAggregate {
  totalWithMood: number;
  counts: Record<JournalMood, number>;
}

/**
 * Pure aggregate mood counter for Weekly Review (zero journal prose exposed).
 */
export function aggregateMoodCounts(
  entries: Array<{ entry_date: string; mood: JournalMood | null }>,
  startIso?: string,
  endIso?: string,
): MoodAggregate {
  const counts: Record<JournalMood, number> = {
    great: 0,
    good: 0,
    okay: 0,
    low: 0,
    rough: 0,
  };
  let totalWithMood = 0;

  for (const entry of entries) {
    if (startIso && entry.entry_date < startIso) continue;
    if (endIso && entry.entry_date > endIso) continue;
    if (!entry.mood) continue;
    counts[entry.mood] += 1;
    totalWithMood += 1;
  }

  return { totalWithMood, counts };
}

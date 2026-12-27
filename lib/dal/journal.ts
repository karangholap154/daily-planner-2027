import "server-only";
import { createClient } from "@/lib/supabase/server";
import { getAuthenticatedUser } from "@/lib/dal/auth";
import type {
  JournalEntryRow,
  JournalMood,
} from "@/lib/supabase/database.types";

export interface JournalPageData {
  entries: JournalEntryRow[];
  loadError: string | null;
}

/**
 * Full journal entries — STRICTLY for /journal route only (PRD §5.11).
 * Never import this into Dashboard, Global Search, or Weekly Review.
 */
export async function getPrivateJournalEntries(): Promise<JournalPageData> {
  const user = await getAuthenticatedUser();
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("journal_entries")
    .select(
      "id, user_id, entry_date, mood, reflection_text, accomplishments, improvement, gratitude, created_at, updated_at",
    )
    .eq("user_id", user.id)
    .order("entry_date", { ascending: false });

  if (error) {
    return {
      entries: [],
      loadError:
        error.code === "PGRST205" || error.code === "42P01"
          ? "Phase 9 table has not been created yet. Run supabase/migrations/20261227000009_phase9_journal.sql in your Supabase SQL Editor."
          : "We could not load your journal entries right now. Try again.",
    };
  }

  return { entries: data ?? [], loadError: null };
}

/**
 * Metadata-only mood rows for Weekly Review aggregation.
 * Intentionally excludes ALL journal prose columns.
 */
export async function getJournalMoodsOnly(
  startIso?: string,
  endIso?: string,
): Promise<Array<{ entry_date: string; mood: JournalMood | null }>> {
  const user = await getAuthenticatedUser();
  const supabase = await createClient();

  let query = supabase
    .from("journal_entries")
    .select("entry_date, mood")
    .eq("user_id", user.id)
    .order("entry_date", { ascending: true });

  if (startIso) query = query.gte("entry_date", startIso);
  if (endIso) query = query.lte("entry_date", endIso);

  const { data } = await query;
  return data ?? [];
}

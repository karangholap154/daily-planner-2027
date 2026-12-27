"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import {
  journalEntrySchema,
  type JournalEntryInput,
} from "@/lib/validation/journal";

export interface JournalActionResult {
  ok: boolean;
  message: string;
}

function mapError(error: { code?: string; message?: string }): string {
  if (error.code === "PGRST205" || error.code === "42P01") {
    return "Run supabase/migrations/20261227000009_phase9_journal.sql in your Supabase SQL Editor first.";
  }
  return error.message || "Could not save your journal entry. Try again.";
}

async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  return { supabase, user: error || !user ? null : user };
}

export async function saveJournalEntryAction(
  raw: JournalEntryInput,
): Promise<JournalActionResult> {
  const parsed = journalEntrySchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Check your journal entry.",
    };
  }

  const { supabase, user } = await requireUser();
  if (!user) return { ok: false, message: "Your session expired. Sign in again." };

  const d = parsed.data;
  const { error } = await supabase.from("journal_entries").upsert(
    {
      user_id: user.id,
      entry_date: d.entry_date,
      mood: d.mood,
      reflection_text: d.reflection_text,
      accomplishments: d.accomplishments,
      improvement: d.improvement,
      gratitude: d.gratitude,
    },
    { onConflict: "user_id,entry_date" },
  );

  if (error) return { ok: false, message: mapError(error) };

  revalidatePath("/journal");
  return { ok: true, message: "Journal entry saved" };
}

export async function deleteJournalEntryAction(
  entryId: string,
): Promise<JournalActionResult> {
  const { supabase, user } = await requireUser();
  if (!user) return { ok: false, message: "Your session expired. Sign in again." };

  const { error } = await supabase
    .from("journal_entries")
    .delete()
    .eq("id", entryId)
    .eq("user_id", user.id);

  if (error) return { ok: false, message: mapError(error) };

  revalidatePath("/journal");
  return { ok: true, message: "Journal entry deleted" };
}

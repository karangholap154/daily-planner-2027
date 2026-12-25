"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import {
  habitFormSchema,
  habitLogSchema,
  type HabitFormInput,
} from "@/lib/validation/habits";
import type { HabitLogStatus } from "@/lib/supabase/database.types";

export interface HabitActionResult {
  ok: boolean;
  message: string;
  id?: string;
}

function mapError(error: { code?: string; message?: string }): string {
  if (error.code === "PGRST205" || error.code === "42P01") {
    return "Run supabase/migrations/20261225000003_phase3_habits_goals.sql in your Supabase SQL Editor first.";
  }
  return error.message || "Could not complete this action. Try again.";
}

async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  return { supabase, user: error || !user ? null : user };
}

function revalidateHabits() {
  revalidatePath("/habits");
  revalidatePath("/goals");
  revalidatePath("/dashboard");
}

export async function createHabitAction(
  raw: HabitFormInput,
): Promise<HabitActionResult> {
  const parsed = habitFormSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Check habit fields.",
    };
  }

  const { supabase, user } = await requireUser();
  if (!user) return { ok: false, message: "Your session expired. Sign in again." };

  const d = parsed.data;
  const { data, error } = await supabase
    .from("habits")
    .insert({
      user_id: user.id,
      name: d.name,
      description: d.description,
      category: d.category,
      frequency: d.frequency,
      weekdays: d.frequency === "weekdays" ? d.weekdays ?? null : null,
      start_date: d.start_date,
      end_date: d.end_date,
    })
    .select("id")
    .single();

  if (error || !data) {
    return {
      ok: false,
      message: mapError(error ?? { message: "Could not create habit." }),
    };
  }

  revalidateHabits();
  return { ok: true, id: data.id, message: "Habit added" };
}

export async function updateHabitAction(
  habitId: string,
  raw: HabitFormInput,
): Promise<HabitActionResult> {
  const parsed = habitFormSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Check habit fields.",
    };
  }

  const { supabase, user } = await requireUser();
  if (!user) return { ok: false, message: "Your session expired. Sign in again." };

  const d = parsed.data;
  const { error } = await supabase
    .from("habits")
    .update({
      name: d.name,
      description: d.description,
      category: d.category,
      frequency: d.frequency,
      weekdays: d.frequency === "weekdays" ? d.weekdays ?? null : null,
      start_date: d.start_date,
      end_date: d.end_date,
    })
    .eq("id", habitId)
    .eq("user_id", user.id);

  if (error) return { ok: false, message: mapError(error) };

  revalidateHabits();
  return { ok: true, id: habitId, message: "Habit updated" };
}

export async function setHabitArchivedAction(
  habitId: string,
  isArchived: boolean,
): Promise<HabitActionResult> {
  const { supabase, user } = await requireUser();
  if (!user) return { ok: false, message: "Your session expired. Sign in again." };

  const { error } = await supabase
    .from("habits")
    .update({ is_archived: isArchived })
    .eq("id", habitId)
    .eq("user_id", user.id);

  if (error) return { ok: false, message: mapError(error) };

  revalidateHabits();
  return {
    ok: true,
    id: habitId,
    message: isArchived ? "Habit archived" : "Habit restored",
  };
}

export async function deleteHabitAction(
  habitId: string,
): Promise<HabitActionResult> {
  const { supabase, user } = await requireUser();
  if (!user) return { ok: false, message: "Your session expired. Sign in again." };

  const { error } = await supabase
    .from("habits")
    .delete()
    .eq("id", habitId)
    .eq("user_id", user.id);

  if (error) return { ok: false, message: mapError(error) };

  revalidateHabits();
  return { ok: true, message: "Habit deleted" };
}

export async function setHabitLogAction(
  habitId: string,
  logDate: string,
  status: HabitLogStatus | null,
): Promise<HabitActionResult> {
  const parsed = habitLogSchema.safeParse({
    habit_id: habitId,
    log_date: logDate,
    status,
  });
  if (!parsed.success) {
    return { ok: false, message: "Invalid habit log input." };
  }

  const { supabase, user } = await requireUser();
  if (!user) return { ok: false, message: "Your session expired. Sign in again." };

  if (parsed.data.status === null) {
    const { error } = await supabase
      .from("habit_logs")
      .delete()
      .eq("habit_id", parsed.data.habit_id)
      .eq("log_date", parsed.data.log_date)
      .eq("user_id", user.id);

    if (error) return { ok: false, message: mapError(error) };

    revalidateHabits();
    return { ok: true, message: "Log cleared" };
  }

  const { error } = await supabase.from("habit_logs").upsert(
    {
      user_id: user.id,
      habit_id: parsed.data.habit_id,
      log_date: parsed.data.log_date,
      status: parsed.data.status,
    },
    { onConflict: "habit_id,log_date" },
  );

  if (error) return { ok: false, message: mapError(error) };

  revalidateHabits();
  return {
    ok: true,
    message:
      parsed.data.status === "completed" ? "Habit completed" : "Day skipped",
  };
}

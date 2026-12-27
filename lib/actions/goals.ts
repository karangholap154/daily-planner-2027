"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { GoalLinkEntityType } from "@/lib/supabase/database.types";
import {
  goalFormSchema,
  goalLinkSchema,
  milestoneFormSchema,
  type GoalFormInput,
} from "@/lib/validation/goals";

export interface GoalActionResult {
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

function revalidateGoals() {
  revalidatePath("/goals");
  revalidatePath("/dashboard");
}

export async function createGoalAction(
  raw: GoalFormInput,
): Promise<GoalActionResult> {
  const parsed = goalFormSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Check goal fields.",
    };
  }

  const { supabase, user } = await requireUser();
  if (!user) return { ok: false, message: "Your session expired. Sign in again." };

  const d = parsed.data;
  const { data, error } = await supabase
    .from("goals")
    .insert({
      user_id: user.id,
      title: d.title,
      description: d.description,
      category: d.category,
      start_date: d.start_date,
      target_date: d.target_date,
      status: d.status,
      progress_mode: d.progress_mode,
      manual_progress: d.manual_progress,
      completed_at: d.status === "completed" ? new Date().toISOString() : null,
    })
    .select("id")
    .single();

  if (error || !data) {
    return {
      ok: false,
      message: mapError(error ?? { message: "Could not create goal." }),
    };
  }

  revalidateGoals();
  return { ok: true, id: data.id, message: "Goal added" };
}

export async function updateGoalAction(
  goalId: string,
  raw: GoalFormInput,
): Promise<GoalActionResult> {
  const parsed = goalFormSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Check goal fields.",
    };
  }

  const { supabase, user } = await requireUser();
  if (!user) return { ok: false, message: "Your session expired. Sign in again." };

  const d = parsed.data;
  const { error } = await supabase
    .from("goals")
    .update({
      title: d.title,
      description: d.description,
      category: d.category,
      start_date: d.start_date,
      target_date: d.target_date,
      status: d.status,
      progress_mode: d.progress_mode,
      manual_progress: d.manual_progress,
      completed_at: d.status === "completed" ? new Date().toISOString() : null,
    })
    .eq("id", goalId)
    .eq("user_id", user.id);

  if (error) return { ok: false, message: mapError(error) };

  revalidateGoals();
  return { ok: true, id: goalId, message: "Goal updated" };
}

export async function deleteGoalAction(
  goalId: string,
): Promise<GoalActionResult> {
  const { supabase, user } = await requireUser();
  if (!user) return { ok: false, message: "Your session expired. Sign in again." };

  const { error } = await supabase
    .from("goals")
    .delete()
    .eq("id", goalId)
    .eq("user_id", user.id);

  if (error) return { ok: false, message: mapError(error) };

  revalidateGoals();
  return { ok: true, message: "Goal deleted" };
}

export async function createMilestoneAction(raw: {
  goal_id: string;
  title: string;
  target_date?: string;
  sort_order: number;
}): Promise<GoalActionResult> {
  const parsed = milestoneFormSchema.safeParse({
    goal_id: raw.goal_id,
    title: raw.title,
    target_date: raw.target_date ?? "",
  });
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Check milestone fields.",
    };
  }

  const { supabase, user } = await requireUser();
  if (!user) return { ok: false, message: "Your session expired. Sign in again." };

  const { data, error } = await supabase
    .from("goal_milestones")
    .insert({
      user_id: user.id,
      goal_id: parsed.data.goal_id,
      title: parsed.data.title,
      target_date: parsed.data.target_date,
      sort_order: raw.sort_order,
    })
    .select("id")
    .single();

  if (error || !data) {
    return {
      ok: false,
      message: mapError(error ?? { message: "Could not add milestone." }),
    };
  }

  revalidateGoals();
  return { ok: true, id: data.id, message: "Milestone added" };
}

export async function toggleMilestoneAction(
  milestoneId: string,
  isCompleted: boolean,
): Promise<GoalActionResult> {
  const { supabase, user } = await requireUser();
  if (!user) return { ok: false, message: "Your session expired. Sign in again." };

  const { error } = await supabase
    .from("goal_milestones")
    .update({
      is_completed: isCompleted,
      completed_at: isCompleted ? new Date().toISOString() : null,
    })
    .eq("id", milestoneId)
    .eq("user_id", user.id);

  if (error) return { ok: false, message: mapError(error) };

  revalidateGoals();
  return {
    ok: true,
    id: milestoneId,
    message: isCompleted ? "Milestone completed" : "Milestone reopened",
  };
}

export async function deleteMilestoneAction(
  milestoneId: string,
): Promise<GoalActionResult> {
  const { supabase, user } = await requireUser();
  if (!user) return { ok: false, message: "Your session expired. Sign in again." };

  const { error } = await supabase
    .from("goal_milestones")
    .delete()
    .eq("id", milestoneId)
    .eq("user_id", user.id);

  if (error) return { ok: false, message: mapError(error) };

  revalidateGoals();
  return { ok: true, message: "Milestone removed" };
}

export async function addGoalLinkAction(raw: {
  goal_id: string;
  entity_type: GoalLinkEntityType;
  entity_id: string;
}): Promise<GoalActionResult> {
  const parsed = goalLinkSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, message: "Choose a valid record to link." };
  }

  const { supabase, user } = await requireUser();
  if (!user) return { ok: false, message: "Your session expired. Sign in again." };

  // Verify the linked record belongs to the current authenticated user
  if (parsed.data.entity_type === "task") {
    const { data } = await supabase
      .from("tasks")
      .select("id")
      .eq("id", parsed.data.entity_id)
      .eq("user_id", user.id)
      .maybeSingle();
    if (!data) return { ok: false, message: "Task not found." };
  } else if (parsed.data.entity_type === "habit") {
    const { data } = await supabase
      .from("habits")
      .select("id")
      .eq("id", parsed.data.entity_id)
      .eq("user_id", user.id)
      .maybeSingle();
    if (!data) return { ok: false, message: "Habit not found." };
  } else {
    const { data } = await supabase
      .from("technologies")
      .select("id")
      .eq("id", parsed.data.entity_id)
      .eq("user_id", user.id)
      .maybeSingle();
    if (!data) return { ok: false, message: "Technology not found." };
  }

  const { error } = await supabase.from("goal_links").insert({
    user_id: user.id,
    goal_id: parsed.data.goal_id,
    entity_type: parsed.data.entity_type,
    entity_id: parsed.data.entity_id,
  });

  if (error) {
    if (error.code === "23505") {
      return { ok: false, message: "That record is already linked to this goal." };
    }
    return { ok: false, message: mapError(error) };
  }

  revalidateGoals();
  return { ok: true, message: "Link added" };
}

export async function removeGoalLinkAction(
  linkId: string,
): Promise<GoalActionResult> {
  const { supabase, user } = await requireUser();
  if (!user) return { ok: false, message: "Your session expired. Sign in again." };

  const { error } = await supabase
    .from("goal_links")
    .delete()
    .eq("id", linkId)
    .eq("user_id", user.id);

  if (error) return { ok: false, message: mapError(error) };

  revalidateGoals();
  return { ok: true, message: "Link removed" };
}

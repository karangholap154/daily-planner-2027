"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { TaskStatus } from "@/lib/supabase/database.types";
import {
  occurrenceUpdateSchema,
  subtaskTitleSchema,
  taskFormSchema,
  type TaskFormInput,
} from "@/lib/validation/planning";

export interface PlanningActionResult {
  ok: boolean;
  message: string;
  id?: string;
}

function mapSupabaseError(error: { code?: string; message?: string }): string {
  if (error.code === "PGRST205" || error.code === "42P01") {
    return "Run supabase/migrations/20261225000002_phase2_planning.sql in your Supabase SQL Editor first.";
  }
  return error.message || "Could not complete this action. Try again.";
}

async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return { supabase, user: null };
  }
  return { supabase, user };
}

function revalidatePlanning() {
  revalidatePath("/tasks");
  revalidatePath("/calendar");
  revalidatePath("/dashboard");
}

export async function createTaskAction(
  raw: TaskFormInput,
): Promise<PlanningActionResult> {
  const parsed = taskFormSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Check the task fields.",
    };
  }

  const { supabase, user } = await requireUser();
  if (!user) {
    return { ok: false, message: "Your session expired. Sign in again." };
  }

  const data = parsed.data;
  const completedAt =
    data.status === "completed" ? new Date().toISOString() : null;

  const { data: created, error } = await supabase
    .from("tasks")
    .insert({
      user_id: user.id,
      title: data.title,
      description: data.description,
      category: data.category,
      priority: data.priority,
      status: data.status,
      start_date: data.start_date,
      due_date: data.due_date,
      start_time: data.start_time,
      end_time: data.end_time,
      completed_at: completedAt,
    })
    .select("id")
    .single();

  if (error || !created) {
    return {
      ok: false,
      message: mapSupabaseError(error ?? { message: "Could not create task." }),
    };
  }

  if (data.recurrence) {
    const { error: recError } = await supabase.from("task_recurrence").insert({
      user_id: user.id,
      task_id: created.id,
      frequency: data.recurrence.frequency,
      interval_count: data.recurrence.interval_count,
      weekdays:
        data.recurrence.frequency === "weekly" &&
        data.recurrence.weekdays &&
        data.recurrence.weekdays.length > 0
          ? data.recurrence.weekdays
          : null,
      start_date: data.recurrence.start_date,
      end_date: data.recurrence.end_date ?? null,
      is_active: true,
    });

    if (recError) {
      return {
        ok: false,
        id: created.id,
        message: "Task created, but recurrence rule could not be saved.",
      };
    }
  }

  revalidatePlanning();
  return { ok: true, id: created.id, message: "Task added" };
}

export async function updateTaskAction(
  taskId: string,
  raw: TaskFormInput,
): Promise<PlanningActionResult> {
  const parsed = taskFormSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Check the task fields.",
    };
  }

  const { supabase, user } = await requireUser();
  if (!user) {
    return { ok: false, message: "Your session expired. Sign in again." };
  }

  const data = parsed.data;
  const completedAt =
    data.status === "completed" ? new Date().toISOString() : null;

  const { error } = await supabase
    .from("tasks")
    .update({
      title: data.title,
      description: data.description,
      category: data.category,
      priority: data.priority,
      status: data.status,
      start_date: data.start_date,
      due_date: data.due_date,
      start_time: data.start_time,
      end_time: data.end_time,
      completed_at: completedAt,
    })
    .eq("id", taskId)
    .eq("user_id", user.id);

  if (error) {
    return { ok: false, message: mapSupabaseError(error) };
  }

  if (data.recurrence) {
    const { error: recError } = await supabase.from("task_recurrence").upsert(
      {
        user_id: user.id,
        task_id: taskId,
        frequency: data.recurrence.frequency,
        interval_count: data.recurrence.interval_count,
        weekdays:
          data.recurrence.frequency === "weekly" &&
          data.recurrence.weekdays &&
          data.recurrence.weekdays.length > 0
            ? data.recurrence.weekdays
            : null,
        start_date: data.recurrence.start_date,
        end_date: data.recurrence.end_date ?? null,
        is_active: true,
      },
      { onConflict: "task_id" },
    );

    if (recError) {
      return { ok: false, message: mapSupabaseError(recError) };
    }
  } else if (data.recurrence === null) {
    await supabase
      .from("task_recurrence")
      .delete()
      .eq("task_id", taskId)
      .eq("user_id", user.id);
  }

  revalidatePlanning();
  return { ok: true, id: taskId, message: "Task updated" };
}

export async function setTaskStatusAction(
  taskId: string,
  status: TaskStatus,
): Promise<PlanningActionResult> {
  const { supabase, user } = await requireUser();
  if (!user) {
    return { ok: false, message: "Your session expired. Sign in again." };
  }

  const { error } = await supabase
    .from("tasks")
    .update({
      status,
      completed_at: status === "completed" ? new Date().toISOString() : null,
    })
    .eq("id", taskId)
    .eq("user_id", user.id);

  if (error) {
    return { ok: false, message: mapSupabaseError(error) };
  }

  revalidatePlanning();
  const label =
    status === "completed"
      ? "Task completed"
      : status === "cancelled"
        ? "Task cancelled"
        : "Task reopened";
  return { ok: true, id: taskId, message: label };
}

export async function deleteTaskAction(
  taskId: string,
): Promise<PlanningActionResult> {
  const { supabase, user } = await requireUser();
  if (!user) {
    return { ok: false, message: "Your session expired. Sign in again." };
  }

  const { error } = await supabase
    .from("tasks")
    .delete()
    .eq("id", taskId)
    .eq("user_id", user.id);

  if (error) {
    return { ok: false, message: mapSupabaseError(error) };
  }

  revalidatePlanning();
  return { ok: true, message: "Task deleted" };
}

export async function createSubtaskAction(
  taskId: string,
  rawTitle: string,
  sortOrder: number,
): Promise<PlanningActionResult> {
  const parsed = subtaskTitleSchema.safeParse(rawTitle);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Enter a subtask title.",
    };
  }

  const { supabase, user } = await requireUser();
  if (!user) {
    return { ok: false, message: "Your session expired. Sign in again." };
  }

  const { data, error } = await supabase
    .from("subtasks")
    .insert({
      user_id: user.id,
      task_id: taskId,
      title: parsed.data,
      sort_order: sortOrder,
    })
    .select("id")
    .single();

  if (error || !data) {
    return {
      ok: false,
      message: mapSupabaseError(error ?? { message: "Could not add subtask." }),
    };
  }

  revalidatePlanning();
  return { ok: true, id: data.id, message: "Subtask added" };
}

export async function toggleSubtaskAction(
  subtaskId: string,
  isCompleted: boolean,
): Promise<PlanningActionResult> {
  const { supabase, user } = await requireUser();
  if (!user) {
    return { ok: false, message: "Your session expired. Sign in again." };
  }

  // Note: intentionally does NOT auto-complete the parent task (PRD §5.3).
  const { error } = await supabase
    .from("subtasks")
    .update({
      is_completed: isCompleted,
      completed_at: isCompleted ? new Date().toISOString() : null,
    })
    .eq("id", subtaskId)
    .eq("user_id", user.id);

  if (error) {
    return { ok: false, message: mapSupabaseError(error) };
  }

  revalidatePlanning();
  return {
    ok: true,
    id: subtaskId,
    message: isCompleted ? "Subtask completed" : "Subtask reopened",
  };
}

export async function deleteSubtaskAction(
  subtaskId: string,
): Promise<PlanningActionResult> {
  const { supabase, user } = await requireUser();
  if (!user) {
    return { ok: false, message: "Your session expired. Sign in again." };
  }

  const { error } = await supabase
    .from("subtasks")
    .delete()
    .eq("id", subtaskId)
    .eq("user_id", user.id);

  if (error) {
    return { ok: false, message: mapSupabaseError(error) };
  }

  revalidatePlanning();
  return { ok: true, message: "Subtask removed" };
}

export async function upsertTaskOccurrenceAction(raw: {
  task_id: string;
  occurrence_date: string;
  status: TaskStatus;
  override_title?: string | null;
  override_notes?: string | null;
}): Promise<PlanningActionResult> {
  const parsed = occurrenceUpdateSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Check occurrence fields.",
    };
  }

  const { supabase, user } = await requireUser();
  if (!user) {
    return { ok: false, message: "Your session expired. Sign in again." };
  }

  const { error } = await supabase.from("task_occurrences").upsert(
    {
      user_id: user.id,
      task_id: parsed.data.task_id,
      occurrence_date: parsed.data.occurrence_date,
      status: parsed.data.status,
      override_title: parsed.data.override_title ?? null,
      override_notes: parsed.data.override_notes ?? null,
      completed_at:
        parsed.data.status === "completed" ? new Date().toISOString() : null,
    },
    { onConflict: "task_id,occurrence_date" },
  );

  if (error) {
    return { ok: false, message: mapSupabaseError(error) };
  }

  revalidatePlanning();
  return { ok: true, message: "Occurrence updated" };
}

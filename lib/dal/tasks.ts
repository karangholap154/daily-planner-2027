import "server-only";
import { createClient } from "@/lib/supabase/server";
import { getAuthenticatedUser } from "@/lib/dal/auth";
import type {
  SubtaskRow,
  TaskOccurrenceRow,
  TaskRecurrenceRow,
  TaskWithRelations,
} from "@/lib/supabase/database.types";

export interface TasksPageData {
  tasks: TaskWithRelations[];
  loadError: string | null;
}

export async function getTasksWithRelations(): Promise<TasksPageData> {
  const user = await getAuthenticatedUser();
  const supabase = await createClient();

  const { data: taskRows, error: tasksError } = await supabase
    .from("tasks")
    .select(
      "id, user_id, title, description, category, priority, status, start_date, due_date, start_time, end_time, completed_at, created_at, updated_at",
    )
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (tasksError) {
    return {
      tasks: [],
      loadError:
        tasksError.code === "PGRST205" || tasksError.code === "42P01"
          ? "Phase 2 tables have not been created yet. Run supabase/migrations/20261225000002_phase2_planning.sql in your Supabase SQL Editor."
          : "We could not load your tasks right now. Try again.",
    };
  }

  if (!taskRows || taskRows.length === 0) {
    return { tasks: [], loadError: null };
  }

  const taskIds = taskRows.map((row) => row.id);

  const [subtasksRes, recurrenceRes, occurrencesRes] = await Promise.all([
    supabase
      .from("subtasks")
      .select(
        "id, user_id, task_id, title, is_completed, completed_at, sort_order, created_at, updated_at",
      )
      .in("task_id", taskIds)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true }),
    supabase
      .from("task_recurrence")
      .select(
        "id, user_id, task_id, frequency, interval_count, weekdays, start_date, end_date, is_active, created_at, updated_at",
      )
      .in("task_id", taskIds),
    supabase
      .from("task_occurrences")
      .select(
        "id, user_id, task_id, occurrence_date, override_title, override_notes, override_due_date, status, completed_at, created_at, updated_at",
      )
      .in("task_id", taskIds)
      .order("occurrence_date", { ascending: false }),
  ]);

  const subtasksByTask = new Map<string, SubtaskRow[]>();
  for (const row of subtasksRes.data ?? []) {
    const list = subtasksByTask.get(row.task_id) ?? [];
    list.push(row);
    subtasksByTask.set(row.task_id, list);
  }

  const recurrenceByTask = new Map<string, TaskRecurrenceRow>();
  for (const row of recurrenceRes.data ?? []) {
    recurrenceByTask.set(row.task_id, row);
  }

  const occurrencesByTask = new Map<string, TaskOccurrenceRow[]>();
  for (const row of occurrencesRes.data ?? []) {
    const list = occurrencesByTask.get(row.task_id) ?? [];
    list.push(row);
    occurrencesByTask.set(row.task_id, list);
  }

  const tasks: TaskWithRelations[] = taskRows.map((task) => ({
    ...task,
    subtasks: subtasksByTask.get(task.id) ?? [],
    recurrence: recurrenceByTask.get(task.id) ?? null,
    occurrences: occurrencesByTask.get(task.id) ?? [],
  }));

  return { tasks, loadError: null };
}

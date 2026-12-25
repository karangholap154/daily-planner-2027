import "server-only";
import { createClient } from "@/lib/supabase/server";
import { getAuthenticatedUser } from "@/lib/dal/auth";
import { getTasksWithRelations } from "@/lib/dal/tasks";
import type {
  CalendarEventRow,
  TaskWithRelations,
  TimeBlockRow,
} from "@/lib/supabase/database.types";

export interface PlanningBundle {
  events: CalendarEventRow[];
  timeBlocks: TimeBlockRow[];
  tasks: TaskWithRelations[];
  loadError: string | null;
}

export async function getPlanningBundle(): Promise<PlanningBundle> {
  const user = await getAuthenticatedUser();
  const supabase = await createClient();

  const [eventsRes, blocksRes, tasksRes] = await Promise.all([
    supabase
      .from("calendar_events")
      .select(
        "id, user_id, title, description, start_date, end_date, is_all_day, start_time, end_time, created_at, updated_at",
      )
      .eq("user_id", user.id)
      .order("start_date", { ascending: true }),
    supabase
      .from("time_blocks")
      .select(
        "id, user_id, title, block_date, start_time, end_time, task_id, notes, created_at, updated_at",
      )
      .eq("user_id", user.id)
      .order("block_date", { ascending: true })
      .order("start_time", { ascending: true }),
    getTasksWithRelations(),
  ]);

  const tableError = eventsRes.error ?? blocksRes.error;
  let loadError = tasksRes.loadError;

  if (tableError) {
    loadError =
      tableError.code === "PGRST205" || tableError.code === "42P01"
        ? "Phase 2 tables have not been created yet. Run supabase/migrations/20261225000002_phase2_planning.sql in your Supabase SQL Editor."
        : "We could not load calendar data right now. Try again.";
  }

  return {
    events: eventsRes.data ?? [],
    timeBlocks: blocksRes.data ?? [],
    tasks: tasksRes.tasks,
    loadError,
  };
}

import "server-only";
import { createClient } from "@/lib/supabase/server";
import { getAuthenticatedUser } from "@/lib/dal/auth";
import type {
  HabitLogRow,
  HabitWithLogs,
} from "@/lib/supabase/database.types";

export interface HabitsPageData {
  habits: HabitWithLogs[];
  loadError: string | null;
}

export async function getHabitsWithLogs(): Promise<HabitsPageData> {
  const user = await getAuthenticatedUser();
  const supabase = await createClient();

  const { data: habits, error } = await supabase
    .from("habits")
    .select(
      "id, user_id, name, description, category, frequency, weekdays, start_date, end_date, is_archived, goal_id, created_at, updated_at",
    )
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (error) {
    return {
      habits: [],
      loadError:
        error.code === "PGRST205" || error.code === "42P01"
          ? "Phase 3 tables have not been created yet. Run supabase/migrations/20261225000003_phase3_habits_goals.sql in your Supabase SQL Editor."
          : "We could not load your habits right now. Try again.",
    };
  }

  if (!habits || habits.length === 0) {
    return { habits: [], loadError: null };
  }

  const habitIds = habits.map((h) => h.id);
  const { data: logs } = await supabase
    .from("habit_logs")
    .select("id, user_id, habit_id, log_date, status, created_at, updated_at")
    .in("habit_id", habitIds)
    .order("log_date", { ascending: false });

  const logsByHabit = new Map<string, HabitLogRow[]>();
  for (const log of logs ?? []) {
    const list = logsByHabit.get(log.habit_id) ?? [];
    list.push(log);
    logsByHabit.set(log.habit_id, list);
  }

  return {
    habits: habits.map((habit) => ({
      ...habit,
      logs: logsByHabit.get(habit.id) ?? [],
    })),
    loadError: null,
  };
}

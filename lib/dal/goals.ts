import "server-only";
import { createClient } from "@/lib/supabase/server";
import { getAuthenticatedUser } from "@/lib/dal/auth";
import type {
  GoalLinkRow,
  GoalMilestoneRow,
  GoalWithRelations,
} from "@/lib/supabase/database.types";

export interface LinkableItem {
  id: string;
  label: string;
  subtitle: string;
}

export interface GoalsPageData {
  goals: GoalWithRelations[];
  tasks: LinkableItem[];
  habits: LinkableItem[];
  technologies: LinkableItem[];
  loadError: string | null;
}

export async function getGoalsWithRelations(): Promise<GoalsPageData> {
  const user = await getAuthenticatedUser();
  const supabase = await createClient();

  const [goalsRes, tasksRes, habitsRes, techsRes] = await Promise.all([
    supabase
      .from("goals")
      .select(
        "id, user_id, title, description, category, start_date, target_date, status, progress_mode, manual_progress, completed_at, created_at, updated_at",
      )
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("tasks")
      .select("id, title, category, status")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("habits")
      .select("id, name, category, is_archived")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("technologies")
      .select("id, name, proficiency, status")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
  ]);

  if (goalsRes.error) {
    return {
      goals: [],
      tasks: [],
      habits: [],
      technologies: [],
      loadError:
        goalsRes.error.code === "PGRST205" || goalsRes.error.code === "42P01"
          ? "Phase 3 tables have not been created yet. Run supabase/migrations/20261225000003_phase3_habits_goals.sql in your Supabase SQL Editor."
          : "We could not load your goals right now. Try again.",
    };
  }

  const goalsData = goalsRes.data ?? [];
  const tasks: LinkableItem[] = (tasksRes.data ?? []).map((t) => ({
    id: t.id,
    label: t.title,
    subtitle: `${t.category} · ${t.status.replace("_", " ")}`,
  }));
  const habits: LinkableItem[] = (habitsRes.data ?? []).map((h) => ({
    id: h.id,
    label: h.name,
    subtitle: h.is_archived ? `${h.category} · archived` : h.category,
  }));
  const technologies: LinkableItem[] = (techsRes.data ?? []).map((tech) => ({
    id: tech.id,
    label: tech.name,
    subtitle: `${tech.proficiency} · ${tech.status}`,
  }));

  if (goalsData.length === 0) {
    return { goals: [], tasks, habits, technologies, loadError: null };
  }

  const goalIds = goalsData.map((g) => g.id);
  const [milestonesRes, linksRes] = await Promise.all([
    supabase
      .from("goal_milestones")
      .select(
        "id, user_id, goal_id, title, description, target_date, is_completed, completed_at, sort_order, created_at, updated_at",
      )
      .in("goal_id", goalIds)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true }),
    supabase
      .from("goal_links")
      .select("id, user_id, goal_id, entity_type, entity_id, created_at")
      .in("goal_id", goalIds)
      .order("created_at", { ascending: true }),
  ]);

  const milestonesByGoal = new Map<string, GoalMilestoneRow[]>();
  for (const m of milestonesRes.data ?? []) {
    const list = milestonesByGoal.get(m.goal_id) ?? [];
    list.push(m);
    milestonesByGoal.set(m.goal_id, list);
  }

  const linksByGoal = new Map<string, GoalLinkRow[]>();
  for (const l of linksRes.data ?? []) {
    const list = linksByGoal.get(l.goal_id) ?? [];
    list.push(l);
    linksByGoal.set(l.goal_id, list);
  }

  return {
    goals: goalsData.map((goal) => ({
      ...goal,
      milestones: milestonesByGoal.get(goal.id) ?? [],
      links: linksByGoal.get(goal.id) ?? [],
    })),
    tasks,
    habits,
    technologies,
    loadError: null,
  };
}

import "server-only";
import { createClient } from "@/lib/supabase/server";
import { getAuthenticatedUser } from "@/lib/dal/auth";
import type {
  LearningTopicRow,
  TechnologyWithTopics,
} from "@/lib/supabase/database.types";

export interface LearningPageData {
  technologies: TechnologyWithTopics[];
  loadError: string | null;
}

export async function getLearningData(): Promise<LearningPageData> {
  const user = await getAuthenticatedUser();
  const supabase = await createClient();

  const { data: techs, error } = await supabase
    .from("technologies")
    .select(
      "id, user_id, name, category, proficiency, status, notes, created_at, updated_at",
    )
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (error) {
    return {
      technologies: [],
      loadError:
        error.code === "PGRST205" || error.code === "42P01"
          ? "Phase 7 tables have not been created yet. Run supabase/migrations/20261227000007_phase7_learning.sql in your Supabase SQL Editor."
          : "We could not load your learning records right now. Try again.",
    };
  }

  if (!techs || techs.length === 0) {
    return { technologies: [], loadError: null };
  }

  const techIds = techs.map((t) => t.id);
  const { data: topics } = await supabase
    .from("learning_topics")
    .select(
      "id, user_id, technology_id, title, is_completed, completed_at, sort_order, created_at, updated_at",
    )
    .in("technology_id", techIds)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  const topicsByTech = new Map<string, LearningTopicRow[]>();
  for (const row of topics ?? []) {
    const list = topicsByTech.get(row.technology_id) ?? [];
    list.push(row);
    topicsByTech.set(row.technology_id, list);
  }

  return {
    technologies: techs.map((tech) => ({
      ...tech,
      topics: topicsByTech.get(tech.id) ?? [],
    })),
    loadError: null,
  };
}

import type {
  LearningTopicRow,
  TechnologyWithTopics,
} from "@/lib/supabase/database.types";

export interface TechProgressSummary {
  completed: number;
  remaining: number;
  total: number;
  percent: number;
}

export function calculateTechnologyProgress(
  topics: Pick<LearningTopicRow, "is_completed">[],
): TechProgressSummary {
  const total = topics.length;
  const completed = topics.filter((t) => t.is_completed).length;
  const remaining = total - completed;
  const percent = total > 0 ? Math.round((completed / total) * 100) : 0;

  return { completed, remaining, total, percent };
}

export function getRecentCompletedTopics(
  technologies: TechnologyWithTopics[],
  limit = 6,
): Array<{
  topicId: string;
  topicTitle: string;
  technologyName: string;
  completedAt: string;
}> {
  const items: Array<{
    topicId: string;
    topicTitle: string;
    technologyName: string;
    completedAt: string;
  }> = [];

  for (const tech of technologies) {
    for (const topic of tech.topics) {
      if (topic.is_completed && topic.completed_at) {
        items.push({
          topicId: topic.id,
          topicTitle: topic.title,
          technologyName: tech.name,
          completedAt: topic.completed_at,
        });
      }
    }
  }

  return items
    .sort((a, b) => b.completedAt.localeCompare(a.completedAt))
    .slice(0, limit);
}

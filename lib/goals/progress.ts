import type { GoalWithRelations } from "@/lib/supabase/database.types";

export interface GoalProgressResult {
  percent: number;
  basisLabel: string;
  completedMilestones: number;
  totalMilestones: number;
}

export function calculateGoalProgress(
  goal: Pick<
    GoalWithRelations,
    "status" | "progress_mode" | "manual_progress" | "milestones"
  >,
): GoalProgressResult {
  const totalMilestones = goal.milestones.length;
  const completedMilestones = goal.milestones.filter(
    (m) => m.is_completed,
  ).length;

  if (goal.status === "completed") {
    return {
      percent: 100,
      basisLabel: "Marked completed",
      completedMilestones,
      totalMilestones,
    };
  }

  if (goal.progress_mode === "milestones" && totalMilestones > 0) {
    return {
      percent: Math.round((completedMilestones / totalMilestones) * 100),
      basisLabel: `${completedMilestones}/${totalMilestones} milestones`,
      completedMilestones,
      totalMilestones,
    };
  }

  const clamped = Math.max(0, Math.min(100, Math.round(goal.manual_progress)));
  return {
    percent: clamped,
    basisLabel:
      goal.progress_mode === "milestones" && totalMilestones === 0
        ? "Manual (no milestones yet)"
        : "Manual progress",
    completedMilestones,
    totalMilestones,
  };
}

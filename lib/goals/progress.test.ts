import { describe, expect, it } from "vitest";
import { calculateGoalProgress } from "./progress";
import type { GoalMilestoneRow } from "@/lib/supabase/database.types";

function makeMilestone(id: string, isCompleted: boolean): GoalMilestoneRow {
  return {
    id,
    user_id: "u1",
    goal_id: "g1",
    title: id,
    description: "",
    target_date: null,
    is_completed: isCompleted,
    completed_at: isCompleted ? "2026-12-25T00:00:00Z" : null,
    sort_order: 0,
    created_at: "2026-12-01T00:00:00Z",
    updated_at: "2026-12-01T00:00:00Z",
  };
}

describe("calculateGoalProgress", () => {
  it("calculates milestone-based progress when milestones exist", () => {
    const result = calculateGoalProgress({
      status: "in_progress",
      progress_mode: "milestones",
      manual_progress: 10,
      milestones: [
        makeMilestone("m1", true),
        makeMilestone("m2", true),
        makeMilestone("m3", false),
      ],
    });
    expect(result.percent).toBe(67);
    expect(result.completedMilestones).toBe(2);
    expect(result.totalMilestones).toBe(3);
  });

  it("uses manual progress when mode is manual or no milestones exist", () => {
    expect(
      calculateGoalProgress({
        status: "in_progress",
        progress_mode: "manual",
        manual_progress: 45,
        milestones: [makeMilestone("m1", true)],
      }).percent,
    ).toBe(45);

    expect(
      calculateGoalProgress({
        status: "in_progress",
        progress_mode: "milestones",
        manual_progress: 25,
        milestones: [],
      }).percent,
    ).toBe(25);
  });

  it("reports 100% for goals explicitly marked completed", () => {
    expect(
      calculateGoalProgress({
        status: "completed",
        progress_mode: "milestones",
        manual_progress: 0,
        milestones: [],
      }).percent,
    ).toBe(100);
  });
});

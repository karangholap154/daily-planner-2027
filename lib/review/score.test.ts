import { describe, expect, it } from "vitest";
import { calculateWeeklyProductivityScore } from "./score";

describe("calculateWeeklyProductivityScore (PRD §5.12)", () => {
  it("returns null overall score for a week with no eligible activity", () => {
    const result = calculateWeeklyProductivityScore({
      tasksCompleted: 0,
      tasksTotalEligible: 0,
      habitsCompleted: 0,
      habitsScheduledNonSkipped: 0,
      milestonesCompletedInWeek: 0,
      milestonesDueInWeek: 0,
      learningTopicsCompletedInWeek: 0,
      healthDaysLoggedInWeek: 0,
    });

    expect(result.overallScore).toBeNull();
    expect(result.eligibleCategoriesCount).toBe(0);
    expect(result.isPartialData).toBe(false);
  });

  it("rescales weights proportionally when only a subset of categories have data", () => {
    // Only Tasks (35, score 80) and Habits (30, score 100) eligible -> total weight 65
    // Expected: (80 * 35 + 100 * 30) / 65 = 5800 / 65 = 89.23 -> 89
    const result = calculateWeeklyProductivityScore({
      tasksCompleted: 4,
      tasksTotalEligible: 5,
      habitsCompleted: 6,
      habitsScheduledNonSkipped: 6,
      milestonesCompletedInWeek: 0,
      milestonesDueInWeek: 0,
      learningTopicsCompletedInWeek: 0,
      healthDaysLoggedInWeek: 0,
    });

    expect(result.overallScore).toBe(89);
    expect(result.eligibleCategoriesCount).toBe(2);
    expect(result.isPartialData).toBe(true);
    expect(result.categories.find((c) => c.key === "tasks")?.effectiveWeight).toBe(54);
    expect(result.categories.find((c) => c.key === "habits")?.effectiveWeight).toBe(46);
  });

  it("computes full 5-category score without penalizing skipped habits or weight values", () => {
    const result = calculateWeeklyProductivityScore({
      tasksCompleted: 5,
      tasksTotalEligible: 5, // 100 * 0.35 = 35
      habitsCompleted: 5,
      habitsScheduledNonSkipped: 5, // 100 * 0.30 = 30
      milestonesCompletedInWeek: 1,
      milestonesDueInWeek: 1, // 100 * 0.20 = 20
      learningTopicsCompletedInWeek: 2, // 100 * 0.10 = 10
      healthDaysLoggedInWeek: 5, // 100 * 0.05 = 5
    });

    expect(result.overallScore).toBe(100);
    expect(result.isPartialData).toBe(false);
  });
});

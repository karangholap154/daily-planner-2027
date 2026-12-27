import type { MoodAggregate } from "@/lib/journal/mood";

export interface CategoryScoreInput {
  tasksCompleted: number;
  tasksTotalEligible: number;
  habitsCompleted: number;
  habitsScheduledNonSkipped: number;
  milestonesCompletedInWeek: number;
  milestonesDueInWeek: number;
  learningTopicsCompletedInWeek: number;
  healthDaysLoggedInWeek: number;
}

export interface CategoryScoreResult {
  key: "tasks" | "habits" | "goals" | "learning" | "health";
  label: string;
  baseWeight: number;
  effectiveWeight: number;
  eligible: boolean;
  rawScore: number | null;
  detail: string;
}

export interface WeeklyScoreResult {
  overallScore: number | null;
  eligibleCategoriesCount: number;
  totalCategoriesCount: number;
  isPartialData: boolean;
  categories: CategoryScoreResult[];
}

export interface WeeklyReviewSnapshot {
  weekStart: string;
  weekEnd: string;
  computedAt: string;
  score: WeeklyScoreResult;
  tasks: {
    completed: number;
    outstanding: number;
  };
  habits: {
    completed: number;
    skipped: number;
    scheduledNonSkipped: number;
    consistencyPercent: number | null;
  };
  goals: {
    milestonesCompleted: number;
  };
  finance: {
    incomeTotal: number;
    expenseTotal: number;
    net: number;
  };
  career: {
    applicationsSubmitted: number;
    interviewsScheduled: number;
  };
  learning: {
    topicsCompleted: number;
  };
  health: {
    recordsLogged: number;
    daysLogged: number;
    latestWeightLabel: string | null;
  };
  mood: MoodAggregate;
}

/**
 * Pure normalized weekly productivity scorer (PRD §5.12):
 *   Tasks    35%
 *   Habits   30%
 *   Goals    20%
 *   Learning 10%
 *   Health    5%
 *
 * Rules:
 * - Categories without eligible activity are excluded; remaining weights rescale to 100%.
 * - An empty week returns overallScore = null (never 0).
 * - Skipped habits never reduce the score.
 * - Health points measure recorded activity days, never weight value or direction.
 */
export function calculateWeeklyProductivityScore(
  input: CategoryScoreInput,
): WeeklyScoreResult {
  const rawCategories: Array<{
    key: CategoryScoreResult["key"];
    label: string;
    baseWeight: number;
    eligible: boolean;
    rawScore: number | null;
    detail: string;
  }> = [
    {
      key: "tasks",
      label: "Tasks",
      baseWeight: 35,
      eligible: input.tasksTotalEligible > 0,
      rawScore:
        input.tasksTotalEligible > 0
          ? Math.min(
              100,
              Math.round(
                (input.tasksCompleted / input.tasksTotalEligible) * 100,
              ),
            )
          : null,
      detail:
        input.tasksTotalEligible > 0
          ? `${input.tasksCompleted}/${input.tasksTotalEligible} completed`
          : "No tasks due",
    },
    {
      key: "habits",
      label: "Habits",
      baseWeight: 30,
      eligible: input.habitsScheduledNonSkipped > 0,
      rawScore:
        input.habitsScheduledNonSkipped > 0
          ? Math.min(
              100,
              Math.round(
                (input.habitsCompleted / input.habitsScheduledNonSkipped) * 100,
              ),
            )
          : null,
      detail:
        input.habitsScheduledNonSkipped > 0
          ? `${input.habitsCompleted}/${input.habitsScheduledNonSkipped} scheduled`
          : "No eligible logs",
    },
    {
      key: "goals",
      label: "Goals",
      baseWeight: 20,
      eligible:
        input.milestonesCompletedInWeek > 0 || input.milestonesDueInWeek > 0,
      rawScore:
        input.milestonesCompletedInWeek > 0 || input.milestonesDueInWeek > 0
          ? input.milestonesDueInWeek > 0
            ? Math.min(
                100,
                Math.round(
                  (input.milestonesCompletedInWeek /
                    input.milestonesDueInWeek) *
                    100,
                ),
              )
            : 100
          : null,
      detail:
        input.milestonesCompletedInWeek > 0
          ? `${input.milestonesCompletedInWeek} milestone${
              input.milestonesCompletedInWeek === 1 ? "" : "s"
            } completed`
          : input.milestonesDueInWeek > 0
            ? `0/${input.milestonesDueInWeek} due milestones`
            : "No milestones this week",
    },
    {
      key: "learning",
      label: "Learning",
      baseWeight: 10,
      eligible: input.learningTopicsCompletedInWeek > 0,
      rawScore:
        input.learningTopicsCompletedInWeek > 0
          ? Math.min(100, input.learningTopicsCompletedInWeek * 50)
          : null,
      detail:
        input.learningTopicsCompletedInWeek > 0
          ? `${input.learningTopicsCompletedInWeek} topic${
              input.learningTopicsCompletedInWeek === 1 ? "" : "s"
            } completed`
          : "No topics logged",
    },
    {
      key: "health",
      label: "Health",
      baseWeight: 5,
      eligible: input.healthDaysLoggedInWeek > 0,
      rawScore:
        input.healthDaysLoggedInWeek > 0
          ? Math.min(100, Math.round((input.healthDaysLoggedInWeek / 5) * 100))
          : null,
      detail:
        input.healthDaysLoggedInWeek > 0
          ? `${input.healthDaysLoggedInWeek} day${
              input.healthDaysLoggedInWeek === 1 ? "" : "s"
            } logged`
          : "No records logged",
    },
  ];

  const eligibleTotalWeight = rawCategories
    .filter((c) => c.eligible)
    .reduce((acc, c) => acc + c.baseWeight, 0);

  const categories: CategoryScoreResult[] = rawCategories.map((c) => ({
    ...c,
    effectiveWeight:
      c.eligible && eligibleTotalWeight > 0
        ? Math.round((c.baseWeight / eligibleTotalWeight) * 100)
        : 0,
  }));

  const eligibleCategoriesCount = categories.filter((c) => c.eligible).length;

  const overallScore =
    eligibleTotalWeight > 0
      ? Math.round(
          categories
            .filter((c) => c.eligible && c.rawScore !== null)
            .reduce(
              (acc, c) =>
                acc + (c.rawScore ?? 0) * (c.baseWeight / eligibleTotalWeight),
              0,
            ),
        )
      : null;

  return {
    overallScore,
    eligibleCategoriesCount,
    totalCategoriesCount: categories.length,
    isPartialData:
      eligibleCategoriesCount > 0 &&
      eligibleCategoriesCount < categories.length,
    categories,
  };
}

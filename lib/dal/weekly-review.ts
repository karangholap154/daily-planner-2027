import "server-only";
import { createClient } from "@/lib/supabase/server";
import { getAuthenticatedUser } from "@/lib/dal/auth";
import { getCareerData } from "@/lib/dal/career";
import { getFinanceFullData } from "@/lib/dal/finance";
import { getGoalsWithRelations } from "@/lib/dal/goals";
import { getHabitsWithLogs } from "@/lib/dal/habits";
import { getHealthData } from "@/lib/dal/health";
import { getJournalMoodsOnly } from "@/lib/dal/journal";
import { getLearningData } from "@/lib/dal/learning";
import { getTasksWithRelations } from "@/lib/dal/tasks";
import { roundMoney } from "@/lib/finance/summary";
import { isHabitScheduledOnDate } from "@/lib/habits/stats";
import { aggregateMoodCounts } from "@/lib/journal/mood";
import { addDaysIso, getTodayIsoInTimezone } from "@/lib/planning/rules";
import {
  calculateWeeklyProductivityScore,
  type WeeklyReviewSnapshot,
} from "@/lib/review/score";
import type { WeeklyReviewRow } from "@/lib/supabase/database.types";

export async function computeWeeklyReviewSnapshot(
  weekStart: string,
  weekEnd: string,
  timezone: string,
): Promise<WeeklyReviewSnapshot> {
  const [
    tasksData,
    habitsData,
    goalsData,
    financeData,
    careerData,
    learningData,
    healthData,
    moodsOnly,
  ] = await Promise.all([
    getTasksWithRelations(),
    getHabitsWithLogs(),
    getGoalsWithRelations(),
    getFinanceFullData(),
    getCareerData(),
    getLearningData(),
    getHealthData(),
    getJournalMoodsOnly(weekStart, weekEnd),
  ]);

  // 1. Tasks (non-cancelled tasks due in week OR completed in week)
  let tasksCompleted = 0;
  let tasksOutstanding = 0;
  for (const task of tasksData.tasks) {
    if (task.status === "cancelled") continue;
    const dueInWeek =
      task.due_date !== null &&
      task.due_date >= weekStart &&
      task.due_date <= weekEnd;
    const completedDate = task.completed_at
      ? getTodayIsoInTimezone(new Date(task.completed_at), timezone)
      : null;
    const completedInWeek =
      task.status === "completed" &&
      completedDate !== null &&
      completedDate >= weekStart &&
      completedDate <= weekEnd;

    if (dueInWeek || completedInWeek) {
      if (task.status === "completed") tasksCompleted += 1;
      else tasksOutstanding += 1;
    }
  }
  const tasksTotalEligible = tasksCompleted + tasksOutstanding;

  // 2. Habits (skipped days excluded from denominator)
  let habitsCompleted = 0;
  let habitsSkipped = 0;
  let habitsScheduledNonSkipped = 0;
  for (const habit of habitsData.habits) {
    if (habit.is_archived) continue;
    const logMap = new Map(habit.logs.map((l) => [l.log_date, l.status]));
    let cursor = weekStart;
    while (cursor <= weekEnd) {
      if (isHabitScheduledOnDate(habit, cursor)) {
        const status = logMap.get(cursor);
        if (status === "skipped") {
          habitsSkipped += 1;
        } else {
          habitsScheduledNonSkipped += 1;
          if (status === "completed") habitsCompleted += 1;
        }
      }
      cursor = addDaysIso(cursor, 1);
    }
  }

  // 3. Goals (milestones completed or due during week — never double-awards old completed goals)
  let milestonesCompletedInWeek = 0;
  let milestonesDueInWeek = 0;
  for (const goal of goalsData.goals) {
    for (const m of goal.milestones) {
      const dueInWeek =
        m.target_date !== null &&
        m.target_date >= weekStart &&
        m.target_date <= weekEnd;
      const doneDate = m.completed_at
        ? getTodayIsoInTimezone(new Date(m.completed_at), timezone)
        : null;
      const doneInWeek =
        m.is_completed &&
        doneDate !== null &&
        doneDate >= weekStart &&
        doneDate <= weekEnd;

      if (dueInWeek) milestonesDueInWeek += 1;
      if (doneInWeek) milestonesCompletedInWeek += 1;
    }
  }

  // 4. Finance
  const incomeTotal = roundMoney(
    financeData.income
      .filter((r) => r.received_date >= weekStart && r.received_date <= weekEnd)
      .reduce((acc, r) => acc + Number(r.amount), 0),
  );
  const expenseTotal = roundMoney(
    financeData.expenses
      .filter((r) => r.expense_date >= weekStart && r.expense_date <= weekEnd)
      .reduce((acc, r) => acc + Number(r.amount), 0),
  );

  // 5. Career
  const applicationsSubmitted = careerData.applications.filter(
    (a) =>
      a.date_applied !== null &&
      a.date_applied >= weekStart &&
      a.date_applied <= weekEnd,
  ).length;
  const interviewsScheduled = careerData.applications
    .flatMap((a) => a.interviews)
    .filter((i) => {
      if (!i.scheduled_at) return false;
      const iso = getTodayIsoInTimezone(new Date(i.scheduled_at), timezone);
      return iso >= weekStart && iso <= weekEnd;
    }).length;

  // 6. Learning
  let learningTopicsCompletedInWeek = 0;
  for (const tech of learningData.technologies) {
    for (const topic of tech.topics) {
      if (!topic.is_completed || !topic.completed_at) continue;
      const iso = getTodayIsoInTimezone(new Date(topic.completed_at), timezone);
      if (iso >= weekStart && iso <= weekEnd) {
        learningTopicsCompletedInWeek += 1;
      }
    }
  }

  // 7. Health (recorded activity days only — never weight value or appearance!)
  const healthInWeek = healthData.records.filter(
    (r) => r.record_date >= weekStart && r.record_date <= weekEnd,
  );
  const healthDaysLoggedInWeek = new Set(
    healthInWeek.map((r) => r.record_date),
  ).size;
  const latestWeight = healthData.records.find(
    (r) =>
      r.record_type === "weight" &&
      r.value !== null &&
      r.record_date <= weekEnd,
  );

  // 8. Mood aggregate only (zero journal text!)
  const mood = aggregateMoodCounts(moodsOnly, weekStart, weekEnd);

  const score = calculateWeeklyProductivityScore({
    tasksCompleted,
    tasksTotalEligible,
    habitsCompleted,
    habitsScheduledNonSkipped,
    milestonesCompletedInWeek,
    milestonesDueInWeek,
    learningTopicsCompletedInWeek,
    healthDaysLoggedInWeek,
  });

  return {
    weekStart,
    weekEnd,
    computedAt: new Date().toISOString(),
    score,
    tasks: {
      completed: tasksCompleted,
      outstanding: tasksOutstanding,
    },
    habits: {
      completed: habitsCompleted,
      skipped: habitsSkipped,
      scheduledNonSkipped: habitsScheduledNonSkipped,
      consistencyPercent:
        habitsScheduledNonSkipped > 0
          ? Math.round((habitsCompleted / habitsScheduledNonSkipped) * 100)
          : null,
    },
    goals: {
      milestonesCompleted: milestonesCompletedInWeek,
    },
    finance: {
      incomeTotal,
      expenseTotal,
      net: roundMoney(incomeTotal - expenseTotal),
    },
    career: {
      applicationsSubmitted,
      interviewsScheduled,
    },
    learning: {
      topicsCompleted: learningTopicsCompletedInWeek,
    },
    health: {
      recordsLogged: healthInWeek.length,
      daysLogged: healthDaysLoggedInWeek,
      latestWeightLabel:
        latestWeight && latestWeight.value !== null
          ? `${latestWeight.value} ${latestWeight.unit}`
          : null,
    },
    mood,
  };
}

export async function getSavedWeeklyReviews(): Promise<{
  reviews: WeeklyReviewRow[];
  loadError: string | null;
}> {
  const user = await getAuthenticatedUser();
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("weekly_reviews")
    .select(
      "id, user_id, week_start, week_end, overall_score, snapshot, achievements, improvements, created_at, updated_at",
    )
    .eq("user_id", user.id)
    .order("week_start", { ascending: false });

  if (error) {
    return {
      reviews: [],
      loadError:
        error.code === "PGRST205" || error.code === "42P01"
          ? "Phase 10 table has not been created yet. Run supabase/migrations/20261227000010_phase10_weekly_review.sql in your Supabase SQL Editor."
          : "Could not load saved weekly reviews right now.",
    };
  }

  return { reviews: data ?? [], loadError: null };
}

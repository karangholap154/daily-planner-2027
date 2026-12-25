import type { HabitDayEntry } from "@/components/daymark";
import type { WeekStart } from "@/lib/constants";
import type {
  HabitLogRow,
  HabitLogStatus,
  HabitRow,
} from "@/lib/supabase/database.types";
import {
  addDaysIso,
  formatShortIsoDate,
  getIsoWeekday,
  getWeekRangeIso,
} from "@/lib/planning/rules";

export type HabitScheduleConfig = Pick<
  HabitRow,
  "frequency" | "weekdays" | "start_date" | "end_date"
>;

export interface HabitStats {
  currentStreak: number;
  bestStreak: number;
  completedCount: number;
  skippedCount: number;
  weeklyConsistencyPercent: number | null;
  monthlyConsistencyPercent: number | null;
  weeklyScheduled: number;
  weeklyCompleted: number;
  monthlyScheduled: number;
  monthlyCompleted: number;
}

export function isHabitScheduledOnDate(
  habit: HabitScheduleConfig,
  isoDate: string,
): boolean {
  if (isoDate < habit.start_date) return false;
  if (habit.end_date && isoDate > habit.end_date) return false;
  if (habit.frequency === "daily") return true;
  if (!habit.weekdays || habit.weekdays.length === 0) return false;
  return habit.weekdays.includes(getIsoWeekday(isoDate));
}

function buildLogMap(logs: Pick<HabitLogRow, "log_date" | "status">[]): Map<string, HabitLogStatus> {
  const map = new Map<string, HabitLogStatus>();
  for (const log of logs) {
    map.set(log.log_date, log.status);
  }
  return map;
}

function computeWindowConsistency(
  habit: HabitScheduleConfig,
  logMap: Map<string, HabitLogStatus>,
  startIso: string,
  endIso: string,
): { scheduled: number; completed: number; percent: number | null } {
  if (endIso < startIso) {
    return { scheduled: 0, completed: 0, percent: null };
  }

  let scheduled = 0;
  let completed = 0;
  let cursor = startIso;

  while (cursor <= endIso) {
    if (isHabitScheduledOnDate(habit, cursor)) {
      const status = logMap.get(cursor);
      // PRD §5.4: Skipped days are excluded from BOTH numerator and denominator.
      if (status === "skipped") {
        // intentional skip: do not count as completed or missed
      } else {
        scheduled += 1;
        if (status === "completed") completed += 1;
      }
    }
    cursor = addDaysIso(cursor, 1);
  }

  return {
    scheduled,
    completed,
    percent: scheduled === 0 ? null : Math.round((completed / scheduled) * 100),
  };
}

/**
 * Computes streaks & consistency per PRD §5.4:
 * - Only scheduled days participate.
 * - Skipped scheduled days do NOT break a streak and do NOT increment it.
 * - Uncompleted *past* scheduled days break a streak.
 * - An unlogged *today* does not break an active streak carried from yesterday.
 */
export function calculateHabitStats(
  habit: HabitScheduleConfig,
  logs: Pick<HabitLogRow, "log_date" | "status">[],
  todayIso: string,
  weekStart: WeekStart = "monday",
): HabitStats {
  const logMap = buildLogMap(logs);
  const completedCount = logs.filter((l) => l.status === "completed").length;
  const skippedCount = logs.filter((l) => l.status === "skipped").length;

  const endBound =
    habit.end_date && habit.end_date < todayIso ? habit.end_date : todayIso;

  // 1. Best streak (forward scan from start_date to endBound)
  let bestStreak = 0;
  let running = 0;
  let cursor = habit.start_date;

  while (cursor <= endBound) {
    if (isHabitScheduledOnDate(habit, cursor)) {
      const status = logMap.get(cursor);
      if (status === "completed") {
        running += 1;
        if (running > bestStreak) bestStreak = running;
      } else if (status === "skipped") {
        // Preserve streak without incrementing
      } else if (cursor < todayIso) {
        // Missed past scheduled day breaks streak
        running = 0;
      }
    }
    cursor = addDaysIso(cursor, 1);
  }

  // 2. Current streak (backward scan from endBound to start_date)
  let currentStreak = 0;
  let backCursor = endBound;
  while (backCursor >= habit.start_date) {
    if (isHabitScheduledOnDate(habit, backCursor)) {
      const status = logMap.get(backCursor);
      if (status === "completed") {
        currentStreak += 1;
      } else if (status === "skipped") {
        // Skip does not break streak
      } else if (backCursor === todayIso) {
        // Grace period for today before user logs it
      } else {
        break;
      }
    }
    backCursor = addDaysIso(backCursor, -1);
  }

  // 3. Weekly consistency (current week up to today)
  const weekRange = getWeekRangeIso(todayIso, weekStart);
  const weekEnd = weekRange.end < todayIso ? weekRange.end : todayIso;
  const weekly = computeWindowConsistency(
    habit,
    logMap,
    weekRange.start,
    weekEnd,
  );

  // 4. Monthly consistency (1st of current month up to today)
  const monthStart = `${todayIso.slice(0, 7)}-01`;
  const monthly = computeWindowConsistency(habit, logMap, monthStart, todayIso);

  return {
    currentStreak,
    bestStreak,
    completedCount,
    skippedCount,
    weeklyConsistencyPercent: weekly.percent,
    monthlyConsistencyPercent: monthly.percent,
    weeklyScheduled: weekly.scheduled,
    weeklyCompleted: weekly.completed,
    monthlyScheduled: monthly.scheduled,
    monthlyCompleted: monthly.completed,
  };
}

export function buildHabitWeekEntries(
  habit: HabitScheduleConfig,
  logs: Pick<HabitLogRow, "log_date" | "status">[],
  todayIso: string,
  weekStart: WeekStart = "monday",
): HabitDayEntry[] {
  const logMap = buildLogMap(logs);
  const weekRange = getWeekRangeIso(todayIso, weekStart);

  return Array.from({ length: 7 }, (_, i) => {
    const iso = addDaysIso(weekRange.start, i);
    const label = formatShortIsoDate(iso);

    if (!isHabitScheduledOnDate(habit, iso)) {
      return { label, state: "unscheduled" as const };
    }
    const status = logMap.get(iso);
    if (status === "completed") return { label, state: "done" as const };
    if (status === "skipped") return { label, state: "skipped" as const };
    return { label, state: "missed" as const };
  });
}

export function formatHabitFrequencyLabel(habit: HabitScheduleConfig): string {
  if (habit.frequency === "daily") return "Daily";
  const names: Record<number, string> = {
    1: "Mon",
    2: "Tue",
    3: "Wed",
    4: "Thu",
    5: "Fri",
    6: "Sat",
    7: "Sun",
  };
  const days = (habit.weekdays ?? [])
    .slice()
    .sort((a, b) => a - b)
    .map((d) => names[d] ?? "")
    .filter(Boolean);
  return days.length > 0 ? days.join(", ") : "Custom weekdays";
}

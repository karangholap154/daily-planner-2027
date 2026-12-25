import { describe, expect, it } from "vitest";
import {
  buildHabitWeekEntries,
  calculateHabitStats,
  isHabitScheduledOnDate,
} from "./stats";

describe("calculateHabitStats (PRD §5.4 rules)", () => {
  it("preserves streak across skipped days without counting skips as completed", () => {
    const habit = {
      frequency: "daily" as const,
      weekdays: null,
      start_date: "2026-12-21", // Mon
      end_date: null,
    };
    const logs = [
      { log_date: "2026-12-21", status: "completed" as const },
      { log_date: "2026-12-22", status: "skipped" as const },
      { log_date: "2026-12-23", status: "completed" as const },
      { log_date: "2026-12-24", status: "completed" as const },
    ];

    // Today is Fri 2026-12-25 (not yet logged -> grace period preserves streak!)
    const stats = calculateHabitStats(habit, logs, "2026-12-25", "monday");
    expect(stats.currentStreak).toBe(3);
    expect(stats.bestStreak).toBe(3);
    expect(stats.completedCount).toBe(3);
    expect(stats.skippedCount).toBe(1);
    // Denominator Mon..Fri = 5 days minus 1 skipped = 4 eligible days; 3 completed = 75%
    expect(stats.weeklyScheduled).toBe(4);
    expect(stats.weeklyCompleted).toBe(3);
    expect(stats.weeklyConsistencyPercent).toBe(75);
  });

  it("breaks streak on an uncompleted past scheduled day", () => {
    const habit = {
      frequency: "daily" as const,
      weekdays: null,
      start_date: "2026-12-21",
      end_date: null,
    };
    const logs = [
      { log_date: "2026-12-21", status: "completed" as const },
      { log_date: "2026-12-22", status: "completed" as const },
      // 2026-12-23 missed!
      { log_date: "2026-12-24", status: "completed" as const },
    ];

    const stats = calculateHabitStats(habit, logs, "2026-12-25", "monday");
    expect(stats.bestStreak).toBe(2);
    expect(stats.currentStreak).toBe(1);
  });

  it("excludes unscheduled weekdays from streak breaks and consistency denominator", () => {
    // Mon (1), Wed (3), Fri (5)
    const habit = {
      frequency: "weekdays" as const,
      weekdays: [1, 3, 5],
      start_date: "2026-12-21", // Mon
      end_date: null,
    };
    expect(isHabitScheduledOnDate(habit, "2026-12-22")).toBe(false); // Tue
    expect(isHabitScheduledOnDate(habit, "2026-12-23")).toBe(true); // Wed

    const logs = [
      { log_date: "2026-12-21", status: "completed" as const }, // Mon
      { log_date: "2026-12-23", status: "completed" as const }, // Wed
      { log_date: "2026-12-25", status: "completed" as const }, // Fri
    ];

    const stats = calculateHabitStats(habit, logs, "2026-12-25", "monday");
    expect(stats.currentStreak).toBe(3);
    expect(stats.weeklyScheduled).toBe(3);
    expect(stats.weeklyConsistencyPercent).toBe(100);

    const weekEntries = buildHabitWeekEntries(habit, logs, "2026-12-25", "monday");
    expect(weekEntries.map((d) => d.state)).toEqual([
      "done",
      "unscheduled",
      "done",
      "unscheduled",
      "done",
      "unscheduled",
      "unscheduled",
    ]);
  });

  it("returns null consistency when every scheduled day in the window was skipped", () => {
    const habit = {
      frequency: "daily" as const,
      weekdays: null,
      start_date: "2026-12-25",
      end_date: null,
    };
    const logs = [{ log_date: "2026-12-25", status: "skipped" as const }];
    const stats = calculateHabitStats(habit, logs, "2026-12-25", "monday");
    expect(stats.weeklyScheduled).toBe(0);
    expect(stats.weeklyConsistencyPercent).toBeNull();
  });
});

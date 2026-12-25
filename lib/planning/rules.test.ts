import { describe, expect, it } from "vitest";
import {
  addDaysIso,
  expandRecurrenceDates,
  getDaysOverdue,
  getTodayIsoInTimezone,
  getWeekRangeIso,
  isMultiDayTask,
  isTaskOverdue,
  taskOverlapsDate,
  timeStringToMinutes,
} from "./rules";
import { taskFormSchema } from "../validation/planning";

describe("planning date & overdue rules", () => {
  it("resolves today ISO date in Asia/Kolkata across UTC midnight boundary", () => {
    // 2026-12-25 20:00 UTC is 2026-12-26 01:30 IST
    const instant = new Date("2026-12-25T20:00:00Z");
    expect(getTodayIsoInTimezone(instant, "Asia/Kolkata")).toBe("2026-12-26");
    expect(getTodayIsoInTimezone(instant, "UTC")).toBe("2026-12-25");
  });

  it("calculates overdue dynamically and excludes completed/cancelled tasks", () => {
    expect(isTaskOverdue("2026-12-23", "not_started", "2026-12-25")).toBe(true);
    expect(getDaysOverdue("2026-12-23", "in_progress", "2026-12-25")).toBe(2);
    expect(isTaskOverdue("2026-12-25", "not_started", "2026-12-25")).toBe(false);
    expect(isTaskOverdue("2026-12-20", "completed", "2026-12-25")).toBe(false);
    expect(isTaskOverdue("2026-12-20", "cancelled", "2026-12-25")).toBe(false);
    expect(isTaskOverdue(null, "not_started", "2026-12-25")).toBe(false);
  });

  it("handles multi-day spans cleanly", () => {
    expect(isMultiDayTask("2026-12-24", "2026-12-27")).toBe(true);
    expect(isMultiDayTask("2026-12-25", "2026-12-25")).toBe(false);
    expect(taskOverlapsDate("2026-12-24", "2026-12-27", "2026-12-25")).toBe(true);
    expect(taskOverlapsDate("2026-12-24", "2026-12-27", "2026-12-28")).toBe(false);
  });

  it("computes week bounds respecting Monday default and Sunday option", () => {
    // 2026-12-25 is Friday
    expect(getWeekRangeIso("2026-12-25", "monday")).toEqual({
      start: "2026-12-21",
      end: "2026-12-27",
    });
    expect(getWeekRangeIso("2026-12-25", "sunday")).toEqual({
      start: "2026-12-20",
      end: "2026-12-26",
    });
  });

  it("converts HH:MM time strings to minutes", () => {
    expect(timeStringToMinutes("06:30")).toBe(390);
    expect(timeStringToMinutes("19:45:00")).toBe(1185);
    expect(addDaysIso("2026-12-30", 3)).toBe("2027-01-02");
  });
});

describe("expandRecurrenceDates", () => {
  it("expands daily recurrence with interval > 1 without duplicates", () => {
    const dates = expandRecurrenceDates(
      {
        frequency: "daily",
        interval_count: 2,
        weekdays: null,
        start_date: "2026-12-21",
        end_date: "2026-12-29",
        is_active: true,
      },
      "2026-12-22",
      "2026-12-31",
    );
    expect(dates).toEqual([
      "2026-12-23",
      "2026-12-25",
      "2026-12-27",
      "2026-12-29",
    ]);
  });

  it("expands weekly recurrence on selected ISO weekdays (Mon=1, Wed=3, Fri=5)", () => {
    const dates = expandRecurrenceDates(
      {
        frequency: "weekly",
        interval_count: 1,
        weekdays: [1, 3, 5],
        start_date: "2026-12-21", // Monday
        end_date: null,
        is_active: true,
      },
      "2026-12-21",
      "2026-12-27",
    );
    expect(dates).toEqual(["2026-12-21", "2026-12-23", "2026-12-25"]);
  });

  it("clamps monthly recurrence anchored on the 31st to February end", () => {
    const dates = expandRecurrenceDates(
      {
        frequency: "monthly",
        interval_count: 1,
        weekdays: null,
        start_date: "2027-01-31",
        end_date: null,
        is_active: true,
      },
      "2027-01-01",
      "2027-04-30",
    );
    expect(dates).toEqual([
      "2027-01-31",
      "2027-02-28",
      "2027-03-31",
      "2027-04-30",
    ]);
  });
});

describe("taskFormSchema", () => {
  it("validates date and time ordering", () => {
    expect(
      taskFormSchema.safeParse({
        title: "Pay electricity bill",
        start_date: "2026-12-26",
        due_date: "2026-12-25",
      }).success,
    ).toBe(false);

    expect(
      taskFormSchema.safeParse({
        title: "Morning review",
        start_time: "09:00",
        end_time: "",
      }).success,
    ).toBe(false);

    expect(
      taskFormSchema.safeParse({
        title: "Prepare for Python interview",
        priority: "high",
        start_date: "2026-12-25",
        due_date: "2026-12-28",
        start_time: "09:00",
        end_time: "10:30",
      }).success,
    ).toBe(true);
  });
});

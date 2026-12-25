import { describe, expect, it } from "vitest";
import {
  buildDayLineItems,
  getItemsForDate,
  getMonthGridIso,
  getWeekdayHeaders,
  shiftMonthIso,
} from "./calendar";
import type {
  CalendarEventRow,
  TaskWithRelations,
  TimeBlockRow,
} from "@/lib/supabase/database.types";

describe("calendar grid helpers", () => {
  it("builds a Monday-first month grid covering December 2026", () => {
    // 2026-12-01 is Tuesday -> grid starts Mon 2026-11-30
    const { cells, gridStart, gridEnd } = getMonthGridIso(2026, 11, "monday");
    expect(gridStart).toBe("2026-11-30");
    expect(gridEnd).toBe("2027-01-03");
    expect(cells.length % 7).toBe(0);
    expect(getWeekdayHeaders("monday")[0]).toBe("Mon");
  });

  it("builds a Sunday-first month grid when configured", () => {
    const { gridStart } = getMonthGridIso(2026, 11, "sunday");
    expect(gridStart).toBe("2026-11-29");
    expect(getWeekdayHeaders("sunday")[0]).toBe("Sun");
  });

  it("shifts months across year boundaries", () => {
    expect(shiftMonthIso("2026-12-25", 1)).toBe("2027-01-01");
    expect(shiftMonthIso("2027-01-15", -1)).toBe("2026-12-01");
  });
});

describe("getItemsForDate and buildDayLineItems", () => {
  const sampleTask: TaskWithRelations = {
    id: "t1",
    user_id: "u1",
    title: "Pay rent",
    description: "",
    category: "Finance",
    priority: "high",
    status: "not_started",
    start_date: null,
    due_date: null,
    start_time: "10:00:00",
    end_time: "10:30:00",
    completed_at: null,
    created_at: "2026-12-01T00:00:00Z",
    updated_at: "2026-12-01T00:00:00Z",
    subtasks: [],
    recurrence: {
      id: "r1",
      user_id: "u1",
      task_id: "t1",
      frequency: "monthly",
      interval_count: 1,
      weekdays: null,
      start_date: "2026-12-25",
      end_date: null,
      is_active: true,
      created_at: "2026-12-01T00:00:00Z",
      updated_at: "2026-12-01T00:00:00Z",
    },
    occurrences: [
      {
        id: "o1",
        user_id: "u1",
        task_id: "t1",
        occurrence_date: "2026-12-25",
        override_title: null,
        override_notes: null,
        override_due_date: null,
        status: "completed",
        completed_at: "2026-12-25T08:00:00Z",
        created_at: "2026-12-25T08:00:00Z",
        updated_at: "2026-12-25T08:00:00Z",
      },
    ],
  };

  const sampleEvents: CalendarEventRow[] = [
    {
      id: "e1",
      user_id: "u1",
      title: "Team standup",
      description: "",
      start_date: "2026-12-25",
      end_date: "2026-12-25",
      is_all_day: false,
      start_time: "09:30:00",
      end_time: "10:00:00",
      created_at: "2026-12-20T00:00:00Z",
      updated_at: "2026-12-20T00:00:00Z",
    },
    {
      id: "e2",
      user_id: "u1",
      title: "Holiday",
      description: "",
      start_date: "2026-12-25",
      end_date: "2026-12-26",
      is_all_day: true,
      start_time: null,
      end_time: null,
      created_at: "2026-12-20T00:00:00Z",
      updated_at: "2026-12-20T00:00:00Z",
    },
  ];

  const sampleBlocks: TimeBlockRow[] = [
    {
      id: "b1",
      user_id: "u1",
      title: "Deep work",
      block_date: "2026-12-25",
      start_time: "08:00:00",
      end_time: "09:15:00",
      task_id: null,
      notes: "",
      created_at: "2026-12-25T00:00:00Z",
      updated_at: "2026-12-25T00:00:00Z",
    },
  ];

  it("keeps completed recurring occurrences visible with completed status", () => {
    const bundle = getItemsForDate(
      "2026-12-25",
      "2026-12-25",
      sampleEvents,
      sampleBlocks,
      [sampleTask],
    );
    expect(bundle.events.map((e) => e.id)).toEqual(["e2", "e1"]); // all-day first
    expect(bundle.tasks).toHaveLength(1);
    expect(bundle.tasks[0].status).toBe("completed");
    expect(bundle.tasks[0].isRecurring).toBe(true);
    expect(bundle.tasks[0].isOverdue).toBe(false);
  });

  it("builds sorted DayLine items excluding all-day events", () => {
    const items = buildDayLineItems(sampleBlocks, sampleEvents, "2026-12-25");
    expect(items.map((i) => i.title)).toEqual(["Deep work", "Team standup"]);
    expect(items[0].startMinutes).toBe(480);
    expect(items[0].endMinutes).toBe(555);
  });
});

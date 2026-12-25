import type { DayLineItem } from "@/components/daymark";
import type { WeekStart } from "@/lib/constants";
import type {
  CalendarEventRow,
  TaskStatus,
  TaskWithRelations,
  TimeBlockRow,
} from "@/lib/supabase/database.types";
import {
  addDaysIso,
  expandRecurrenceDates,
  formatDateUtcToIso,
  formatShortTime,
  getIsoWeekday,
  isTaskOverdue,
  parseIsoDateUtc,
  taskOverlapsDate,
  timeStringToMinutes,
} from "./rules";

export interface CalendarDateTaskItem {
  key: string;
  taskId: string;
  title: string;
  status: TaskStatus;
  dueDate: string | null;
  timeLabel: string | null;
  isRecurring: boolean;
  isMultiDay: boolean;
  isOverdue: boolean;
  occurrenceDate: string | null;
}

export interface DayItemsBundle {
  events: CalendarEventRow[];
  timeBlocks: TimeBlockRow[];
  tasks: CalendarDateTaskItem[];
}

export function getMonthGridIso(
  year: number,
  monthIndex: number, // 0..11
  weekStart: WeekStart = "monday",
): { cells: string[]; gridStart: string; gridEnd: string } {
  const firstOfMonth = formatDateUtcToIso(new Date(Date.UTC(year, monthIndex, 1)));
  const lastOfMonth = formatDateUtcToIso(
    new Date(Date.UTC(year, monthIndex + 1, 0)),
  );

  const firstIsoWeekday = getIsoWeekday(firstOfMonth); // 1=Mon..7=Sun
  const leading =
    weekStart === "monday"
      ? firstIsoWeekday - 1
      : firstIsoWeekday === 7
        ? 0
        : firstIsoWeekday;

  const gridStart = addDaysIso(firstOfMonth, -leading);
  const lastIsoWeekday = getIsoWeekday(lastOfMonth);
  const trailing =
    weekStart === "monday"
      ? 7 - lastIsoWeekday
      : lastIsoWeekday === 7
        ? 6
        : 6 - lastIsoWeekday;
  const gridEnd = addDaysIso(lastOfMonth, trailing);

  const cells: string[] = [];
  let cursor = gridStart;
  while (cursor <= gridEnd && cells.length < 42) {
    cells.push(cursor);
    cursor = addDaysIso(cursor, 1);
  }

  return { cells, gridStart, gridEnd };
}

export function shiftMonthIso(anchorIso: string, deltaMonths: number): string {
  const dt = parseIsoDateUtc(anchorIso);
  const target = new Date(
    Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth() + deltaMonths, 1),
  );
  return formatDateUtcToIso(target);
}

export function formatMonthHeading(isoDate: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "UTC",
    month: "long",
    year: "numeric",
  }).format(parseIsoDateUtc(isoDate));
}

export function formatDayHeading(isoDate: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "UTC",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(parseIsoDateUtc(isoDate));
}

export function getWeekdayHeaders(weekStart: WeekStart = "monday"): string[] {
  return weekStart === "monday"
    ? ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
    : ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
}

export function getItemsForDate(
  targetIso: string,
  todayIso: string,
  events: CalendarEventRow[],
  timeBlocks: TimeBlockRow[],
  tasks: TaskWithRelations[],
): DayItemsBundle {
  const dayEvents = events
    .filter((ev) => ev.start_date <= targetIso && targetIso <= ev.end_date)
    .sort((a, b) => {
      if (a.is_all_day !== b.is_all_day) return a.is_all_day ? -1 : 1;
      return (a.start_time ?? "").localeCompare(b.start_time ?? "");
    });

  const dayBlocks = timeBlocks
    .filter((block) => block.block_date === targetIso)
    .sort((a, b) => a.start_time.localeCompare(b.start_time));

  const dayTasks: CalendarDateTaskItem[] = [];

  for (const task of tasks) {
    if (task.recurrence && task.recurrence.is_active) {
      const occurs = expandRecurrenceDates(
        task.recurrence,
        targetIso,
        targetIso,
      );
      if (occurs.length > 0) {
        const occ = task.occurrences.find(
          (o) => o.occurrence_date === targetIso,
        );
        const occStatus: TaskStatus = occ?.status ?? "not_started";
        dayTasks.push({
          key: `rec-${task.id}-${targetIso}`,
          taskId: task.id,
          title: occ?.override_title ?? task.title,
          status: occStatus,
          dueDate: occ?.override_due_date ?? targetIso,
          timeLabel:
            task.start_time && task.end_time
              ? `${formatShortTime(task.start_time)}–${formatShortTime(task.end_time)}`
              : null,
          isRecurring: true,
          isMultiDay: false,
          isOverdue: isTaskOverdue(targetIso, occStatus, todayIso),
          occurrenceDate: targetIso,
        });
        continue;
      }
    }

    if (taskOverlapsDate(task.start_date, task.due_date, targetIso)) {
      dayTasks.push({
        key: `task-${task.id}-${targetIso}`,
        taskId: task.id,
        title: task.title,
        status: task.status,
        dueDate: task.due_date,
        timeLabel:
          task.start_time && task.end_time
            ? `${formatShortTime(task.start_time)}–${formatShortTime(task.end_time)}`
            : null,
        isRecurring: false,
        isMultiDay: Boolean(
          task.start_date && task.due_date && task.due_date > task.start_date,
        ),
        isOverdue: isTaskOverdue(task.due_date, task.status, todayIso),
        occurrenceDate: null,
      });
    }
  }

  return {
    events: dayEvents,
    timeBlocks: dayBlocks,
    tasks: dayTasks,
  };
}

export function buildDayLineItems(
  timeBlocks: TimeBlockRow[],
  events: CalendarEventRow[],
  todayIso: string,
): DayLineItem[] {
  const items: DayLineItem[] = [];

  for (const block of timeBlocks) {
    if (block.block_date !== todayIso) continue;
    items.push({
      id: `block-${block.id}`,
      title: block.title,
      startMinutes: timeStringToMinutes(block.start_time),
      endMinutes: timeStringToMinutes(block.end_time),
      timeLabel: formatShortTime(block.start_time),
    });
  }

  for (const ev of events) {
    if (ev.is_all_day) continue;
    if (ev.start_date !== todayIso) continue;
    if (!ev.start_time || !ev.end_time) continue;
    items.push({
      id: `event-${ev.id}`,
      title: ev.title,
      startMinutes: timeStringToMinutes(ev.start_time),
      endMinutes: timeStringToMinutes(ev.end_time),
      timeLabel: formatShortTime(ev.start_time),
    });
  }

  return items.sort(
    (a, b) => a.startMinutes - b.startMinutes || a.endMinutes - b.endMinutes,
  );
}

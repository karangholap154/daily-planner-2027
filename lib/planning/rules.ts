import type {
  TaskRecurrenceRow,
  TaskStatus,
} from "@/lib/supabase/database.types";
import type { WeekStart } from "@/lib/constants";

/** Returns YYYY-MM-DD for a Date in the specified IANA timezone. */
export function getTodayIsoInTimezone(
  now: Date,
  timezone: string = "Asia/Kolkata",
): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);

  const year = parts.find((p) => p.type === "year")?.value ?? "1970";
  const month = parts.find((p) => p.type === "month")?.value ?? "01";
  const day = parts.find((p) => p.type === "day")?.value ?? "01";

  return `${year}-${month}-${day}`;
}

export function parseIsoDateUtc(isoDate: string): Date {
  const [y, m, d] = isoDate.split("-").map(Number);
  return new Date(Date.UTC(y, (m || 1) - 1, d || 1));
}

export function formatDateUtcToIso(date: Date): string {
  const y = String(date.getUTCFullYear()).padStart(4, "0");
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function addDaysIso(isoDate: string, days: number): string {
  const dt = parseIsoDateUtc(isoDate);
  dt.setUTCDate(dt.getUTCDate() + days);
  return formatDateUtcToIso(dt);
}

/** ISO weekday: 1 = Monday ... 7 = Sunday. */
export function getIsoWeekday(isoDate: string): number {
  const day = parseIsoDateUtc(isoDate).getUTCDay(); // 0 = Sun..6 = Sat
  return day === 0 ? 7 : day;
}

export function diffDaysIso(startIso: string, endIso: string): number {
  const start = parseIsoDateUtc(startIso).getTime();
  const end = parseIsoDateUtc(endIso).getTime();
  return Math.round((end - start) / 86_400_000);
}

export function isTaskOverdue(
  dueDate: string | null,
  status: TaskStatus,
  todayIso: string,
): boolean {
  if (!dueDate) return false;
  if (status === "completed" || status === "cancelled") return false;
  return dueDate < todayIso;
}

export function getDaysOverdue(
  dueDate: string | null,
  status: TaskStatus,
  todayIso: string,
): number {
  if (!isTaskOverdue(dueDate, status, todayIso) || !dueDate) return 0;
  return diffDaysIso(dueDate, todayIso);
}

export function isMultiDayTask(
  startDate: string | null,
  dueDate: string | null,
): boolean {
  return Boolean(startDate && dueDate && dueDate > startDate);
}

export function taskOverlapsDate(
  startDate: string | null,
  dueDate: string | null,
  targetIso: string,
): boolean {
  if (startDate && dueDate) {
    return startDate <= targetIso && targetIso <= dueDate;
  }
  if (dueDate) return dueDate === targetIso;
  if (startDate) return startDate === targetIso;
  return false;
}

export function formatShortIsoDate(isoDate: string): string {
  const dt = parseIsoDateUtc(isoDate);
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "UTC",
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(dt);
}

export function getWeekRangeIso(
  anchorIso: string,
  weekStart: WeekStart = "monday",
): { start: string; end: string } {
  const isoDay = getIsoWeekday(anchorIso); // 1=Mon..7=Sun
  const offset =
    weekStart === "monday" ? isoDay - 1 : isoDay === 7 ? 0 : isoDay;
  const start = addDaysIso(anchorIso, -offset);
  return { start, end: addDaysIso(start, 6) };
}

export function timeStringToMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function formatShortTime(time: string | null): string {
  if (!time) return "";
  return time.slice(0, 5);
}

/**
 * Expands a recurrence rule into YYYY-MM-DD dates within [rangeStart, rangeEnd] (inclusive).
 * Deterministic and bounded so uncontrolled duplicates can never occur.
 */
export function expandRecurrenceDates(
  rule: Pick<
    TaskRecurrenceRow,
    "frequency" | "interval_count" | "weekdays" | "start_date" | "end_date" | "is_active"
  >,
  rangeStart: string,
  rangeEnd: string,
  maxOccurrences = 120,
): string[] {
  if (!rule.is_active || rangeEnd < rangeStart) return [];

  const effectiveStart =
    rule.start_date > rangeStart ? rule.start_date : rangeStart;
  const effectiveEnd =
    rule.end_date && rule.end_date < rangeEnd ? rule.end_date : rangeEnd;

  if (effectiveEnd < effectiveStart) return [];

  const results: string[] = [];
  const interval = Math.max(1, rule.interval_count);

  if (rule.frequency === "daily") {
    const daysSinceRuleStart = diffDaysIso(rule.start_date, effectiveStart);
    const remainder = daysSinceRuleStart % interval;
    let cursor =
      remainder === 0
        ? effectiveStart
        : addDaysIso(effectiveStart, interval - remainder);

    while (cursor <= effectiveEnd && results.length < maxOccurrences) {
      results.push(cursor);
      cursor = addDaysIso(cursor, interval);
    }
    return results;
  }

  if (rule.frequency === "weekly") {
    const allowedWeekdays =
      rule.weekdays && rule.weekdays.length > 0
        ? new Set(rule.weekdays)
        : new Set([getIsoWeekday(rule.start_date)]);

    const ruleWeekStart = getWeekRangeIso(rule.start_date, "monday").start;
    let cursor = effectiveStart;

    while (cursor <= effectiveEnd && results.length < maxOccurrences) {
      const cursorWeekStart = getWeekRangeIso(cursor, "monday").start;
      const weeksDiff = Math.floor(
        diffDaysIso(ruleWeekStart, cursorWeekStart) / 7,
      );
      if (
        weeksDiff >= 0 &&
        weeksDiff % interval === 0 &&
        allowedWeekdays.has(getIsoWeekday(cursor))
      ) {
        results.push(cursor);
      }
      cursor = addDaysIso(cursor, 1);
    }
    return results;
  }

  // Monthly: anchor on day-of-month from rule.start_date (clamped to month end)
  const ruleStartDt = parseIsoDateUtc(rule.start_date);
  const anchorYear = ruleStartDt.getUTCFullYear();
  const anchorMonth = ruleStartDt.getUTCMonth();
  const anchorDay = ruleStartDt.getUTCDate();

  let monthOffset = 0;
  while (results.length < maxOccurrences) {
    const totalMonths = anchorMonth + monthOffset * interval;
    const year = anchorYear + Math.floor(totalMonths / 12);
    const month = ((totalMonths % 12) + 12) % 12;
    const lastDayOfMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    const day = Math.min(anchorDay, lastDayOfMonth);
    const candidate = formatDateUtcToIso(new Date(Date.UTC(year, month, day)));

    if (candidate > effectiveEnd) break;
    if (candidate >= effectiveStart) {
      results.push(candidate);
    }
    monthOffset += 1;
  }

  return results;
}

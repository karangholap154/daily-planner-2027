import type {
  BodyMeasurementRow,
  HealthRecordRow,
} from "@/lib/supabase/database.types";
import { addDaysIso, parseIsoDateUtc } from "@/lib/planning/rules";

export type HealthRange = "7d" | "30d" | "90d" | "all";

export function filterByDateRange<T>(
  records: T[],
  getDate: (row: T) => string,
  range: HealthRange,
  todayIso: string,
): T[] {
  if (range === "all") return records;
  const days = range === "7d" ? 7 : range === "30d" ? 30 : 90;
  const cutoff = addDaysIso(todayIso, -(days - 1));
  return records.filter((r) => getDate(r) >= cutoff);
}

export function buildHealthChartSeries(
  records: Pick<HealthRecordRow, "record_date" | "value" | "unit">[],
  range: HealthRange,
  todayIso: string,
): Array<{ date: string; label: string; value: number; unit: string }> {
  const filtered = filterByDateRange(
    records,
    (r) => r.record_date,
    range,
    todayIso,
  );
  return [...filtered]
    .filter((r) => r.value !== null)
    .sort((a, b) => a.record_date.localeCompare(b.record_date))
    .map((r) => ({
      date: r.record_date,
      label: new Intl.DateTimeFormat("en-GB", {
        timeZone: "UTC",
        day: "numeric",
        month: "short",
      }).format(parseIsoDateUtc(r.record_date)),
      value: Number(r.value),
      unit: r.unit,
    }));
}

export function getLatestMeasurementByType(
  measurements: BodyMeasurementRow[],
): BodyMeasurementRow[] {
  const map = new Map<string, BodyMeasurementRow>();
  const sorted = [...measurements].sort((a, b) =>
    b.measured_date.localeCompare(a.measured_date),
  );
  for (const row of sorted) {
    const key = row.measurement_type.trim().toLowerCase();
    if (!map.has(key)) {
      map.set(key, row);
    }
  }
  return Array.from(map.values()).sort((a, b) =>
    a.measurement_type.localeCompare(b.measurement_type),
  );
}

import { describe, expect, it } from "vitest";
import {
  buildHealthChartSeries,
  filterByDateRange,
  getLatestMeasurementByType,
} from "./metrics";
import type { BodyMeasurementRow } from "@/lib/supabase/database.types";

describe("health metrics helpers", () => {
  it("filters records by 7d, 30d, 90d, and all", () => {
    const records = [
      { record_date: "2026-12-27", value: 72, unit: "kg" },
      { record_date: "2026-12-22", value: 72.4, unit: "kg" },
      { record_date: "2026-12-01", value: 73, unit: "kg" },
      { record_date: "2026-09-01", value: 75, unit: "kg" },
    ];

    expect(filterByDateRange(records, (r) => r.record_date, "7d", "2026-12-27")).toHaveLength(2);
    expect(filterByDateRange(records, (r) => r.record_date, "30d", "2026-12-27")).toHaveLength(3);
    expect(filterByDateRange(records, (r) => r.record_date, "all", "2026-12-27")).toHaveLength(4);
  });

  it("builds chronological chart series", () => {
    const series = buildHealthChartSeries(
      [
        { record_date: "2026-12-25", value: 72.1, unit: "kg" },
        { record_date: "2026-12-20", value: 72.8, unit: "kg" },
      ],
      "30d",
      "2026-12-27",
    );
    expect(series.map((p) => p.date)).toEqual(["2026-12-20", "2026-12-25"]);
    expect(series[0].value).toBe(72.8);
  });

  it("returns the latest measurement per type case-insensitively", () => {
    const rows: BodyMeasurementRow[] = [
      {
        id: "1",
        user_id: "u1",
        measurement_type: "Waist",
        measured_date: "2026-12-01",
        value: 84,
        unit: "cm",
        notes: "",
        created_at: "",
        updated_at: "",
      },
      {
        id: "2",
        user_id: "u1",
        measurement_type: "waist",
        measured_date: "2026-12-25",
        value: 82.5,
        unit: "cm",
        notes: "",
        created_at: "",
        updated_at: "",
      },
      {
        id: "3",
        user_id: "u1",
        measurement_type: "Chest",
        measured_date: "2026-12-10",
        value: 98,
        unit: "cm",
        notes: "",
        created_at: "",
        updated_at: "",
      },
    ];

    const latest = getLatestMeasurementByType(rows);
    expect(latest).toHaveLength(2);
    expect(latest.find((r) => r.measurement_type.toLowerCase() === "waist")?.value).toBe(82.5);
  });
});

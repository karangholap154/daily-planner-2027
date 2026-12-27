import { describe, expect, it } from "vitest";
import {
  buildSalaryProgressionSeries,
  calculateCompensationChangePct,
  formatTenureLabel,
} from "./metrics";

describe("career metrics", () => {
  it("calculates appraisal percentage change cleanly", () => {
    expect(calculateCompensationChangePct(1000000, 1185000)).toBe(18.5);
    expect(calculateCompensationChangePct(1200000, 1200000)).toBe(0);
    expect(calculateCompensationChangePct(null, 1000000)).toBeNull();
    expect(calculateCompensationChangePct(0, 1000000)).toBeNull();
  });

  it("formats employment tenure accurately across years and months", () => {
    expect(formatTenureLabel("2024-06-01", "2026-12-27", "2026-12-27")).toBe(
      "2 yr 6 mo",
    );
    expect(formatTenureLabel("2026-01-15", null, "2026-04-15")).toBe("3 mo");
    expect(formatTenureLabel("2025-12-01", "2026-12-01", "2026-12-27")).toBe(
      "1 yr",
    );
  });

  it("builds chronological salary progression points", () => {
    const series = buildSalaryProgressionSeries(
      [
        {
          effective_date: "2026-04-01",
          new_compensation: 1500000,
          employment_id: "e1",
        },
        {
          effective_date: "2025-04-01",
          new_compensation: 1200000,
          employment_id: "e1",
        },
      ],
      [{ id: "e1", company: "Acme" }],
    );

    expect(series.map((p) => p.compensation)).toEqual([1200000, 1500000]);
    expect(series[0].company).toBe("Acme");
  });
});

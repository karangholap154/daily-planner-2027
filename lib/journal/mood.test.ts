import { describe, expect, it } from "vitest";
import { aggregateMoodCounts } from "./mood";

describe("aggregateMoodCounts", () => {
  it("counts moods within a date window without exposing entry text", () => {
    const agg = aggregateMoodCounts(
      [
        { entry_date: "2026-12-21", mood: "great" },
        { entry_date: "2026-12-22", mood: "good" },
        { entry_date: "2026-12-23", mood: "good" },
        { entry_date: "2026-12-24", mood: null },
        { entry_date: "2026-12-10", mood: "rough" }, // outside range
      ],
      "2026-12-21",
      "2026-12-27",
    );

    expect(agg.totalWithMood).toBe(3);
    expect(agg.counts.great).toBe(1);
    expect(agg.counts.good).toBe(2);
    expect(agg.counts.rough).toBe(0);
  });
});

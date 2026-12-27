import { describe, expect, it } from "vitest";
import {
  calculateTechnologyProgress,
  getRecentCompletedTopics,
} from "./progress";
import type { TechnologyWithTopics } from "@/lib/supabase/database.types";

describe("learning progress helpers", () => {
  it("calculates completed, remaining, and percentage safely", () => {
    expect(calculateTechnologyProgress([])).toEqual({
      completed: 0,
      remaining: 0,
      total: 0,
      percent: 0,
    });

    expect(
      calculateTechnologyProgress([
        { is_completed: true },
        { is_completed: true },
        { is_completed: false },
      ]),
    ).toEqual({
      completed: 2,
      remaining: 1,
      total: 3,
      percent: 67,
    });
  });

  it("sorts recent completed topics newest first", () => {
    const techs: TechnologyWithTopics[] = [
      {
        id: "t1",
        user_id: "u1",
        name: "PostgreSQL",
        category: "Databases",
        proficiency: "intermediate",
        status: "active",
        notes: "",
        created_at: "2026-12-01T00:00:00Z",
        updated_at: "2026-12-01T00:00:00Z",
        topics: [
          {
            id: "a",
            user_id: "u1",
            technology_id: "t1",
            title: "Indexes",
            is_completed: true,
            completed_at: "2026-12-20T10:00:00Z",
            sort_order: 0,
            created_at: "2026-12-01T00:00:00Z",
            updated_at: "2026-12-20T10:00:00Z",
          },
          {
            id: "b",
            user_id: "u1",
            technology_id: "t1",
            title: "Window functions",
            is_completed: true,
            completed_at: "2026-12-25T10:00:00Z",
            sort_order: 1,
            created_at: "2026-12-01T00:00:00Z",
            updated_at: "2026-12-25T10:00:00Z",
          },
          {
            id: "c",
            user_id: "u1",
            technology_id: "t1",
            title: "Partitioning",
            is_completed: false,
            completed_at: null,
            sort_order: 2,
            created_at: "2026-12-01T00:00:00Z",
            updated_at: "2026-12-01T00:00:00Z",
          },
        ],
      },
    ];

    const recent = getRecentCompletedTopics(techs);
    expect(recent.map((r) => r.topicTitle)).toEqual([
      "Window functions",
      "Indexes",
    ]);
  });
});

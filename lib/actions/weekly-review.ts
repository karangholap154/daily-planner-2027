"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { computeWeeklyReviewSnapshot } from "@/lib/dal/weekly-review";
import type { Json } from "@/lib/supabase/database.types";

const saveSchema = z.object({
  weekStart: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  weekEnd: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  timezone: z.string().min(1),
  achievements: z.string().trim().max(4000).default(""),
  improvements: z.string().trim().max(4000).default(""),
});

export interface ReviewActionResult {
  ok: boolean;
  message: string;
}

export async function saveWeeklyReviewAction(raw: {
  weekStart: string;
  weekEnd: string;
  timezone: string;
  achievements: string;
  improvements: string;
}): Promise<ReviewActionResult> {
  const parsed = saveSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, message: "Check weekly review fields." };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) {
    return { ok: false, message: "Your session expired. Sign in again." };
  }

  const snapshot = await computeWeeklyReviewSnapshot(
    parsed.data.weekStart,
    parsed.data.weekEnd,
    parsed.data.timezone,
  );

  const { error } = await supabase.from("weekly_reviews").upsert(
    {
      user_id: user.id,
      week_start: parsed.data.weekStart,
      week_end: parsed.data.weekEnd,
      overall_score: snapshot.score.overallScore,
      snapshot: snapshot as unknown as Json,
      achievements: parsed.data.achievements,
      improvements: parsed.data.improvements,
    },
    { onConflict: "user_id,week_start" },
  );

  if (error) {
    return {
      ok: false,
      message:
        error.code === "PGRST205" || error.code === "42P01"
          ? "Run supabase/migrations/20261227000010_phase10_weekly_review.sql in your Supabase SQL Editor first."
          : error.message || "Could not save weekly review snapshot.",
    };
  }

  revalidatePath("/weekly-review");
  revalidatePath("/dashboard");
  return { ok: true, message: "Weekly review snapshot saved" };
}

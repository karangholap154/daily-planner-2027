"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { calculateFiProjection } from "@/lib/finance/fi";
import {
  fiAssumptionsSchema,
  fiSnapshotLabelSchema,
  type FiAssumptionsInput,
} from "@/lib/validation/fi";

export interface FiActionResult {
  ok: boolean;
  message: string;
}

function mapError(error: { code?: string; message?: string }): string {
  if (error.code === "PGRST205" || error.code === "42P01") {
    return "Run supabase/migrations/20261227000005_phase5_fi.sql in your Supabase SQL Editor first.";
  }
  return error.message || "Could not complete this action. Try again.";
}

async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  return { supabase, user: error || !user ? null : user };
}

export async function saveFiAssumptionsAction(
  raw: FiAssumptionsInput,
): Promise<FiActionResult> {
  const parsed = fiAssumptionsSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Check FI assumptions.",
    };
  }

  const { supabase, user } = await requireUser();
  if (!user) return { ok: false, message: "Your session expired. Sign in again." };

  const d = parsed.data;
  const { error } = await supabase.from("fi_assumptions").upsert(
    {
      user_id: user.id,
      current_age: d.current_age,
      target_fi_age: d.target_fi_age,
      monthly_expenses: d.monthly_expenses,
      annual_inflation_pct: d.annual_inflation_pct,
      current_corpus: d.current_corpus,
      monthly_contribution: d.monthly_contribution,
      annual_return_pct: d.annual_return_pct,
      withdrawal_rate_pct: d.withdrawal_rate_pct,
    },
    { onConflict: "user_id" },
  );

  if (error) return { ok: false, message: mapError(error) };

  revalidatePath("/finance");
  return { ok: true, message: "FI assumptions saved" };
}

export async function saveFiProjectionSnapshotAction(
  rawLabel: string,
  rawAssumptions: FiAssumptionsInput,
  currentYear: number,
  todayIso: string,
): Promise<FiActionResult> {
  const labelParsed = fiSnapshotLabelSchema.safeParse(rawLabel);
  if (!labelParsed.success) {
    return {
      ok: false,
      message: labelParsed.error.issues[0]?.message ?? "Enter a snapshot label.",
    };
  }
  const parsed = fiAssumptionsSchema.safeParse(rawAssumptions);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Check FI assumptions.",
    };
  }

  const { supabase, user } = await requireUser();
  if (!user) return { ok: false, message: "Your session expired. Sign in again." };

  const d = parsed.data;
  const result = calculateFiProjection(d, currentYear);

  const { error } = await supabase.from("fi_projection_snapshots").insert({
    user_id: user.id,
    label: labelParsed.data,
    snapshot_date: todayIso,
    current_age: d.current_age,
    target_fi_age: d.target_fi_age,
    monthly_expenses: d.monthly_expenses,
    annual_inflation_pct: d.annual_inflation_pct,
    current_corpus: d.current_corpus,
    monthly_contribution: d.monthly_contribution,
    annual_return_pct: d.annual_return_pct,
    withdrawal_rate_pct: d.withdrawal_rate_pct,
    estimated_fi_corpus: result.targetFiCorpusAtTarget,
    estimated_fi_age: result.base.reachedFiAge,
  });

  if (error) return { ok: false, message: mapError(error) };

  revalidatePath("/finance");
  return { ok: true, message: "Projection snapshot saved" };
}

export async function deleteFiProjectionSnapshotAction(
  snapshotId: string,
): Promise<FiActionResult> {
  const { supabase, user } = await requireUser();
  if (!user) return { ok: false, message: "Your session expired. Sign in again." };

  const { error } = await supabase
    .from("fi_projection_snapshots")
    .delete()
    .eq("id", snapshotId)
    .eq("user_id", user.id);

  if (error) return { ok: false, message: mapError(error) };

  revalidatePath("/finance");
  return { ok: true, message: "Projection snapshot deleted" };
}

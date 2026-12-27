import "server-only";
import { createClient } from "@/lib/supabase/server";
import { getAuthenticatedUser } from "@/lib/dal/auth";
import type {
  FiAssumptionsRow,
  FiProjectionSnapshotRow,
} from "@/lib/supabase/database.types";

export interface FiData {
  assumptions: FiAssumptionsRow | null;
  snapshots: FiProjectionSnapshotRow[];
  fiLoadError: string | null;
}

export async function getFiData(): Promise<FiData> {
  const user = await getAuthenticatedUser();
  const supabase = await createClient();

  const [assumptionsRes, snapshotsRes] = await Promise.all([
    supabase
      .from("fi_assumptions")
      .select(
        "id, user_id, current_age, target_fi_age, monthly_expenses, annual_inflation_pct, current_corpus, monthly_contribution, annual_return_pct, withdrawal_rate_pct, created_at, updated_at",
      )
      .eq("user_id", user.id)
      .maybeSingle(),
    supabase
      .from("fi_projection_snapshots")
      .select(
        "id, user_id, label, snapshot_date, current_age, target_fi_age, monthly_expenses, annual_inflation_pct, current_corpus, monthly_contribution, annual_return_pct, withdrawal_rate_pct, estimated_fi_corpus, estimated_fi_age, created_at",
      )
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
  ]);

  const error = assumptionsRes.error ?? snapshotsRes.error;
  if (error) {
    return {
      assumptions: null,
      snapshots: [],
      fiLoadError:
        error.code === "PGRST205" || error.code === "42P01"
          ? "Phase 5 tables have not been created yet. Run supabase/migrations/20261227000005_phase5_fi.sql in your Supabase SQL Editor."
          : "Could not load FI calculator data right now.",
    };
  }

  return {
    assumptions: assumptionsRes.data
      ? {
          ...assumptionsRes.data,
          monthly_expenses: Number(assumptionsRes.data.monthly_expenses),
          annual_inflation_pct: Number(assumptionsRes.data.annual_inflation_pct),
          current_corpus: Number(assumptionsRes.data.current_corpus),
          monthly_contribution: Number(assumptionsRes.data.monthly_contribution),
          annual_return_pct: Number(assumptionsRes.data.annual_return_pct),
          withdrawal_rate_pct: Number(assumptionsRes.data.withdrawal_rate_pct),
        }
      : null,
    snapshots: (snapshotsRes.data ?? []).map((s) => ({
      ...s,
      monthly_expenses: Number(s.monthly_expenses),
      annual_inflation_pct: Number(s.annual_inflation_pct),
      current_corpus: Number(s.current_corpus),
      monthly_contribution: Number(s.monthly_contribution),
      annual_return_pct: Number(s.annual_return_pct),
      withdrawal_rate_pct: Number(s.withdrawal_rate_pct),
      estimated_fi_corpus: Number(s.estimated_fi_corpus),
      estimated_fi_age:
        s.estimated_fi_age === null ? null : Number(s.estimated_fi_age),
    })),
    fiLoadError: null,
  };
}

"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import {
  emergencyFundSchema,
  financialSnapshotSchema,
  savingsContributionSchema,
  savingsGoalSchema,
  type EmergencyFundInput,
  type FinancialSnapshotInput,
  type SavingsContributionInput,
  type SavingsGoalInput,
} from "@/lib/validation/finance-savings";

export interface SavingsActionResult {
  ok: boolean;
  message: string;
  id?: string;
}

function mapError(error: { code?: string; message?: string }): string {
  if (error.code === "PGRST205" || error.code === "42P01") {
    return "Run supabase/migrations/20261227000004_phase4_finance.sql in your Supabase SQL Editor first.";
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

function revalidateFinance() {
  revalidatePath("/finance");
  revalidatePath("/dashboard");
}

export async function upsertEmergencyFundAction(
  raw: EmergencyFundInput,
): Promise<SavingsActionResult> {
  const parsed = emergencyFundSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Check emergency fund fields.",
    };
  }

  const { supabase, user } = await requireUser();
  if (!user) return { ok: false, message: "Your session expired. Sign in again." };

  const d = parsed.data;
  const { error } = await supabase.from("emergency_fund").upsert(
    {
      user_id: user.id,
      target_amount: d.target_amount,
      opening_balance: d.opening_balance,
      notes: d.notes,
    },
    { onConflict: "user_id" },
  );

  if (error) return { ok: false, message: mapError(error) };

  revalidateFinance();
  return { ok: true, message: "Emergency fund saved" };
}

export async function createSavingsGoalAction(
  raw: SavingsGoalInput,
): Promise<SavingsActionResult> {
  const parsed = savingsGoalSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Check savings goal fields.",
    };
  }

  const { supabase, user } = await requireUser();
  if (!user) return { ok: false, message: "Your session expired. Sign in again." };

  const d = parsed.data;
  const { data, error } = await supabase
    .from("savings_goals")
    .insert({
      user_id: user.id,
      name: d.name,
      target_amount: d.target_amount,
      opening_balance: d.opening_balance,
      target_date: d.target_date,
      notes: d.notes,
      status: d.status,
    })
    .select("id")
    .single();

  if (error || !data) {
    return {
      ok: false,
      message: mapError(error ?? { message: "Could not create savings goal." }),
    };
  }

  revalidateFinance();
  return { ok: true, id: data.id, message: "Savings goal added" };
}

export async function updateSavingsGoalAction(
  goalId: string,
  raw: SavingsGoalInput,
): Promise<SavingsActionResult> {
  const parsed = savingsGoalSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Check savings goal fields.",
    };
  }

  const { supabase, user } = await requireUser();
  if (!user) return { ok: false, message: "Your session expired. Sign in again." };

  const d = parsed.data;
  const { error } = await supabase
    .from("savings_goals")
    .update({
      name: d.name,
      target_amount: d.target_amount,
      opening_balance: d.opening_balance,
      target_date: d.target_date,
      notes: d.notes,
      status: d.status,
    })
    .eq("id", goalId)
    .eq("user_id", user.id);

  if (error) return { ok: false, message: mapError(error) };

  revalidateFinance();
  return { ok: true, id: goalId, message: "Savings goal updated" };
}

export async function deleteSavingsGoalAction(
  goalId: string,
): Promise<SavingsActionResult> {
  const { supabase, user } = await requireUser();
  if (!user) return { ok: false, message: "Your session expired. Sign in again." };

  const { error } = await supabase
    .from("savings_goals")
    .delete()
    .eq("id", goalId)
    .eq("user_id", user.id);

  if (error) return { ok: false, message: mapError(error) };

  revalidateFinance();
  return { ok: true, message: "Savings goal deleted" };
}

export async function createSavingsContributionAction(
  raw: SavingsContributionInput,
): Promise<SavingsActionResult> {
  const parsed = savingsContributionSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Check contribution fields.",
    };
  }

  const { supabase, user } = await requireUser();
  if (!user) return { ok: false, message: "Your session expired. Sign in again." };

  const d = parsed.data;
  const signedAmount = d.direction === "withdrawal" ? -Math.abs(d.amount) : Math.abs(d.amount);

  const { data, error } = await supabase
    .from("savings_contributions")
    .insert({
      user_id: user.id,
      target_type: d.target_type,
      savings_goal_id: d.target_type === "savings_goal" ? d.savings_goal_id : null,
      amount: signedAmount,
      contribution_date: d.contribution_date,
      notes: d.notes,
    })
    .select("id")
    .single();

  if (error || !data) {
    return {
      ok: false,
      message: mapError(error ?? { message: "Could not record contribution." }),
    };
  }

  revalidateFinance();
  return {
    ok: true,
    id: data.id,
    message: d.direction === "withdrawal" ? "Withdrawal recorded" : "Contribution recorded",
  };
}

export async function deleteSavingsContributionAction(
  contributionId: string,
): Promise<SavingsActionResult> {
  const { supabase, user } = await requireUser();
  if (!user) return { ok: false, message: "Your session expired. Sign in again." };

  const { error } = await supabase
    .from("savings_contributions")
    .delete()
    .eq("id", contributionId)
    .eq("user_id", user.id);

  if (error) return { ok: false, message: mapError(error) };

  revalidateFinance();
  return { ok: true, message: "Entry removed" };
}

export async function upsertFinancialSnapshotAction(
  raw: FinancialSnapshotInput,
): Promise<SavingsActionResult> {
  const parsed = financialSnapshotSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Check snapshot fields.",
    };
  }

  const { supabase, user } = await requireUser();
  if (!user) return { ok: false, message: "Your session expired. Sign in again." };

  const d = parsed.data;
  const { error } = await supabase.from("financial_snapshots").upsert(
    {
      user_id: user.id,
      snapshot_date: d.snapshot_date,
      cash_savings: d.cash_savings,
      investments: d.investments,
      notes: d.notes,
    },
    { onConflict: "user_id,snapshot_date" },
  );

  if (error) return { ok: false, message: mapError(error) };

  revalidateFinance();
  return { ok: true, message: "Snapshot saved" };
}

export async function deleteFinancialSnapshotAction(
  snapshotId: string,
): Promise<SavingsActionResult> {
  const { supabase, user } = await requireUser();
  if (!user) return { ok: false, message: "Your session expired. Sign in again." };

  const { error } = await supabase
    .from("financial_snapshots")
    .delete()
    .eq("id", snapshotId)
    .eq("user_id", user.id);

  if (error) return { ok: false, message: mapError(error) };

  revalidateFinance();
  return { ok: true, message: "Snapshot deleted" };
}

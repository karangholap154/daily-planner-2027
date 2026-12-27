import "server-only";
import { createClient } from "@/lib/supabase/server";
import { getAuthenticatedUser } from "@/lib/dal/auth";
import type {
  BudgetRow,
  EmergencyFundRow,
  ExpenseCategoryRow,
  ExpenseRow,
  FinancialSnapshotRow,
  IncomeRow,
  SavingsContributionRow,
  SavingsGoalRow,
} from "@/lib/supabase/database.types";

export interface FinanceFullData {
  income: IncomeRow[];
  categories: ExpenseCategoryRow[];
  expenses: ExpenseRow[];
  budgets: BudgetRow[];
  emergencyFund: EmergencyFundRow | null;
  savingsGoals: SavingsGoalRow[];
  contributions: SavingsContributionRow[];
  snapshots: FinancialSnapshotRow[];
  loadError: string | null;
}

export async function getFinanceFullData(): Promise<FinanceFullData> {
  const user = await getAuthenticatedUser();
  const supabase = await createClient();

  const [
    incomeRes,
    categoriesRes,
    expensesRes,
    budgetsRes,
    efRes,
    goalsRes,
    contribRes,
    snapshotsRes,
  ] = await Promise.all([
    supabase
      .from("income_records")
      .select(
        "id, user_id, amount, received_date, source, notes, is_recurring, created_at, updated_at",
      )
      .eq("user_id", user.id)
      .order("received_date", { ascending: false })
      .order("created_at", { ascending: false }),
    supabase
      .from("expense_categories")
      .select(
        "id, user_id, name, is_default, is_archived, sort_order, created_at, updated_at",
      )
      .eq("user_id", user.id)
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true }),
    supabase
      .from("expense_records")
      .select(
        "id, user_id, amount, expense_date, category_id, description, notes, created_at, updated_at",
      )
      .eq("user_id", user.id)
      .order("expense_date", { ascending: false })
      .order("created_at", { ascending: false }),
    supabase
      .from("budgets")
      .select("id, user_id, month_start, category_id, amount, created_at, updated_at")
      .eq("user_id", user.id)
      .order("month_start", { ascending: false }),
    supabase
      .from("emergency_fund")
      .select("id, user_id, target_amount, opening_balance, notes, created_at, updated_at")
      .eq("user_id", user.id)
      .maybeSingle(),
    supabase
      .from("savings_goals")
      .select(
        "id, user_id, name, target_amount, opening_balance, target_date, notes, status, created_at, updated_at",
      )
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("savings_contributions")
      .select(
        "id, user_id, target_type, savings_goal_id, amount, contribution_date, notes, created_at",
      )
      .eq("user_id", user.id)
      .order("contribution_date", { ascending: false })
      .order("created_at", { ascending: false }),
    supabase
      .from("financial_snapshots")
      .select(
        "id, user_id, snapshot_date, cash_savings, investments, notes, created_at, updated_at",
      )
      .eq("user_id", user.id)
      .order("snapshot_date", { ascending: false }),
  ]);

  const firstError =
    incomeRes.error ??
    categoriesRes.error ??
    expensesRes.error ??
    budgetsRes.error ??
    efRes.error ??
    goalsRes.error ??
    contribRes.error ??
    snapshotsRes.error;

  if (firstError) {
    return {
      income: [],
      categories: [],
      expenses: [],
      budgets: [],
      emergencyFund: null,
      savingsGoals: [],
      contributions: [],
      snapshots: [],
      loadError:
        firstError.code === "PGRST205" || firstError.code === "42P01"
          ? "Phase 4 tables have not been created yet. Run supabase/migrations/20261227000004_phase4_finance.sql in your Supabase SQL Editor."
          : "We could not load your finance records right now. Try again.",
    };
  }

  return {
    income: (incomeRes.data ?? []).map((r) => ({ ...r, amount: Number(r.amount) })),
    categories: categoriesRes.data ?? [],
    expenses: (expensesRes.data ?? []).map((r) => ({ ...r, amount: Number(r.amount) })),
    budgets: (budgetsRes.data ?? []).map((b) => ({ ...b, amount: Number(b.amount) })),
    emergencyFund: efRes.data
      ? {
          ...efRes.data,
          target_amount: Number(efRes.data.target_amount),
          opening_balance: Number(efRes.data.opening_balance),
        }
      : null,
    savingsGoals: (goalsRes.data ?? []).map((g) => ({
      ...g,
      target_amount: Number(g.target_amount),
      opening_balance: Number(g.opening_balance),
    })),
    contributions: (contribRes.data ?? []).map((c) => ({
      ...c,
      amount: Number(c.amount),
    })),
    snapshots: (snapshotsRes.data ?? []).map((s) => ({
      ...s,
      cash_savings: Number(s.cash_savings),
      investments: Number(s.investments),
    })),
    loadError: null,
  };
}

// Keep alias so any caller importing getFinanceCoreData continues to work cleanly.
export const getFinanceCoreData = getFinanceFullData;

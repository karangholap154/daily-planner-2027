import "server-only";
import { createClient } from "@/lib/supabase/server";
import { getAuthenticatedUser } from "@/lib/dal/auth";
import type {
  BudgetRow,
  ExpenseCategoryRow,
  ExpenseRow,
  IncomeRow,
} from "@/lib/supabase/database.types";

export interface FinanceCoreData {
  income: IncomeRow[];
  categories: ExpenseCategoryRow[];
  expenses: ExpenseRow[];
  budgets: BudgetRow[];
  loadError: string | null;
}

export async function getFinanceCoreData(): Promise<FinanceCoreData> {
  const user = await getAuthenticatedUser();
  const supabase = await createClient();

  const [incomeRes, categoriesRes, expensesRes, budgetsRes] = await Promise.all([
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
  ]);

  const firstError =
    incomeRes.error ??
    categoriesRes.error ??
    expensesRes.error ??
    budgetsRes.error;

  if (firstError) {
    return {
      income: [],
      categories: [],
      expenses: [],
      budgets: [],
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
    loadError: null,
  };
}

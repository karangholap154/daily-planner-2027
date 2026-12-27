"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import {
  DEFAULT_EXPENSE_CATEGORIES,
  budgetUpsertSchema,
  expenseCategorySchema,
  expenseFormSchema,
  incomeFormSchema,
  type BudgetUpsertInput,
  type ExpenseFormInput,
  type IncomeFormInput,
} from "@/lib/validation/finance";

export interface FinanceActionResult {
  ok: boolean;
  message: string;
  id?: string;
}

function mapError(error: { code?: string; message?: string }): string {
  if (error.code === "PGRST205" || error.code === "42P01") {
    return "Run supabase/migrations/20261227000004_phase4_finance.sql in your Supabase SQL Editor first.";
  }
  if (error.code === "23505") {
    return "A record with that name already exists.";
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

export async function seedDefaultExpenseCategoriesAction(): Promise<FinanceActionResult> {
  const { supabase, user } = await requireUser();
  if (!user) return { ok: false, message: "Your session expired. Sign in again." };

  const { data: existing } = await supabase
    .from("expense_categories")
    .select("name")
    .eq("user_id", user.id);

  const existingLower = new Set(
    (existing ?? []).map((c) => c.name.trim().toLowerCase()),
  );
  const toInsert = DEFAULT_EXPENSE_CATEGORIES.map((name, idx) => ({
    user_id: user.id,
    name,
    is_default: true,
    sort_order: idx,
  })).filter((row) => !existingLower.has(row.name.toLowerCase()));

  if (toInsert.length === 0) {
    return { ok: true, message: "Default categories already present" };
  }

  const { error } = await supabase.from("expense_categories").insert(toInsert);
  if (error) return { ok: false, message: mapError(error) };

  revalidateFinance();
  return { ok: true, message: "Default categories added" };
}

export async function createExpenseCategoryAction(
  rawName: string,
): Promise<FinanceActionResult> {
  const parsed = expenseCategorySchema.safeParse({ name: rawName });
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Enter a category name.",
    };
  }

  const { supabase, user } = await requireUser();
  if (!user) return { ok: false, message: "Your session expired. Sign in again." };

  const { data, error } = await supabase
    .from("expense_categories")
    .insert({
      user_id: user.id,
      name: parsed.data.name,
      is_default: false,
      sort_order: 50,
    })
    .select("id")
    .single();

  if (error || !data) {
    return {
      ok: false,
      message: mapError(error ?? { message: "Could not add category." }),
    };
  }

  revalidateFinance();
  return { ok: true, id: data.id, message: "Category added" };
}

export async function setExpenseCategoryArchivedAction(
  categoryId: string,
  isArchived: boolean,
): Promise<FinanceActionResult> {
  const { supabase, user } = await requireUser();
  if (!user) return { ok: false, message: "Your session expired. Sign in again." };

  const { error } = await supabase
    .from("expense_categories")
    .update({ is_archived: isArchived })
    .eq("id", categoryId)
    .eq("user_id", user.id);

  if (error) return { ok: false, message: mapError(error) };

  revalidateFinance();
  return {
    ok: true,
    message: isArchived ? "Category archived" : "Category restored",
  };
}

export async function createIncomeAction(
  raw: IncomeFormInput,
): Promise<FinanceActionResult> {
  const parsed = incomeFormSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Check income fields.",
    };
  }

  const { supabase, user } = await requireUser();
  if (!user) return { ok: false, message: "Your session expired. Sign in again." };

  const d = parsed.data;
  const { data, error } = await supabase
    .from("income_records")
    .insert({
      user_id: user.id,
      amount: d.amount,
      received_date: d.received_date,
      source: d.source,
      notes: d.notes,
      is_recurring: d.is_recurring,
    })
    .select("id")
    .single();

  if (error || !data) {
    return {
      ok: false,
      message: mapError(error ?? { message: "Could not record income." }),
    };
  }

  revalidateFinance();
  return { ok: true, id: data.id, message: "Income added" };
}

export async function updateIncomeAction(
  incomeId: string,
  raw: IncomeFormInput,
): Promise<FinanceActionResult> {
  const parsed = incomeFormSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Check income fields.",
    };
  }

  const { supabase, user } = await requireUser();
  if (!user) return { ok: false, message: "Your session expired. Sign in again." };

  const d = parsed.data;
  const { error } = await supabase
    .from("income_records")
    .update({
      amount: d.amount,
      received_date: d.received_date,
      source: d.source,
      notes: d.notes,
      is_recurring: d.is_recurring,
    })
    .eq("id", incomeId)
    .eq("user_id", user.id);

  if (error) return { ok: false, message: mapError(error) };

  revalidateFinance();
  return { ok: true, id: incomeId, message: "Income updated" };
}

export async function deleteIncomeAction(
  incomeId: string,
): Promise<FinanceActionResult> {
  const { supabase, user } = await requireUser();
  if (!user) return { ok: false, message: "Your session expired. Sign in again." };

  const { error } = await supabase
    .from("income_records")
    .delete()
    .eq("id", incomeId)
    .eq("user_id", user.id);

  if (error) return { ok: false, message: mapError(error) };

  revalidateFinance();
  return { ok: true, message: "Income deleted" };
}

export async function createExpenseAction(
  raw: ExpenseFormInput,
): Promise<FinanceActionResult> {
  const parsed = expenseFormSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Check expense fields.",
    };
  }

  const { supabase, user } = await requireUser();
  if (!user) return { ok: false, message: "Your session expired. Sign in again." };

  const d = parsed.data;
  const { data, error } = await supabase
    .from("expense_records")
    .insert({
      user_id: user.id,
      amount: d.amount,
      expense_date: d.expense_date,
      category_id: d.category_id,
      description: d.description,
      notes: d.notes,
    })
    .select("id")
    .single();

  if (error || !data) {
    return {
      ok: false,
      message: mapError(error ?? { message: "Could not record expense." }),
    };
  }

  revalidateFinance();
  return { ok: true, id: data.id, message: "Expense added" };
}

export async function updateExpenseAction(
  expenseId: string,
  raw: ExpenseFormInput,
): Promise<FinanceActionResult> {
  const parsed = expenseFormSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Check expense fields.",
    };
  }

  const { supabase, user } = await requireUser();
  if (!user) return { ok: false, message: "Your session expired. Sign in again." };

  const d = parsed.data;
  const { error } = await supabase
    .from("expense_records")
    .update({
      amount: d.amount,
      expense_date: d.expense_date,
      category_id: d.category_id,
      description: d.description,
      notes: d.notes,
    })
    .eq("id", expenseId)
    .eq("user_id", user.id);

  if (error) return { ok: false, message: mapError(error) };

  revalidateFinance();
  return { ok: true, id: expenseId, message: "Expense updated" };
}

export async function deleteExpenseAction(
  expenseId: string,
): Promise<FinanceActionResult> {
  const { supabase, user } = await requireUser();
  if (!user) return { ok: false, message: "Your session expired. Sign in again." };

  const { error } = await supabase
    .from("expense_records")
    .delete()
    .eq("id", expenseId)
    .eq("user_id", user.id);

  if (error) return { ok: false, message: mapError(error) };

  revalidateFinance();
  return { ok: true, message: "Expense deleted" };
}

export async function upsertBudgetAction(
  raw: BudgetUpsertInput,
): Promise<FinanceActionResult> {
  const parsed = budgetUpsertSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Check budget fields.",
    };
  }

  const { supabase, user } = await requireUser();
  if (!user) return { ok: false, message: "Your session expired. Sign in again." };

  const d = parsed.data;

  // Partial unique indexes don't work with standard PostgREST onConflict column lists
  // for NULL category_id, so look up existing row explicitly and insert/update cleanly.
  const lookup = supabase
    .from("budgets")
    .select("id")
    .eq("user_id", user.id)
    .eq("month_start", d.month_start);

  const { data: existing } =
    d.category_id === null
      ? await lookup.is("category_id", null).maybeSingle()
      : await lookup.eq("category_id", d.category_id).maybeSingle();

  if (existing) {
    const { error } = await supabase
      .from("budgets")
      .update({ amount: d.amount })
      .eq("id", existing.id)
      .eq("user_id", user.id);

    if (error) return { ok: false, message: mapError(error) };
  } else {
    const { error } = await supabase.from("budgets").insert({
      user_id: user.id,
      month_start: d.month_start,
      category_id: d.category_id,
      amount: d.amount,
    });

    if (error) return { ok: false, message: mapError(error) };
  }

  revalidateFinance();
  return { ok: true, message: "Budget saved" };
}

export async function deleteBudgetAction(
  budgetId: string,
): Promise<FinanceActionResult> {
  const { supabase, user } = await requireUser();
  if (!user) return { ok: false, message: "Your session expired. Sign in again." };

  const { error } = await supabase
    .from("budgets")
    .delete()
    .eq("id", budgetId)
    .eq("user_id", user.id);

  if (error) return { ok: false, message: mapError(error) };

  revalidateFinance();
  return { ok: true, message: "Budget removed" };
}

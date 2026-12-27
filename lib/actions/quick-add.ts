"use server";

import { getTodayIsoInTimezone } from "@/lib/planning/rules";
import { createClient } from "@/lib/supabase/server";
import type { HabitLogStatus } from "@/lib/supabase/database.types";
import { DEFAULT_CURRENCY, DEFAULT_TIMEZONE } from "@/lib/constants";

export interface QuickAddExpenseCategory {
  id: string;
  name: string;
}

export interface QuickAddHabit {
  id: string;
  name: string;
  category: string;
  todayStatus: HabitLogStatus | null;
}

export interface QuickAddContextResult {
  ok: boolean;
  error: string | null;
  todayIso: string;
  currency: string;
  expenseCategories: QuickAddExpenseCategory[];
  habits: QuickAddHabit[];
}

/**
 * Loads lightweight lookup data needed for inline Quick Add forms
 * (expense categories, active habits + today's log status, user timezone/currency).
 * Never queries journal entries.
 */
export async function loadQuickAddContextAction(): Promise<QuickAddContextResult> {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  const fallbackToday = getTodayIsoInTimezone(new Date(), DEFAULT_TIMEZONE);
  if (authError || !user) {
    return {
      ok: false,
      error: "Your session expired. Sign in again.",
      todayIso: fallbackToday,
      currency: DEFAULT_CURRENCY,
      expenseCategories: [],
      habits: [],
    };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("timezone, currency")
    .eq("id", user.id)
    .maybeSingle();

  const timezone = profile?.timezone || DEFAULT_TIMEZONE;
  const currency = profile?.currency || DEFAULT_CURRENCY;
  const todayIso = getTodayIsoInTimezone(new Date(), timezone);

  const [categoriesRes, habitsRes, logsRes] = await Promise.all([
    supabase
      .from("expense_categories")
      .select("id, name")
      .eq("user_id", user.id)
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true }),
    supabase
      .from("habits")
      .select("id, name, category")
      .eq("user_id", user.id)
      .eq("is_archived", false)
      .order("name", { ascending: true }),
    supabase
      .from("habit_logs")
      .select("habit_id, status")
      .eq("user_id", user.id)
      .eq("log_date", todayIso),
  ]);

  const statusByHabit = new Map<string, HabitLogStatus>();
  for (const log of logsRes.data ?? []) {
    statusByHabit.set(log.habit_id, log.status);
  }

  return {
    ok: true,
    error: null,
    todayIso,
    currency,
    expenseCategories: categoriesRes.data ?? [],
    habits: (habitsRes.data ?? []).map((h) => ({
      id: h.id,
      name: h.name,
      category: h.category,
      todayStatus: statusByHabit.get(h.id) ?? null,
    })),
  };
}

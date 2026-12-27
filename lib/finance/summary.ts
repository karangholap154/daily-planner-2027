import type {
  BudgetRow,
  ExpenseCategoryRow,
  ExpenseRow,
  IncomeRow,
} from "@/lib/supabase/database.types";
import { formatDateUtcToIso, parseIsoDateUtc } from "@/lib/planning/rules";

export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function getMonthKey(isoDate: string): string {
  return isoDate.slice(0, 7); // YYYY-MM
}

export function getMonthStartIso(monthKey: string): string {
  return `${monthKey}-01`;
}

export function shiftMonthKey(monthKey: string, delta: number): string {
  const dt = parseIsoDateUtc(`${monthKey}-01`);
  const shifted = new Date(
    Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth() + delta, 1),
  );
  return formatDateUtcToIso(shifted).slice(0, 7);
}

export function formatMonthLabel(monthKey: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "UTC",
    month: "long",
    year: "numeric",
  }).format(parseIsoDateUtc(`${monthKey}-01`));
}

export interface MonthlyFinanceSummary {
  monthKey: string;
  incomeTotal: number;
  expenseTotal: number;
  netDifference: number;
  overallBudget: number | null;
  budgetRemaining: number | null;
  budgetUsedPercent: number | null;
  isOverBudget: boolean;
}

export function calculateMonthlySummary(
  monthKey: string,
  income: Pick<IncomeRow, "amount" | "received_date">[],
  expenses: Pick<ExpenseRow, "amount" | "expense_date">[],
  budgets: Pick<BudgetRow, "month_start" | "category_id" | "amount">[],
): MonthlyFinanceSummary {
  const monthStart = getMonthStartIso(monthKey);
  const incomeTotal = roundMoney(
    income
      .filter((r) => r.received_date.startsWith(monthKey))
      .reduce((acc, r) => acc + Number(r.amount), 0),
  );
  const expenseTotal = roundMoney(
    expenses
      .filter((r) => r.expense_date.startsWith(monthKey))
      .reduce((acc, r) => acc + Number(r.amount), 0),
  );
  const netDifference = roundMoney(incomeTotal - expenseTotal);

  const overallBudgetRow = budgets.find(
    (b) => b.month_start === monthStart && b.category_id === null,
  );
  const overallBudget =
    overallBudgetRow !== undefined ? roundMoney(Number(overallBudgetRow.amount)) : null;

  const budgetRemaining =
    overallBudget !== null ? roundMoney(overallBudget - expenseTotal) : null;
  const budgetUsedPercent =
    overallBudget !== null && overallBudget > 0
      ? Math.round((expenseTotal / overallBudget) * 100)
      : null;

  return {
    monthKey,
    incomeTotal,
    expenseTotal,
    netDifference,
    overallBudget,
    budgetRemaining,
    budgetUsedPercent,
    isOverBudget: overallBudget !== null && expenseTotal > overallBudget,
  };
}

export interface CategorySpendItem {
  categoryId: string;
  categoryName: string;
  spent: number;
  budget: number | null;
  remaining: number | null;
  usedPercent: number | null;
  sharePercent: number;
  isOverBudget: boolean;
}

export function calculateCategoryBreakdown(
  monthKey: string,
  categories: Pick<ExpenseCategoryRow, "id" | "name">[],
  expenses: Pick<ExpenseRow, "amount" | "expense_date" | "category_id">[],
  budgets: Pick<BudgetRow, "month_start" | "category_id" | "amount">[],
): CategorySpendItem[] {
  const monthStart = getMonthStartIso(monthKey);
  const spentMap = new Map<string, number>();
  let totalSpent = 0;

  for (const exp of expenses) {
    if (!exp.expense_date.startsWith(monthKey)) continue;
    const amt = Number(exp.amount);
    spentMap.set(exp.category_id, roundMoney((spentMap.get(exp.category_id) ?? 0) + amt));
    totalSpent = roundMoney(totalSpent + amt);
  }

  const budgetMap = new Map<string, number>();
  for (const b of budgets) {
    if (b.month_start !== monthStart || b.category_id === null) continue;
    budgetMap.set(b.category_id, roundMoney(Number(b.amount)));
  }

  const items: CategorySpendItem[] = [];
  for (const cat of categories) {
    const spent = spentMap.get(cat.id) ?? 0;
    const budget = budgetMap.get(cat.id) ?? null;
    if (spent === 0 && budget === null) continue;

    items.push({
      categoryId: cat.id,
      categoryName: cat.name,
      spent,
      budget,
      remaining: budget !== null ? roundMoney(budget - spent) : null,
      usedPercent:
        budget !== null && budget > 0 ? Math.round((spent / budget) * 100) : null,
      sharePercent: totalSpent > 0 ? Math.round((spent / totalSpent) * 100) : 0,
      isOverBudget: budget !== null && spent > budget,
    });
  }

  return items.sort((a, b) => b.spent - a.spent || a.categoryName.localeCompare(b.categoryName));
}

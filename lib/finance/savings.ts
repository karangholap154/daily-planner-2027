import type {
  EmergencyFundRow,
  ExpenseRow,
  FinancialSnapshotRow,
  IncomeRow,
  SavingsContributionRow,
  SavingsGoalRow,
} from "@/lib/supabase/database.types";
import { parseIsoDateUtc } from "@/lib/planning/rules";
import { roundMoney, shiftMonthKey } from "./summary";

export interface DerivedFundProgress {
  targetAmount: number;
  openingBalance: number;
  contributionsNet: number;
  currentAmount: number;
  remainingAmount: number;
  percentComplete: number;
}

export function calculateEmergencyFundProgress(
  fund: Pick<EmergencyFundRow, "target_amount" | "opening_balance"> | null,
  contributions: Pick<
    SavingsContributionRow,
    "target_type" | "amount"
  >[],
): DerivedFundProgress {
  const targetAmount = roundMoney(Number(fund?.target_amount ?? 0));
  const openingBalance = roundMoney(Number(fund?.opening_balance ?? 0));
  const contributionsNet = roundMoney(
    contributions
      .filter((c) => c.target_type === "emergency_fund")
      .reduce((acc, c) => acc + Number(c.amount), 0),
  );
  const currentAmount = roundMoney(openingBalance + contributionsNet);
  const remainingAmount = roundMoney(Math.max(0, targetAmount - currentAmount));
  const percentComplete =
    targetAmount > 0 ? Math.min(100, Math.round((currentAmount / targetAmount) * 100)) : 0;

  return {
    targetAmount,
    openingBalance,
    contributionsNet,
    currentAmount,
    remainingAmount,
    percentComplete,
  };
}

export function calculateSavingsGoalProgress(
  goal: Pick<SavingsGoalRow, "id" | "target_amount" | "opening_balance">,
  contributions: Pick<
    SavingsContributionRow,
    "target_type" | "savings_goal_id" | "amount"
  >[],
): DerivedFundProgress {
  const targetAmount = roundMoney(Number(goal.target_amount));
  const openingBalance = roundMoney(Number(goal.opening_balance));
  const contributionsNet = roundMoney(
    contributions
      .filter(
        (c) =>
          c.target_type === "savings_goal" && c.savings_goal_id === goal.id,
      )
      .reduce((acc, c) => acc + Number(c.amount), 0),
  );
  const currentAmount = roundMoney(openingBalance + contributionsNet);
  const remainingAmount = roundMoney(Math.max(0, targetAmount - currentAmount));
  const percentComplete =
    targetAmount > 0 ? Math.min(100, Math.round((currentAmount / targetAmount) * 100)) : 0;

  return {
    targetAmount,
    openingBalance,
    contributionsNet,
    currentAmount,
    remainingAmount,
    percentComplete,
  };
}

export interface SnapshotTotals {
  cashSavings: number;
  investments: number;
  totalAssets: number;
}

export function calculateSnapshotTotals(
  snapshot: Pick<FinancialSnapshotRow, "cash_savings" | "investments">,
): SnapshotTotals {
  const cashSavings = roundMoney(Number(snapshot.cash_savings));
  const investments = roundMoney(Number(snapshot.investments));
  return {
    cashSavings,
    investments,
    totalAssets: roundMoney(cashSavings + investments),
  };
}

export interface MonthlyTrendPoint {
  monthKey: string;
  label: string;
  income: number;
  expenses: number;
  net: number;
}

export function buildMonthlyTrendSeries(
  anchorMonthKey: string,
  monthCount: number,
  income: Pick<IncomeRow, "amount" | "received_date">[],
  expenses: Pick<ExpenseRow, "amount" | "expense_date">[],
): MonthlyTrendPoint[] {
  const points: MonthlyTrendPoint[] = [];

  for (let i = monthCount - 1; i >= 0; i -= 1) {
    const key = shiftMonthKey(anchorMonthKey, -i);
    const label = new Intl.DateTimeFormat("en-GB", {
      timeZone: "UTC",
      month: "short",
    }).format(parseIsoDateUtc(`${key}-01`));

    const monthIncome = roundMoney(
      income
        .filter((r) => r.received_date.startsWith(key))
        .reduce((acc, r) => acc + Number(r.amount), 0),
    );
    const monthExpenses = roundMoney(
      expenses
        .filter((r) => r.expense_date.startsWith(key))
        .reduce((acc, r) => acc + Number(r.amount), 0),
    );

    points.push({
      monthKey: key,
      label,
      income: monthIncome,
      expenses: monthExpenses,
      net: roundMoney(monthIncome - monthExpenses),
    });
  }

  return points;
}

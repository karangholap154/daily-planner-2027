import { describe, expect, it } from "vitest";
import {
  calculateCategoryBreakdown,
  calculateMonthlySummary,
  roundMoney,
  shiftMonthKey,
} from "./summary";

describe("finance summary reconciliation", () => {
  const income = [
    { amount: 85000, received_date: "2026-12-01" },
    { amount: 5000.5, received_date: "2026-12-15" },
    { amount: 80000, received_date: "2026-11-01" }, // previous month excluded
  ];

  const expenses = [
    { amount: 12000, expense_date: "2026-12-02", category_id: "c1" },
    { amount: 3400.25, expense_date: "2026-12-10", category_id: "c1" },
    { amount: 8000, expense_date: "2026-12-12", category_id: "c2" },
    { amount: 9000, expense_date: "2026-11-28", category_id: "c1" }, // previous month excluded
  ];

  const budgets = [
    { month_start: "2026-12-01", category_id: null, amount: 25000 },
    { month_start: "2026-12-01", category_id: "c1", amount: 15000 },
    { month_start: "2026-12-01", category_id: "c2", amount: 10000 },
  ];

  it("reconciles monthly income, expenses, net difference, and overall budget", () => {
    const summary = calculateMonthlySummary("2026-12", income, expenses, budgets);
    expect(summary.incomeTotal).toBe(90000.5);
    expect(summary.expenseTotal).toBe(23400.25);
    expect(summary.netDifference).toBe(66600.25);
    expect(summary.overallBudget).toBe(25000);
    expect(summary.budgetRemaining).toBe(1599.75);
    expect(summary.budgetUsedPercent).toBe(94);
    expect(summary.isOverBudget).toBe(false);
  });

  it("detects over-budget categories accurately", () => {
    const breakdown = calculateCategoryBreakdown(
      "2026-12",
      [
        { id: "c1", name: "Food" },
        { id: "c2", name: "Bills" },
        { id: "c3", name: "Shopping" },
      ],
      expenses,
      budgets,
    );

    expect(breakdown).toHaveLength(2); // Shopping excluded (0 spent & no budget)
    expect(breakdown[0].categoryName).toBe("Food");
    expect(breakdown[0].spent).toBe(15400.25);
    expect(breakdown[0].remaining).toBe(-400.25);
    expect(breakdown[0].isOverBudget).toBe(true);
    expect(breakdown[1].categoryName).toBe("Bills");
    expect(breakdown[1].isOverBudget).toBe(false);
  });

  it("shifts month keys cleanly across year boundaries and avoids float drift", () => {
    expect(shiftMonthKey("2026-12", 1)).toBe("2027-01");
    expect(shiftMonthKey("2027-01", -1)).toBe("2026-12");
    expect(roundMoney(0.1 + 0.2)).toBe(0.3);
  });
});

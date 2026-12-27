import { describe, expect, it } from "vitest";
import {
  buildMonthlyTrendSeries,
  calculateEmergencyFundProgress,
  calculateSavingsGoalProgress,
  calculateSnapshotTotals,
} from "./savings";

describe("savings & emergency fund derived balances (PRD §5.6)", () => {
  const contributions = [
    { target_type: "emergency_fund" as const, savings_goal_id: null, amount: 25000 },
    { target_type: "emergency_fund" as const, savings_goal_id: null, amount: -5000 },
    { target_type: "savings_goal" as const, savings_goal_id: "g1", amount: 15000 },
    { target_type: "savings_goal" as const, savings_goal_id: "g2", amount: 8000 },
  ];

  it("derives emergency fund balance from opening balance plus net contributions", () => {
    const progress = calculateEmergencyFundProgress(
      { target_amount: 300000, opening_balance: 100000 },
      contributions,
    );
    expect(progress.contributionsNet).toBe(20000);
    expect(progress.currentAmount).toBe(120000);
    expect(progress.remainingAmount).toBe(180000);
    expect(progress.percentComplete).toBe(40);
  });

  it("isolates savings goal contributions per goal without mixing emergency fund", () => {
    const progress = calculateSavingsGoalProgress(
      { id: "g1", target_amount: 50000, opening_balance: 10000 },
      contributions,
    );
    expect(progress.currentAmount).toBe(25000);
    expect(progress.remainingAmount).toBe(25000);
    expect(progress.percentComplete).toBe(50);
  });

  it("separates cash savings and investments in snapshots", () => {
    const totals = calculateSnapshotTotals({
      cash_savings: 150000.5,
      investments: 425000.25,
    });
    expect(totals.totalAssets).toBe(575000.75);
  });
});

describe("buildMonthlyTrendSeries", () => {
  it("builds chronological monthly income vs expense points", () => {
    const series = buildMonthlyTrendSeries(
      "2026-12",
      3,
      [
        { amount: 80000, received_date: "2026-10-05" },
        { amount: 85000, received_date: "2026-12-01" },
      ],
      [
        { amount: 30000, expense_date: "2026-10-12" },
        { amount: 22000, expense_date: "2026-11-15" },
        { amount: 18400, expense_date: "2026-12-20" },
      ],
    );

    expect(series.map((p) => p.monthKey)).toEqual([
      "2026-10",
      "2026-11",
      "2026-12",
    ]);
    expect(series[0].net).toBe(50000);
    expect(series[1].income).toBe(0);
    expect(series[1].net).toBe(-22000);
    expect(series[2].expenses).toBe(18400);
  });
});

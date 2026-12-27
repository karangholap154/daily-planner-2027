import { describe, expect, it } from "vitest";
import { annualPctToMonthlyRate, calculateFiProjection } from "./fi";

describe("calculateFiProjection", () => {
  it("converts annual effective return to exact monthly compounding rate", () => {
    const m = annualPctToMonthlyRate(12);
    expect(Math.pow(1 + m, 12) - 1).toBeCloseTo(0.12, 6);
  });

  it("computes inflation-adjusted expenses and FI corpus cleanly", () => {
    // 50,000/mo = 6,00,000/yr; 6% inflation for 10 years -> 10,74,508.62/yr
    // At 4% SWR -> corpus ≈ 2,68,62,715
    const result = calculateFiProjection(
      {
        current_age: 30,
        target_fi_age: 40,
        monthly_expenses: 50000,
        annual_inflation_pct: 6,
        current_corpus: 5000000,
        monthly_contribution: 100000,
        annual_return_pct: 10,
        withdrawal_rate_pct: 4,
      },
      2026,
    );

    expect(result.currentAnnualExpenses).toBe(600000);
    expect(result.futureAnnualExpensesAtTarget).toBeCloseTo(1074509, -1);
    expect(result.todayFiCorpus).toBe(15000000);
    expect(result.targetFiCorpusAtTarget).toBeCloseTo(26862715, -2);
    expect(result.optimistic.corpusAtTargetAge).toBeGreaterThan(
      result.base.corpusAtTargetAge,
    );
    expect(result.base.corpusAtTargetAge).toBeGreaterThan(
      result.conservative.corpusAtTargetAge,
    );
  });

  it("reports reachedFiAge = current_age when already at FI corpus", () => {
    const result = calculateFiProjection(
      {
        current_age: 35,
        target_fi_age: 50,
        monthly_expenses: 30000,
        annual_inflation_pct: 5,
        current_corpus: 20000000,
        monthly_contribution: 0,
        annual_return_pct: 8,
        withdrawal_rate_pct: 4, // needs 90,00,000 today
      },
      2026,
    );

    expect(result.base.reachedFiAge).toBe(35);
    expect(result.base.reachedFiYear).toBe(2026);
    expect(result.currentProgressPercent).toBe(100);
  });
});

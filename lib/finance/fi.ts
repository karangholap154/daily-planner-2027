import type { FiAssumptionsInput } from "@/lib/validation/fi";

export const DEFAULT_FI_ASSUMPTIONS: FiAssumptionsInput = {
  current_age: 28,
  target_fi_age: 50,
  monthly_expenses: 40000,
  annual_inflation_pct: 6,
  current_corpus: 0,
  monthly_contribution: 20000,
  annual_return_pct: 10,
  withdrawal_rate_pct: 3.5,
};

export interface FiYearlyPoint {
  age: number;
  year: number;
  targetCorpus: number;
  conservative: number;
  base: number;
  optimistic: number;
}

export interface FiScenarioSummary {
  label: "Conservative" | "Base" | "Optimistic";
  annualReturnPct: number;
  corpusAtTargetAge: number;
  reachedFiAge: number | null;
  reachedFiYear: number | null;
}

export interface FiProjectionResult {
  yearsToTarget: number;
  currentAnnualExpenses: number;
  futureAnnualExpensesAtTarget: number;
  targetFiCorpusAtTarget: number;
  todayFiCorpus: number;
  currentProgressPercent: number;
  base: FiScenarioSummary;
  conservative: FiScenarioSummary;
  optimistic: FiScenarioSummary;
  series: FiYearlyPoint[];
}

function roundWhole(value: number): number {
  return Math.round(value);
}

/** Monthly effective rate from annual effective return percentage. */
export function annualPctToMonthlyRate(annualPct: number): number {
  if (annualPct <= 0) return 0;
  return Math.pow(1 + annualPct / 100, 1 / 12) - 1;
}

function simulateScenario(
  label: FiScenarioSummary["label"],
  annualReturnPct: number,
  assumptions: FiAssumptionsInput,
  currentYear: number,
  maxYears: number,
): {
  summary: FiScenarioSummary;
  yearlyCorpus: number[];
} {
  const monthlyRate = annualPctToMonthlyRate(annualReturnPct);
  const monthlyInflation = annualPctToMonthlyRate(assumptions.annual_inflation_pct);
  const withdrawalFraction = assumptions.withdrawal_rate_pct / 100;
  const yearsToTarget = assumptions.target_fi_age - assumptions.current_age;

  let corpus = assumptions.current_corpus;
  let annualExpenses = assumptions.monthly_expenses * 12;
  let reachedFiMonths: number | null =
    corpus >= annualExpenses / withdrawalFraction ? 0 : null;
  let corpusAtTargetAge = corpus;

  const yearlyCorpus: number[] = [roundWhole(corpus)];

  for (let month = 1; month <= maxYears * 12; month += 1) {
    corpus = corpus * (1 + monthlyRate) + assumptions.monthly_contribution;
    annualExpenses = annualExpenses * (1 + monthlyInflation);

    const requiredCorpus =
      withdrawalFraction > 0 ? annualExpenses / withdrawalFraction : Infinity;

    if (reachedFiMonths === null && corpus >= requiredCorpus) {
      reachedFiMonths = month;
    }

    if (month === yearsToTarget * 12) {
      corpusAtTargetAge = corpus;
    }

    if (month % 12 === 0) {
      yearlyCorpus.push(roundWhole(corpus));
    }
  }

  const reachedFiAge =
    reachedFiMonths !== null
      ? Math.round((assumptions.current_age + reachedFiMonths / 12) * 10) / 10
      : null;
  const reachedFiYear =
    reachedFiMonths !== null
      ? currentYear + Math.floor(reachedFiMonths / 12)
      : null;

  return {
    summary: {
      label,
      annualReturnPct,
      corpusAtTargetAge: roundWhole(corpusAtTargetAge),
      reachedFiAge,
      reachedFiYear,
    },
    yearlyCorpus,
  };
}

/**
 * Pure FI projection calculator (monthly effective compounding).
 * All results are planning ESTIMATES, never guarantees.
 *
 * Scenarios compare:
 *  - Conservative: max(0, baseReturn - 2%)
 *  - Base: user's annual_return_pct
 *  - Optimistic: min(30, baseReturn + 2%)
 */
export function calculateFiProjection(
  assumptions: FiAssumptionsInput,
  currentYear: number,
): FiProjectionResult {
  const yearsToTarget = Math.max(
    1,
    assumptions.target_fi_age - assumptions.current_age,
  );
  const maxYears = Math.min(60, Math.max(yearsToTarget + 10, 20));

  const currentAnnualExpenses = assumptions.monthly_expenses * 12;
  const inflationFactor = Math.pow(
    1 + assumptions.annual_inflation_pct / 100,
    yearsToTarget,
  );
  const futureAnnualExpensesAtTarget = currentAnnualExpenses * inflationFactor;
  const withdrawalFraction = assumptions.withdrawal_rate_pct / 100;
  const targetFiCorpusAtTarget = futureAnnualExpensesAtTarget / withdrawalFraction;
  const todayFiCorpus = currentAnnualExpenses / withdrawalFraction;

  const currentProgressPercent =
    targetFiCorpusAtTarget > 0
      ? Math.min(
          100,
          Math.round((assumptions.current_corpus / targetFiCorpusAtTarget) * 100),
        )
      : 0;

  const conservativePct = Math.max(0, assumptions.annual_return_pct - 2);
  const optimisticPct = Math.min(30, assumptions.annual_return_pct + 2);

  const conservative = simulateScenario(
    "Conservative",
    conservativePct,
    assumptions,
    currentYear,
    maxYears,
  );
  const base = simulateScenario(
    "Base",
    assumptions.annual_return_pct,
    assumptions,
    currentYear,
    maxYears,
  );
  const optimistic = simulateScenario(
    "Optimistic",
    optimisticPct,
    assumptions,
    currentYear,
    maxYears,
  );

  const series: FiYearlyPoint[] = Array.from({ length: maxYears + 1 }, (_, yearOffset) => {
    const requiredAtYear =
      (currentAnnualExpenses *
        Math.pow(1 + assumptions.annual_inflation_pct / 100, yearOffset)) /
      withdrawalFraction;
    return {
      age: assumptions.current_age + yearOffset,
      year: currentYear + yearOffset,
      targetCorpus: roundWhole(requiredAtYear),
      conservative: conservative.yearlyCorpus[yearOffset] ?? 0,
      base: base.yearlyCorpus[yearOffset] ?? 0,
      optimistic: optimistic.yearlyCorpus[yearOffset] ?? 0,
    };
  });

  return {
    yearsToTarget,
    currentAnnualExpenses: roundWhole(currentAnnualExpenses),
    futureAnnualExpensesAtTarget: roundWhole(futureAnnualExpensesAtTarget),
    targetFiCorpusAtTarget: roundWhole(targetFiCorpusAtTarget),
    todayFiCorpus: roundWhole(todayFiCorpus),
    currentProgressPercent,
    conservative: conservative.summary,
    base: base.summary,
    optimistic: optimistic.summary,
    series,
  };
}

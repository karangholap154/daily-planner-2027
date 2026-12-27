import { Suspense } from "react";
import { io } from "next/cache";
import type { Metadata } from "next";
import { FinanceWorkspace } from "@/components/finance/finance-workspace";
import {
  getAuthenticatedContext,
  resolveProfileDefaults,
} from "@/lib/dal/auth";
import { getFiData } from "@/lib/dal/fi";
import { getFinanceFullData } from "@/lib/dal/finance";
import { getTodayIsoInTimezone } from "@/lib/planning/rules";

export const metadata: Metadata = {
  title: "Finance",
};

function FinanceSkeleton() {
  return (
    <div className="flex flex-col gap-[18px]" aria-busy="true">
      <div className="h-[112px] rounded-[24px] bg-hero/85" />
      <div className="grid grid-cols-1 gap-[18px] min-[640px]:grid-cols-3">
        <div className="h-[136px] rounded-[20px] bg-card" />
        <div className="h-[136px] rounded-[20px] bg-card" />
        <div className="h-[136px] rounded-[20px] bg-card" />
      </div>
      <div className="h-[260px] rounded-[20px] bg-card" />
    </div>
  );
}

async function FinanceContent() {
  await io();
  const [{ email, profile }, financeData, fiData] = await Promise.all([
    getAuthenticatedContext(),
    getFinanceFullData(),
    getFiData(),
  ]);
  const prefs = resolveProfileDefaults(profile, email);
  const todayIso = getTodayIsoInTimezone(new Date(), prefs.timezone);

  return (
    <FinanceWorkspace
      income={financeData.income}
      categories={financeData.categories}
      expenses={financeData.expenses}
      budgets={financeData.budgets}
      emergencyFund={financeData.emergencyFund}
      savingsGoals={financeData.savingsGoals}
      contributions={financeData.contributions}
      snapshots={financeData.snapshots}
      fiAssumptions={fiData.assumptions}
      fiSnapshots={fiData.snapshots}
      fiLoadError={fiData.fiLoadError}
      todayIso={todayIso}
      currency={prefs.currency}
      loadError={financeData.loadError}
    />
  );
}

export default function FinancePage() {
  return (
    <Suspense fallback={<FinanceSkeleton />}>
      <FinanceContent />
    </Suspense>
  );
}

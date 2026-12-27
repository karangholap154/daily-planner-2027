"use client";

import { useMemo, useState, useTransition } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  Button,
  EmptyState,
  FormField,
  Input,
  Metric,
  Panel,
  ProgressBar,
  Row,
  Tag,
} from "@/components/daymark";
import {
  deleteFiProjectionSnapshotAction,
  saveFiAssumptionsAction,
  saveFiProjectionSnapshotAction,
} from "@/lib/actions/fi";
import {
  DEFAULT_FI_ASSUMPTIONS,
  calculateFiProjection,
} from "@/lib/finance/fi";
import { formatShortIsoDate } from "@/lib/planning/rules";
import type {
  FiAssumptionsRow,
  FiProjectionSnapshotRow,
  FinancialSnapshotRow,
} from "@/lib/supabase/database.types";
import type { FiAssumptionsInput } from "@/lib/validation/fi";
import { formatMoney } from "@/lib/utils";

function formatCompactMoney(amount: number, currency: string): string {
  if (currency === "INR") {
    if (amount >= 10_000_000) return `₹${(amount / 10_000_000).toFixed(2)}Cr`;
    if (amount >= 100_000) return `₹${(amount / 100_000).toFixed(1)}L`;
  }
  return formatMoney(amount, currency);
}

export function FiSection({
  savedAssumptions,
  projectionSnapshots,
  latestFinanceSnapshot,
  recentAvgMonthlyExpense,
  todayIso,
  currency,
  fiLoadError,
}: {
  savedAssumptions: FiAssumptionsRow | null;
  projectionSnapshots: FiProjectionSnapshotRow[];
  latestFinanceSnapshot: FinancialSnapshotRow | null;
  recentAvgMonthlyExpense: number | null;
  todayIso: string;
  currency: string;
  fiLoadError: string | null;
}) {
  const currentYear = Number(todayIso.slice(0, 4)) || 2026;
  const [form, setForm] = useState<FiAssumptionsInput>(
    savedAssumptions
      ? {
          current_age: savedAssumptions.current_age,
          target_fi_age: savedAssumptions.target_fi_age,
          monthly_expenses: savedAssumptions.monthly_expenses,
          annual_inflation_pct: savedAssumptions.annual_inflation_pct,
          current_corpus: savedAssumptions.current_corpus,
          monthly_contribution: savedAssumptions.monthly_contribution,
          annual_return_pct: savedAssumptions.annual_return_pct,
          withdrawal_rate_pct: savedAssumptions.withdrawal_rate_pct,
        }
      : DEFAULT_FI_ASSUMPTIONS,
  );
  const [snapshotLabel, setSnapshotLabel] = useState("");
  const [isPending, startTransition] = useTransition();

  const validAges = form.target_fi_age > form.current_age;
  const projection = useMemo(
    () =>
      validAges && form.withdrawal_rate_pct >= 1
        ? calculateFiProjection(form, currentYear)
        : null,
    [form, currentYear, validAges],
  );

  function updateField<K extends keyof FiAssumptionsInput>(
    key: K,
    raw: string,
  ) {
    const parsed = Number(raw);
    setForm((prev) => ({
      ...prev,
      [key]: Number.isFinite(parsed) ? parsed : 0,
    }));
  }

  return (
    <div className="flex flex-col gap-[18px]">
      {fiLoadError && (
        <div
          role="alert"
          className="rounded-[16px] border border-destructive bg-card px-[22px] py-3.5 text-[13.5px] text-destructive"
        >
          {fiLoadError}
        </div>
      )}

      <p className="rounded-[14px] bg-card px-4 py-3 text-[13px] leading-[1.45] text-muted-foreground">
        <strong>Estimates, not guarantees.</strong> Projections use monthly effective compounding and inflate annual expenses each year. Updating Finance records never changes your FI assumptions automatically.
      </p>

      <div className="grid grid-cols-1 gap-[18px] min-[960px]:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        {/* Editable Assumptions */}
        <Panel title="Assumptions" meta={savedAssumptions ? "Saved" : "Defaults"}>
          <div className="grid grid-cols-2 gap-3">
            <FormField id="fi-age" label="Current age">
              <Input
                id="fi-age"
                type="number"
                min={18}
                max={90}
                value={form.current_age}
                onChange={(e) => updateField("current_age", e.target.value)}
              />
            </FormField>
            <FormField id="fi-target-age" label="Target FI age">
              <Input
                id="fi-target-age"
                type="number"
                min={19}
                max={100}
                value={form.target_fi_age}
                onChange={(e) => updateField("target_fi_age", e.target.value)}
              />
            </FormField>
          </div>

          <FormField
            id="fi-expenses"
            label={`Current monthly expenses (${currency})`}
          >
            <Input
              id="fi-expenses"
              type="number"
              min={0}
              step="500"
              value={form.monthly_expenses}
              onChange={(e) => updateField("monthly_expenses", e.target.value)}
            />
          </FormField>

          <FormField
            id="fi-corpus"
            label={`Current invested corpus (${currency})`}
          >
            <Input
              id="fi-corpus"
              type="number"
              min={0}
              step="1000"
              value={form.current_corpus}
              onChange={(e) => updateField("current_corpus", e.target.value)}
            />
          </FormField>

          <FormField
            id="fi-contrib"
            label={`Monthly investment (${currency})`}
          >
            <Input
              id="fi-contrib"
              type="number"
              min={0}
              step="500"
              value={form.monthly_contribution}
              onChange={(e) =>
                updateField("monthly_contribution", e.target.value)
              }
            />
          </FormField>

          <div className="grid grid-cols-3 gap-2.5">
            <FormField id="fi-return" label="Return %">
              <Input
                id="fi-return"
                type="number"
                min={0}
                max={30}
                step="0.5"
                value={form.annual_return_pct}
                onChange={(e) => updateField("annual_return_pct", e.target.value)}
              />
            </FormField>
            <FormField id="fi-inflation" label="Inflation %">
              <Input
                id="fi-inflation"
                type="number"
                min={0}
                max={30}
                step="0.5"
                value={form.annual_inflation_pct}
                onChange={(e) =>
                  updateField("annual_inflation_pct", e.target.value)
                }
              />
            </FormField>
            <FormField id="fi-swr" label="Withdrawal %">
              <Input
                id="fi-swr"
                type="number"
                min={1}
                max={15}
                step="0.1"
                value={form.withdrawal_rate_pct}
                onChange={(e) =>
                  updateField("withdrawal_rate_pct", e.target.value)
                }
              />
            </FormField>
          </div>

          {/* Review-before-prefill helpers */}
          {(recentAvgMonthlyExpense !== null || latestFinanceSnapshot) && (
            <div className="flex flex-col gap-2 rounded-[12px] bg-background p-3">
              <span className="text-[12px] font-semibold text-foreground">
                Prefill from Finance (review before saving)
              </span>
              <div className="flex flex-wrap gap-2">
                {recentAvgMonthlyExpense !== null && (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setForm((prev) => ({
                        ...prev,
                        monthly_expenses: Math.round(recentAvgMonthlyExpense),
                      }));
                      toast.success("Monthly expenses prefilled for review");
                    }}
                  >
                    Use avg expense ({formatMoney(Math.round(recentAvgMonthlyExpense), currency)})
                  </Button>
                )}
                {latestFinanceSnapshot && (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setForm((prev) => ({
                        ...prev,
                        current_corpus: latestFinanceSnapshot.investments,
                      }));
                      toast.success("Latest investments snapshot prefilled");
                    }}
                  >
                    Use investments ({formatCompactMoney(latestFinanceSnapshot.investments, currency)})
                  </Button>
                )}
              </div>
            </div>
          )}

          <Button
            disabled={isPending || !validAges}
            onClick={() => {
              startTransition(async () => {
                const res = await saveFiAssumptionsAction(form);
                if (!res.ok) toast.error(res.message);
                else toast.success(res.message);
              });
            }}
          >
            Save assumptions
          </Button>
        </Panel>

        {/* Results & Scenario Chart */}
        <div className="flex flex-col gap-[18px]">
          {!projection ? (
            <Panel title="Projection" meta="Check inputs">
              <p className="text-[14px] text-destructive">
                Target FI age must be greater than current age and withdrawal rate at least 1%.
              </p>
            </Panel>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-[14px] min-[560px]:grid-cols-2">
                <Panel title="Estimated FI corpus" meta={`At age ${form.target_fi_age}`}>
                  <Metric
                    value={formatCompactMoney(
                      projection.targetFiCorpusAtTarget,
                      currency,
                    )}
                    context={`Annual spend at target: ${formatCompactMoney(
                      projection.futureAnnualExpensesAtTarget,
                      currency,
                    )} / yr`}
                    change={`Today’s equivalent: ${formatCompactMoney(
                      projection.todayFiCorpus,
                      currency,
                    )}`}
                  />
                </Panel>

                <Panel title="Estimated FI age" meta={`Base ${form.annual_return_pct}% return`}>
                  <Metric
                    value={
                      projection.base.reachedFiAge !== null
                        ? `${projection.base.reachedFiAge}`
                        : "Beyond range"
                    }
                    context={
                      projection.base.reachedFiYear !== null
                        ? `Estimated around ${projection.base.reachedFiYear}`
                        : "Increase contribution or return assumption"
                    }
                    change={`At age ${form.target_fi_age}: ${formatCompactMoney(
                      projection.base.corpusAtTargetAge,
                      currency,
                    )}`}
                    tone={
                      projection.base.reachedFiAge !== null &&
                      projection.base.reachedFiAge <= form.target_fi_age
                        ? "good"
                        : "neutral"
                    }
                  />
                </Panel>
              </div>

              <Panel title="Progress toward target" meta="Current corpus vs target">
                <ProgressBar
                  label={`${formatCompactMoney(form.current_corpus, currency)} of ${formatCompactMoney(
                    projection.targetFiCorpusAtTarget,
                    currency,
                  )}`}
                  valueLabel={`${projection.currentProgressPercent}%`}
                  percent={projection.currentProgressPercent}
                  color="success"
                />
                <p className="text-[12.5px] text-muted-foreground">
                  Formula: FI corpus = (current monthly expenses × 12 × (1 + inflation)^years) ÷ withdrawal rate.
                </p>
              </Panel>

              <Panel title="Scenario comparison" meta="Estimate over time">
                <p className="sr-only">
                  Projected corpus chart comparing conservative ({projection.conservative.annualReturnPct}%), base ({projection.base.annualReturnPct}%), and optimistic ({projection.optimistic.annualReturnPct}%) returns against inflation-adjusted target corpus.
                </p>
                <div className="flex flex-wrap gap-3 text-[12px] text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: "var(--chart-1)" }} />
                    Base ({projection.base.annualReturnPct}%)
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: "var(--chart-2)" }} />
                    Optimistic ({projection.optimistic.annualReturnPct}%)
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: "var(--chart-4)" }} />
                    Conservative ({projection.conservative.annualReturnPct}%)
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: "var(--chart-3)" }} />
                    Required corpus
                  </span>
                </div>

                <div className="h-[250px] w-full min-w-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={projection.series} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                      <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
                      <XAxis
                        dataKey="age"
                        tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                        tickLine={false}
                        axisLine={false}
                      />
                      <YAxis
                        width={68}
                        tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                        tickLine={false}
                        axisLine={false}
                        tickFormatter={(v: number) => formatCompactMoney(v, currency)}
                      />
                      <Tooltip
                        formatter={(value, name) => [
                          formatCompactMoney(Number(value ?? 0), currency),
                          String(name),
                        ]}
                        labelFormatter={(age) => `Age ${age}`}
                        contentStyle={{
                          backgroundColor: "var(--card)",
                          border: "1px solid var(--border)",
                          borderRadius: "12px",
                          color: "var(--foreground)",
                          fontSize: "13px",
                        }}
                      />
                      <Line type="monotone" dataKey="base" name="Base" stroke="var(--chart-1)" strokeWidth={2} dot={false} />
                      <Line type="monotone" dataKey="optimistic" name="Optimistic" stroke="var(--chart-2)" strokeWidth={2} dot={false} />
                      <Line type="monotone" dataKey="conservative" name="Conservative" stroke="var(--chart-4)" strokeWidth={2} dot={false} />
                      <Line type="monotone" dataKey="targetCorpus" name="Target corpus" stroke="var(--chart-3)" strokeWidth={2} strokeDasharray="5 4" dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>

                <div className="flex flex-col">
                  {[projection.conservative, projection.base, projection.optimistic].map((s, idx) => (
                    <Row
                      key={s.label}
                      first={idx === 0}
                      title={`${s.label} (${s.annualReturnPct}% annual return)`}
                      note={`Projected at age ${form.target_fi_age}: ${formatCompactMoney(s.corpusAtTargetAge, currency)}`}
                      trailing={
                        <Tag variant={s.label === "Base" ? "ok" : "default"}>
                          {s.reachedFiAge !== null
                            ? `FI ~age ${s.reachedFiAge}`
                            : "Not reached"}
                        </Tag>
                      }
                    />
                  ))}
                </div>
              </Panel>
            </>
          )}
        </div>
      </div>

      {/* Saved projection snapshots */}
      <Panel title="Saved projection snapshots" meta={`${projectionSnapshots.length} saved`}>
        <div className="flex flex-col gap-2 min-[560px]:flex-row">
          <Input
            type="text"
            placeholder="Label (e.g. Dec 2026 baseline)"
            aria-label="Projection snapshot label"
            value={snapshotLabel}
            onChange={(e) => setSnapshotLabel(e.target.value)}
          />
          <Button
            variant="secondary"
            disabled={isPending || !snapshotLabel.trim() || !validAges}
            onClick={() => {
              startTransition(async () => {
                const res = await saveFiProjectionSnapshotAction(
                  snapshotLabel.trim(),
                  form,
                  currentYear,
                  todayIso,
                );
                if (!res.ok) toast.error(res.message);
                else {
                  setSnapshotLabel("");
                  toast.success(res.message);
                }
              });
            }}
          >
            Save snapshot
          </Button>
        </div>

        {projectionSnapshots.length === 0 ? (
          <EmptyState message="No projection snapshots saved yet. Save a baseline to compare future assumptions over time." />
        ) : (
          <div className="flex flex-col">
            {projectionSnapshots.map((snap, idx) => (
              <Row
                key={snap.id}
                first={idx === 0}
                title={snap.label}
                note={`${formatShortIsoDate(snap.snapshot_date)} · Return ${snap.annual_return_pct}% · Inflation ${snap.annual_inflation_pct}% · Target ${formatCompactMoney(snap.estimated_fi_corpus, currency)}`}
                trailing={
                  <div className="flex items-center gap-2">
                    <Tag>
                      {snap.estimated_fi_age !== null
                        ? `~age ${snap.estimated_fi_age}`
                        : "Beyond"}
                    </Tag>
                    <button
                      type="button"
                      aria-label={`Delete snapshot "${snap.label}"`}
                      onClick={() => {
                        startTransition(async () => {
                          const res = await deleteFiProjectionSnapshotAction(snap.id);
                          if (!res.ok) toast.error(res.message);
                          else toast.success(res.message);
                        });
                      }}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-muted-foreground hover:text-destructive cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
                    </button>
                  </div>
                }
              />
            ))}
          </div>
        )}
      </Panel>
    </div>
  );
}

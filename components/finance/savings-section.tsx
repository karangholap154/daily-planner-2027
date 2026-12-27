"use client";

import { useState, useTransition } from "react";
import { Plus, Trash2 } from "lucide-react";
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
  Select,
  Tag,
} from "@/components/daymark";
import {
  createSavingsContributionAction,
  createSavingsGoalAction,
  deleteFinancialSnapshotAction,
  deleteSavingsContributionAction,
  deleteSavingsGoalAction,
  upsertEmergencyFundAction,
  upsertFinancialSnapshotAction,
} from "@/lib/actions/finance-savings";
import {
  calculateEmergencyFundProgress,
  calculateSavingsGoalProgress,
  calculateSnapshotTotals,
} from "@/lib/finance/savings";
import { formatShortIsoDate } from "@/lib/planning/rules";
import type {
  EmergencyFundRow,
  FinancialSnapshotRow,
  SavingsContributionRow,
  SavingsGoalRow,
} from "@/lib/supabase/database.types";
import { formatMoney } from "@/lib/utils";

export function SavingsSection({
  emergencyFund,
  savingsGoals,
  contributions,
  snapshots,
  todayIso,
  currency,
}: {
  emergencyFund: EmergencyFundRow | null;
  savingsGoals: SavingsGoalRow[];
  contributions: SavingsContributionRow[];
  snapshots: FinancialSnapshotRow[];
  todayIso: string;
  currency: string;
}) {
  const [isPending, startTransition] = useTransition();

  // Emergency fund editor state
  const [efTarget, setEfTarget] = useState(
    String(emergencyFund?.target_amount ?? ""),
  );
  const [efOpening, setEfOpening] = useState(
    String(emergencyFund?.opening_balance ?? 0),
  );
  const [efMoveAmount, setEfMoveAmount] = useState("");
  const [efMoveDir, setEfMoveDir] = useState<"deposit" | "withdrawal">(
    "deposit",
  );

  // New savings goal form
  const [goalName, setGoalName] = useState("");
  const [goalTarget, setGoalTarget] = useState("");
  const [goalOpening, setGoalOpening] = useState("0");
  const [goalDate, setGoalDate] = useState("");
  const [contribDrafts, setContribDrafts] = useState<Record<string, string>>({});

  // Snapshot form
  const [snapDate, setSnapDate] = useState(todayIso);
  const [snapCash, setSnapCash] = useState("");
  const [snapInvest, setSnapInvest] = useState("");
  const [snapNotes, setSnapNotes] = useState("");

  const efProgress = calculateEmergencyFundProgress(
    emergencyFund,
    contributions,
  );
  const efContribs = contributions.filter(
    (c) => c.target_type === "emergency_fund",
  );

  return (
    <div className="flex flex-col gap-[18px]">
      {/* Notice on double-counting rule */}
      <p className="rounded-[14px] bg-card px-4 py-3 text-[13px] leading-[1.45] text-muted-foreground">
        Contributions to your emergency fund or savings goals are derived directly from their ledger below. They are never counted as expenses or new income.
      </p>

      {/* Emergency Fund */}
      <Panel title="Emergency fund" meta="Derived balance">
        <div className="grid grid-cols-1 gap-4 min-[760px]:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
          <div className="flex flex-col gap-3">
            <Metric
              value={formatMoney(efProgress.currentAmount, currency)}
              context={`Target: ${formatMoney(efProgress.targetAmount, currency)}`}
              change={
                efProgress.targetAmount > 0
                  ? `${formatMoney(efProgress.remainingAmount, currency)} remaining (${efProgress.percentComplete}%)`
                  : "Set a target amount to track progress."
              }
            />
            {efProgress.targetAmount > 0 && (
              <ProgressBar
                label="Emergency fund progress"
                valueLabel={`${efProgress.percentComplete}%`}
                percent={efProgress.percentComplete}
                color="success"
              />
            )}
          </div>

          <div className="flex flex-col gap-3 rounded-[14px] bg-background p-3.5">
            <div className="grid grid-cols-2 gap-2.5">
              <FormField id="ef-target" label={`Target (${currency})`}>
                <Input
                  id="ef-target"
                  type="number"
                  min="0"
                  step="1"
                  value={efTarget}
                  onChange={(e) => setEfTarget(e.target.value)}
                />
              </FormField>
              <FormField id="ef-opening" label="Opening balance">
                <Input
                  id="ef-opening"
                  type="number"
                  min="0"
                  step="1"
                  value={efOpening}
                  onChange={(e) => setEfOpening(e.target.value)}
                />
              </FormField>
            </div>
            <Button
              variant="secondary"
              size="sm"
              disabled={isPending}
              onClick={() => {
                startTransition(async () => {
                  const res = await upsertEmergencyFundAction({
                    target_amount: Number(efTarget || 0),
                    opening_balance: Number(efOpening || 0),
                    notes: "",
                  });
                  if (!res.ok) toast.error(res.message);
                  else toast.success(res.message);
                });
              }}
              className="w-fit"
            >
              Save target
            </Button>

            <div className="flex flex-wrap items-end gap-2 border-t border-border pt-3">
              <Select
                aria-label="Emergency fund entry type"
                value={efMoveDir}
                onChange={(e) =>
                  setEfMoveDir(e.target.value as "deposit" | "withdrawal")
                }
                className="h-10 w-[130px]"
              >
                <option value="deposit">Deposit</option>
                <option value="withdrawal">Withdraw</option>
              </Select>
              <Input
                type="number"
                min="1"
                step="1"
                aria-label="Emergency fund contribution amount"
                placeholder={`Amount (${currency})`}
                value={efMoveAmount}
                onChange={(e) => setEfMoveAmount(e.target.value)}
                className="h-10 min-w-[140px] flex-1"
              />
              <Button
                size="sm"
                disabled={isPending || !efMoveAmount}
                onClick={() => {
                  startTransition(async () => {
                    const res = await createSavingsContributionAction({
                      target_type: "emergency_fund",
                      savings_goal_id: null,
                      direction: efMoveDir,
                      amount: Number(efMoveAmount),
                      contribution_date: todayIso,
                      notes: "",
                    });
                    if (!res.ok) toast.error(res.message);
                    else {
                      setEfMoveAmount("");
                      toast.success(res.message);
                    }
                  });
                }}
              >
                Record
              </Button>
            </div>
          </div>
        </div>

        {efContribs.length > 0 && (
          <div className="mt-2 flex flex-col">
            {efContribs.slice(0, 5).map((c, idx) => (
              <Row
                key={c.id}
                first={idx === 0}
                title={c.amount >= 0 ? "Deposit" : "Withdrawal"}
                note={formatShortIsoDate(c.contribution_date)}
                trailing={
                  <div className="flex items-center gap-2">
                    <span
                      className={
                        c.amount >= 0
                          ? "font-semibold text-success tabular-nums"
                          : "font-semibold text-destructive tabular-nums"
                      }
                    >
                      {c.amount >= 0 ? "+" : "-"}
                      {formatMoney(Math.abs(c.amount), currency)}
                    </span>
                    <button
                      type="button"
                      aria-label="Remove entry"
                      onClick={() => {
                        startTransition(async () => {
                          const res = await deleteSavingsContributionAction(c.id);
                          if (!res.ok) toast.error(res.message);
                          else toast.success(res.message);
                        });
                      }}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-muted-foreground hover:text-destructive cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden="true" />
                    </button>
                  </div>
                }
              />
            ))}
          </div>
        )}
      </Panel>

      {/* Named Savings Goals */}
      <Panel title="Savings goals" meta={`${savingsGoals.length} goals`}>
        <div className="grid grid-cols-1 gap-2.5 rounded-[14px] bg-background p-3.5 min-[760px]:grid-cols-[1.4fr_1fr_1fr_1fr_auto]">
          <Input
            placeholder="Goal name (e.g. Laptop fund)"
            aria-label="Savings goal name"
            value={goalName}
            onChange={(e) => setGoalName(e.target.value)}
            className="h-10"
          />
          <Input
            type="number"
            min="1"
            placeholder={`Target (${currency})`}
            aria-label="Savings goal target"
            value={goalTarget}
            onChange={(e) => setGoalTarget(e.target.value)}
            className="h-10"
          />
          <Input
            type="number"
            min="0"
            placeholder="Opening"
            aria-label="Savings goal opening balance"
            value={goalOpening}
            onChange={(e) => setGoalOpening(e.target.value)}
            className="h-10"
          />
          <Input
            type="date"
            aria-label="Savings goal target date"
            value={goalDate}
            onChange={(e) => setGoalDate(e.target.value)}
            className="h-10"
          />
          <Button
            size="sm"
            disabled={isPending || !goalName.trim() || !goalTarget}
            onClick={() => {
              startTransition(async () => {
                const res = await createSavingsGoalAction({
                  name: goalName.trim(),
                  target_amount: Number(goalTarget),
                  opening_balance: Number(goalOpening || 0),
                  target_date: goalDate,
                  notes: "",
                  status: "active",
                });
                if (!res.ok) toast.error(res.message);
                else {
                  setGoalName("");
                  setGoalTarget("");
                  setGoalOpening("0");
                  setGoalDate("");
                  toast.success(res.message);
                }
              });
            }}
          >
            <Plus className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            <span>Add</span>
          </Button>
        </div>

        {savingsGoals.length === 0 ? (
          <EmptyState message="No savings goals yet. Create one above to track progress toward a specific target." />
        ) : (
          <div className="flex flex-col gap-4 pt-1">
            {savingsGoals.map((goal, idx) => {
              const p = calculateSavingsGoalProgress(goal, contributions);
              const draft = contribDrafts[goal.id] ?? "";
              return (
                <div
                  key={goal.id}
                  className={
                    idx > 0
                      ? "flex flex-col gap-2.5 border-t border-border pt-3.5"
                      : "flex flex-col gap-2.5"
                  }
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[14.5px] font-semibold text-foreground">
                        {goal.name}
                      </span>
                      <Tag variant={p.percentComplete >= 100 ? "ok" : "default"}>
                        {goal.status}
                      </Tag>
                      {goal.target_date && (
                        <span className="text-[12.5px] text-muted-foreground">
                          Target {formatShortIsoDate(goal.target_date)}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      aria-label={`Delete savings goal "${goal.name}"`}
                      onClick={() => {
                        startTransition(async () => {
                          const res = await deleteSavingsGoalAction(goal.id);
                          if (!res.ok) toast.error(res.message);
                          else toast.success(res.message);
                        });
                      }}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-muted-foreground hover:text-destructive cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
                    </button>
                  </div>

                  <ProgressBar
                    label={`${formatMoney(p.currentAmount, currency)} of ${formatMoney(p.targetAmount, currency)} (${formatMoney(p.remainingAmount, currency)} left)`}
                    valueLabel={`${p.percentComplete}%`}
                    percent={p.percentComplete}
                    color={p.percentComplete >= 100 ? "success" : "primary"}
                  />

                  <div className="flex flex-wrap items-center gap-2">
                    <Input
                      type="number"
                      min="1"
                      placeholder={`Deposit (${currency})`}
                      aria-label={`Deposit to ${goal.name}`}
                      value={draft}
                      onChange={(e) =>
                        setContribDrafts((prev) => ({
                          ...prev,
                          [goal.id]: e.target.value,
                        }))
                      }
                      className="h-9 w-[160px]"
                    />
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={isPending || !draft}
                      onClick={() => {
                        startTransition(async () => {
                          const res = await createSavingsContributionAction({
                            target_type: "savings_goal",
                            savings_goal_id: goal.id,
                            direction: "deposit",
                            amount: Number(draft),
                            contribution_date: todayIso,
                            notes: "",
                          });
                          if (!res.ok) toast.error(res.message);
                          else {
                            setContribDrafts((prev) => ({
                              ...prev,
                              [goal.id]: "",
                            }));
                            toast.success(res.message);
                          }
                        });
                      }}
                    >
                      Add deposit
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Panel>

      {/* Financial Snapshots (cash savings vs investments separated for Phase 5 FI) */}
      <Panel
        title="Financial snapshots"
        meta="Feeds Phase 5 FI calculator"
      >
        <p className="text-[13px] leading-[1.45] text-muted-foreground">
          Record dated totals separating liquid <strong>cash savings</strong> from <strong>investments</strong>. Updating a snapshot never changes FI assumptions automatically.
        </p>

        <div className="grid grid-cols-1 gap-2.5 rounded-[14px] bg-background p-3.5 min-[760px]:grid-cols-[1fr_1fr_1fr_1.2fr_auto]">
          <Input
            type="date"
            aria-label="Snapshot date"
            value={snapDate}
            onChange={(e) => setSnapDate(e.target.value)}
            className="h-10"
          />
          <Input
            type="number"
            min="0"
            placeholder={`Cash savings (${currency})`}
            aria-label="Cash savings"
            value={snapCash}
            onChange={(e) => setSnapCash(e.target.value)}
            className="h-10"
          />
          <Input
            type="number"
            min="0"
            placeholder={`Investments (${currency})`}
            aria-label="Investments"
            value={snapInvest}
            onChange={(e) => setSnapInvest(e.target.value)}
            className="h-10"
          />
          <Input
            type="text"
            placeholder="Notes (optional)"
            aria-label="Snapshot notes"
            value={snapNotes}
            onChange={(e) => setSnapNotes(e.target.value)}
            className="h-10"
          />
          <Button
            size="sm"
            disabled={isPending || snapCash === "" || snapInvest === ""}
            onClick={() => {
              startTransition(async () => {
                const res = await upsertFinancialSnapshotAction({
                  snapshot_date: snapDate,
                  cash_savings: Number(snapCash),
                  investments: Number(snapInvest),
                  notes: snapNotes,
                });
                if (!res.ok) toast.error(res.message);
                else {
                  setSnapCash("");
                  setSnapInvest("");
                  setSnapNotes("");
                  toast.success(res.message);
                }
              });
            }}
          >
            Save
          </Button>
        </div>

        {snapshots.length === 0 ? (
          <EmptyState message="No snapshots saved yet. Add your latest cash savings and investments snapshot above." />
        ) : (
          <div className="flex flex-col">
            {snapshots.map((snap, idx) => {
              const t = calculateSnapshotTotals(snap);
              return (
                <Row
                  key={snap.id}
                  first={idx === 0}
                  title={`Total ${formatMoney(t.totalAssets, currency)}`}
                  note={`${formatShortIsoDate(snap.snapshot_date)} · Cash ${formatMoney(
                    t.cashSavings,
                    currency,
                  )} · Investments ${formatMoney(t.investments, currency)}${
                    snap.notes ? ` · ${snap.notes}` : ""
                  }`}
                  trailing={
                    <button
                      type="button"
                      aria-label={`Delete snapshot from ${snap.snapshot_date}`}
                      onClick={() => {
                        startTransition(async () => {
                          const res = await deleteFinancialSnapshotAction(snap.id);
                          if (!res.ok) toast.error(res.message);
                          else toast.success(res.message);
                        });
                      }}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-muted-foreground hover:text-destructive cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
                    </button>
                  }
                />
              );
            })}
          </div>
        )}
      </Panel>
    </div>
  );
}

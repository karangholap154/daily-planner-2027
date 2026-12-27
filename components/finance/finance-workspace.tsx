"use client";

import { useMemo, useState, useTransition } from "react";
import {
  Archive,
  ArchiveRestore,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import {
  Button,
  EmptyState,
  Input,
  Metric,
  PageHeader,
  Panel,
  ProgressBar,
  Row,
  Tag,
} from "@/components/daymark";
import { HeaderUtilities } from "@/components/shell/header-utilities";
import { ConfirmDeleteDialog } from "@/components/tasks/confirm-delete-dialog";
import {
  createExpenseAction,
  createExpenseCategoryAction,
  createIncomeAction,
  deleteBudgetAction,
  deleteExpenseAction,
  deleteIncomeAction,
  seedDefaultExpenseCategoriesAction,
  setExpenseCategoryArchivedAction,
  updateExpenseAction,
  updateIncomeAction,
  upsertBudgetAction,
} from "@/lib/actions/finance";
import {
  buildMonthlyTrendSeries,
} from "@/lib/finance/savings";
import {
  calculateCategoryBreakdown,
  calculateMonthlySummary,
  formatMonthLabel,
  getMonthKey,
  getMonthStartIso,
  shiftMonthKey,
} from "@/lib/finance/summary";
import { formatShortIsoDate } from "@/lib/planning/rules";
import type {
  BudgetRow,
  EmergencyFundRow,
  ExpenseCategoryRow,
  ExpenseRow,
  FiAssumptionsRow,
  FiProjectionSnapshotRow,
  FinancialSnapshotRow,
  IncomeRow,
  SavingsContributionRow,
  SavingsGoalRow,
} from "@/lib/supabase/database.types";
import { cn, formatMoney } from "@/lib/utils";
import { ExpenseFormDialog } from "./expense-form-dialog";
import { FiSection } from "./fi-section";
import { FinanceTrendChart } from "./finance-trend-chart";
import { IncomeFormDialog } from "./income-form-dialog";
import { SavingsSection } from "./savings-section";

type FinanceTab =
  | "overview"
  | "income"
  | "expenses"
  | "budgets"
  | "savings"
  | "fi";

export function FinanceWorkspace({
  income,
  categories,
  expenses,
  budgets,
  emergencyFund,
  savingsGoals,
  contributions,
  snapshots,
  fiAssumptions,
  fiSnapshots,
  fiLoadError,
  todayIso,
  currency,
  loadError,
}: {
  income: IncomeRow[];
  categories: ExpenseCategoryRow[];
  expenses: ExpenseRow[];
  budgets: BudgetRow[];
  emergencyFund: EmergencyFundRow | null;
  savingsGoals: SavingsGoalRow[];
  contributions: SavingsContributionRow[];
  snapshots: FinancialSnapshotRow[];
  fiAssumptions: FiAssumptionsRow | null;
  fiSnapshots: FiProjectionSnapshotRow[];
  fiLoadError: string | null;
  todayIso: string;
  currency: string;
  loadError: string | null;
}) {
  const [tab, setTab] = useState<FinanceTab>("overview");
  const [monthKey, setMonthKey] = useState(getMonthKey(todayIso));

  const [incomeDialogOpen, setIncomeDialogOpen] = useState(false);
  const [editingIncome, setEditingIncome] = useState<IncomeRow | null>(null);

  const [expenseDialogOpen, setExpenseDialogOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<ExpenseRow | null>(null);

  const [newCategoryName, setNewCategoryName] = useState("");
  const [budgetDrafts, setBudgetDrafts] = useState<Record<string, string>>({});

  const [deleteTarget, setDeleteTarget] = useState<{
    kind: "income" | "expense" | "budget";
    id: string;
    label: string;
  } | null>(null);

  const [isPending, startTransition] = useTransition();

  const monthLabel = formatMonthLabel(monthKey);
  const monthStart = getMonthStartIso(monthKey);
  const defaultEntryDate = todayIso.startsWith(monthKey)
    ? todayIso
    : monthStart;

  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories],
  );
  const activeCategories = useMemo(
    () => categories.filter((c) => !c.is_archived),
    [categories],
  );

  const monthIncome = useMemo(
    () => income.filter((r) => r.received_date.startsWith(monthKey)),
    [income, monthKey],
  );
  const monthExpenses = useMemo(
    () => expenses.filter((r) => r.expense_date.startsWith(monthKey)),
    [expenses, monthKey],
  );
  const prevMonthKey = shiftMonthKey(monthKey, -1);

  const summary = useMemo(
    () => calculateMonthlySummary(monthKey, income, expenses, budgets),
    [monthKey, income, expenses, budgets],
  );
  const prevSummary = useMemo(
    () => calculateMonthlySummary(prevMonthKey, income, expenses, budgets),
    [prevMonthKey, income, expenses, budgets],
  );
  const categoryBreakdown = useMemo(
    () => calculateCategoryBreakdown(monthKey, categories, expenses, budgets),
    [monthKey, categories, expenses, budgets],
  );
  const trendSeries = useMemo(
    () => buildMonthlyTrendSeries(monthKey, 6, income, expenses),
    [monthKey, income, expenses],
  );

  const overallBudgetRow = useMemo(
    () =>
      budgets.find((b) => b.month_start === monthStart && b.category_id === null) ??
      null,
    [budgets, monthStart],
  );

  function getCategoryBudgetRow(categoryId: string): BudgetRow | null {
    return (
      budgets.find(
        (b) => b.month_start === monthStart && b.category_id === categoryId,
      ) ?? null
    );
  }

  function handleSaveBudget(categoryId: string | null, rawValue: string) {
    const amount = Number(rawValue);
    if (!Number.isFinite(amount) || amount < 0) {
      toast.error("Enter a valid non-negative budget amount.");
      return;
    }

    startTransition(async () => {
      const res = await upsertBudgetAction({
        month_start: monthStart,
        category_id: categoryId ?? "",
        amount,
      });
      if (!res.ok) toast.error(res.message);
      else toast.success(res.message);
    });
  }

  function handleAddCategory() {
    const name = newCategoryName.trim();
    if (!name) return;

    startTransition(async () => {
      const res = await createExpenseCategoryAction(name);
      if (!res.ok) toast.error(res.message);
      else {
        setNewCategoryName("");
        toast.success(res.message);
      }
    });
  }

  function handleConfirmDelete() {
    if (!deleteTarget) return;
    const target = deleteTarget;
    startTransition(async () => {
      const res =
        target.kind === "income"
          ? await deleteIncomeAction(target.id)
          : target.kind === "expense"
            ? await deleteExpenseAction(target.id)
            : await deleteBudgetAction(target.id);
      if (!res.ok) toast.error(res.message);
      else toast.success(res.message);
    });
  }

  const tabs: Array<{ key: FinanceTab; label: string }> = [
    { key: "overview", label: "Overview" },
    { key: "income", label: `Income (${monthIncome.length})` },
    { key: "expenses", label: `Expenses (${monthExpenses.length})` },
    { key: "budgets", label: "Budgets" },
    { key: "savings", label: "Savings & snapshots" },
    { key: "fi", label: "FI calculator" },
  ];

  const recentAvgMonthlyExpense = useMemo(() => {
    const activeMonths = trendSeries.filter((p) => p.expenses > 0);
    if (activeMonths.length === 0) return null;
    const total = activeMonths.reduce((acc, p) => acc + p.expenses, 0);
    return total / activeMonths.length;
  }, [trendSeries]);

  const expenseDelta = summary.expenseTotal - prevSummary.expenseTotal;

  return (
    <>
      <PageHeader
        compact
        title="Finance"
        subtitle={`${monthLabel} · Manual-entry tracking in ${currency} · Savings never double-counted as expenses`}
        utilities={<HeaderUtilities showQuickAdd={false} />}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary-hero"
              onClick={() => {
                setEditingIncome(null);
                setIncomeDialogOpen(true);
              }}
            >
              <Plus className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              <span>Add income</span>
            </Button>
            <Button
              variant="primary-hero"
              onClick={() => {
                if (activeCategories.length === 0) {
                  setTab("expenses");
                  toast.error("Add expense categories first.");
                  return;
                }
                setEditingExpense(null);
                setExpenseDialogOpen(true);
              }}
            >
              <Plus className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              <span>Add expense</span>
            </Button>
          </div>
        }
      />

      {loadError && (
        <div
          role="alert"
          className="rounded-[16px] border border-destructive bg-card px-[22px] py-3.5 text-[13.5px] text-destructive"
        >
          {loadError}
        </div>
      )}

      {/* Month switcher & tab bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Previous month"
            onClick={() => setMonthKey(shiftMonthKey(monthKey, -1))}
            className="inline-flex h-10 w-10 items-center justify-center rounded-[12px] border border-input bg-card text-foreground hover:bg-background cursor-pointer"
          >
            <ChevronLeft className="h-[18px] w-[18px]" strokeWidth={1.8} aria-hidden="true" />
          </button>
          <span className="min-w-[140px] text-center text-[14px] font-semibold text-foreground">
            {monthLabel}
          </span>
          <button
            type="button"
            aria-label="Next month"
            onClick={() => setMonthKey(shiftMonthKey(monthKey, 1))}
            className="inline-flex h-10 w-10 items-center justify-center rounded-[12px] border border-input bg-card text-foreground hover:bg-background cursor-pointer"
          >
            <ChevronRight className="h-[18px] w-[18px]" strokeWidth={1.8} aria-hidden="true" />
          </button>
          {monthKey !== getMonthKey(todayIso) && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setMonthKey(getMonthKey(todayIso))}
            >
              This month
            </Button>
          )}
        </div>

        <div
          role="tablist"
          aria-label="Finance views"
          className="flex flex-wrap gap-1.5"
        >
          {tabs.map((item) => {
            const active = tab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(item.key)}
                className={cn(
                  "h-10 rounded-[12px] px-3.5 text-[13.5px] font-semibold cursor-pointer",
                  active
                    ? "bg-primary text-primary-foreground"
                    : "border border-input bg-card text-foreground hover:bg-background",
                )}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* First-time default category helper */}
      {!loadError && categories.length === 0 && (
        <Panel title="Set up expense categories" meta="One-time step">
          <EmptyState
            message="Add the default categories (Food, Transport, Shopping, Bills, Health, Education, Entertainment, Personal, Other) to start tracking expenses and budgets."
            action={
              <Button
                disabled={isPending}
                onClick={() => {
                  startTransition(async () => {
                    const res = await seedDefaultExpenseCategoriesAction();
                    if (!res.ok) toast.error(res.message);
                    else toast.success(res.message);
                  });
                }}
              >
                Add default categories
              </Button>
            }
          />
        </Panel>
      )}

      {/* OVERVIEW */}
      {tab === "overview" && (
        <>
          <div className="grid grid-cols-1 gap-[14px] min-[640px]:grid-cols-3 min-[900px]:gap-[18px]">
            <Panel title="Income" meta={monthLabel}>
              <Metric
                value={formatMoney(summary.incomeTotal, currency)}
                context={`${monthIncome.length} ${monthIncome.length === 1 ? "entry" : "entries"}`}
                change={`Last month: ${formatMoney(prevSummary.incomeTotal, currency)}`}
              />
            </Panel>

            <Panel title="Expenses" meta={monthLabel}>
              <Metric
                value={formatMoney(summary.expenseTotal, currency)}
                context={`${monthExpenses.length} ${monthExpenses.length === 1 ? "entry" : "entries"}`}
                change={
                  prevSummary.expenseTotal > 0
                    ? `${expenseDelta >= 0 ? "+" : "-"}${formatMoney(
                        Math.abs(expenseDelta),
                        currency,
                      )} vs last month`
                    : "No expenses recorded last month."
                }
                tone={
                  prevSummary.expenseTotal === 0
                    ? "neutral"
                    : expenseDelta > 0
                      ? "bad"
                      : "good"
                }
              />
            </Panel>

            <Panel title="Net difference" meta="Income − Expenses">
              <Metric
                value={formatMoney(summary.netDifference, currency)}
                context="Before savings allocations"
                tone={
                  summary.netDifference > 0
                    ? "good"
                    : summary.netDifference < 0
                      ? "bad"
                      : "neutral"
                }
              />
            </Panel>
          </div>

          <div className="grid grid-cols-1 gap-[14px] min-[900px]:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] min-[900px]:gap-[18px]">
            <Panel
              title="Monthly budget"
              meta={monthLabel}
              action={
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setTab("budgets")}
                >
                  Edit budgets
                </Button>
              }
            >
              {summary.overallBudget === null ? (
                <EmptyState
                  message="No overall spending budget set for this month."
                  action={
                    <Button
                      variant="secondary"
                      onClick={() => setTab("budgets")}
                    >
                      Set budget
                    </Button>
                  }
                />
              ) : (
                <div className="flex flex-col gap-3">
                  <ProgressBar
                    label={`${formatMoney(summary.expenseTotal, currency)} of ${formatMoney(
                      summary.overallBudget,
                      currency,
                    )}`}
                    valueLabel={`${summary.budgetUsedPercent ?? 0}%`}
                    percent={summary.budgetUsedPercent ?? 0}
                    color={summary.isOverBudget ? "amber" : "primary"}
                  />
                  <div className="flex items-center justify-between text-[13px]">
                    <span className="text-muted-foreground">
                      {summary.isOverBudget ? "Over budget by" : "Remaining"}
                    </span>
                    <Tag variant={summary.isOverBudget ? "overdue" : "ok"}>
                      {formatMoney(Math.abs(summary.budgetRemaining ?? 0), currency)}
                    </Tag>
                  </div>
                </div>
              )}
            </Panel>

            <Panel title="Spending by category" meta={monthLabel}>
              {categoryBreakdown.length === 0 ? (
                <EmptyState
                  message="No expenses this month. Add an expense to see your category breakdown."
                  action={
                    activeCategories.length > 0 ? (
                      <Button
                        variant="secondary"
                        onClick={() => {
                          setEditingExpense(null);
                          setExpenseDialogOpen(true);
                        }}
                      >
                        Add expense
                      </Button>
                    ) : undefined
                  }
                />
              ) : (
                <div className="flex flex-col gap-3">
                  {categoryBreakdown.map((item) => (
                    <ProgressBar
                      key={item.categoryId}
                      label={
                        item.isOverBudget
                          ? `${item.categoryName} (over budget)`
                          : item.categoryName
                      }
                      valueLabel={
                        item.budget !== null
                          ? `${formatMoney(item.spent, currency)} / ${formatMoney(
                              item.budget,
                              currency,
                            )}`
                          : `${formatMoney(item.spent, currency)} (${item.sharePercent}%)`
                      }
                      percent={
                        item.usedPercent !== null
                          ? item.usedPercent
                          : item.sharePercent
                      }
                      color={item.isOverBudget ? "amber" : "primary"}
                    />
                  ))}
                </div>
              )}
            </Panel>
          </div>

          <Panel title="Income vs expenses" meta="6-month trend">
            <FinanceTrendChart data={trendSeries} currency={currency} />
          </Panel>
        </>
      )}

      {/* INCOME */}
      {tab === "income" && (
        <Panel
          title="Income records"
          meta={`${formatMoney(summary.incomeTotal, currency)} in ${monthLabel}`}
        >
          {monthIncome.length === 0 ? (
            <EmptyState
              message="No income recorded for this month."
              action={
                <Button
                  variant="secondary"
                  onClick={() => {
                    setEditingIncome(null);
                    setIncomeDialogOpen(true);
                  }}
                >
                  Add income
                </Button>
              }
            />
          ) : (
            <div className="flex flex-col">
              {monthIncome.map((row, idx) => (
                <Row
                  key={row.id}
                  first={idx === 0}
                  title={row.source}
                  note={`${formatShortIsoDate(row.received_date)}${
                    row.notes ? ` · ${row.notes}` : ""
                  }`}
                  trailing={
                    <div className="flex items-center gap-2">
                      {row.is_recurring && <Tag>Recurring</Tag>}
                      <span className="font-semibold text-success tabular-nums">
                        +{formatMoney(row.amount, currency)}
                      </span>
                      <button
                        type="button"
                        aria-label={`Edit income "${row.source}"`}
                        onClick={() => {
                          setEditingIncome(row);
                          setIncomeDialogOpen(true);
                        }}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-[8px] text-muted-foreground hover:bg-background hover:text-foreground cursor-pointer"
                      >
                        <Pencil className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete income "${row.source}"`}
                        onClick={() =>
                          setDeleteTarget({
                            kind: "income",
                            id: row.id,
                            label: `${row.source} (${formatMoney(row.amount, currency)})`,
                          })
                        }
                        className="inline-flex h-9 w-9 items-center justify-center rounded-[8px] text-muted-foreground hover:bg-background hover:text-destructive cursor-pointer"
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
      )}

      {/* EXPENSES & CATEGORIES */}
      {tab === "expenses" && (
        <div className="flex flex-col gap-[18px]">
          <Panel
            title="Expense records"
            meta={`${formatMoney(summary.expenseTotal, currency)} in ${monthLabel}`}
          >
            {monthExpenses.length === 0 ? (
              <EmptyState
                message="No expenses recorded for this month."
                action={
                  activeCategories.length > 0 ? (
                    <Button
                      variant="secondary"
                      onClick={() => {
                        setEditingExpense(null);
                        setExpenseDialogOpen(true);
                      }}
                    >
                      Add expense
                    </Button>
                  ) : undefined
                }
              />
            ) : (
              <div className="flex flex-col">
                {monthExpenses.map((row, idx) => {
                  const catName =
                    categoryMap.get(row.category_id)?.name ?? "Uncategorized";
                  return (
                    <Row
                      key={row.id}
                      first={idx === 0}
                      title={row.description}
                      note={`${formatShortIsoDate(row.expense_date)} · ${catName}${
                        row.notes ? ` · ${row.notes}` : ""
                      }`}
                      trailing={
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-foreground tabular-nums">
                            {formatMoney(row.amount, currency)}
                          </span>
                          <button
                            type="button"
                            aria-label={`Edit expense "${row.description}"`}
                            onClick={() => {
                              setEditingExpense(row);
                              setExpenseDialogOpen(true);
                            }}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-[8px] text-muted-foreground hover:bg-background hover:text-foreground cursor-pointer"
                          >
                            <Pencil className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Delete expense "${row.description}"`}
                            onClick={() =>
                              setDeleteTarget({
                                kind: "expense",
                                id: row.id,
                                label: `${row.description} (${formatMoney(row.amount, currency)})`,
                              })
                            }
                            className="inline-flex h-9 w-9 items-center justify-center rounded-[8px] text-muted-foreground hover:bg-background hover:text-destructive cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
                          </button>
                        </div>
                      }
                    />
                  );
                })}
              </div>
            )}
          </Panel>

          <Panel
            title="Expense categories"
            meta={`${activeCategories.length} active`}
          >
            <div className="flex gap-2">
              <Input
                type="text"
                placeholder="Add custom category (e.g. Travel)"
                aria-label="New expense category name"
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddCategory();
                  }
                }}
              />
              <Button
                variant="secondary"
                disabled={isPending || !newCategoryName.trim()}
                onClick={handleAddCategory}
              >
                Add
              </Button>
            </div>

            {categories.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-2">
                {categories.map((cat) => (
                  <span
                    key={cat.id}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-[8px] bg-background px-2.5 py-1.5 text-[13px]",
                      cat.is_archived && "opacity-55",
                    )}
                  >
                    <span className={cn(cat.is_archived && "line-through")}>
                      {cat.name}
                    </span>
                    <button
                      type="button"
                      aria-label={
                        cat.is_archived
                          ? `Restore category "${cat.name}"`
                          : `Archive category "${cat.name}"`
                      }
                      onClick={() => {
                        startTransition(async () => {
                          const res = await setExpenseCategoryArchivedAction(
                            cat.id,
                            !cat.is_archived,
                          );
                          if (!res.ok) toast.error(res.message);
                          else toast.success(res.message);
                        });
                      }}
                      className="text-muted-foreground hover:text-foreground cursor-pointer"
                    >
                      {cat.is_archived ? (
                        <ArchiveRestore className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden="true" />
                      ) : (
                        <Archive className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden="true" />
                      )}
                    </button>
                  </span>
                ))}
              </div>
            )}
          </Panel>
        </div>
      )}

      {/* BUDGETS */}
      {tab === "budgets" && (
        <div className="flex flex-col gap-[18px]">
          <Panel title="Overall monthly budget" meta={monthLabel}>
            <div className="flex flex-col gap-3 min-[560px]:flex-row min-[560px]:items-center">
              <Input
                type="number"
                inputMode="decimal"
                min="0"
                step="1"
                aria-label="Overall monthly budget amount"
                placeholder={`Target spending (${currency})`}
                value={
                  budgetDrafts.__overall__ ??
                  (overallBudgetRow ? String(overallBudgetRow.amount) : "")
                }
                onChange={(e) =>
                  setBudgetDrafts((prev) => ({
                    ...prev,
                    __overall__: e.target.value,
                  }))
                }
              />
              <div className="flex items-center gap-2">
                <Button
                  disabled={isPending}
                  onClick={() =>
                    handleSaveBudget(
                      null,
                      budgetDrafts.__overall__ ??
                        String(overallBudgetRow?.amount ?? ""),
                    )
                  }
                >
                  Save budget
                </Button>
                {overallBudgetRow && (
                  <Button
                    variant="destructive"
                    disabled={isPending}
                    onClick={() =>
                      setDeleteTarget({
                        kind: "budget",
                        id: overallBudgetRow.id,
                        label: `overall budget for ${monthLabel}`,
                      })
                    }
                  >
                    Remove
                  </Button>
                )}
              </div>
            </div>
            {summary.overallBudget !== null && (
              <p className="text-[13px] text-muted-foreground tabular-nums">
                Spent {formatMoney(summary.expenseTotal, currency)} of{" "}
                {formatMoney(summary.overallBudget, currency)} ·{" "}
                {summary.isOverBudget
                  ? `Over by ${formatMoney(Math.abs(summary.budgetRemaining ?? 0), currency)}`
                  : `${formatMoney(summary.budgetRemaining ?? 0, currency)} remaining`}
              </p>
            )}
          </Panel>

          <Panel title="Category budgets (optional)" meta={monthLabel}>
            {activeCategories.length === 0 ? (
              <p className="text-[14px] text-muted-foreground">
                Add expense categories first to set per-category limits.
              </p>
            ) : (
              <div className="flex flex-col">
                {activeCategories.map((cat, idx) => {
                  const row = getCategoryBudgetRow(cat.id);
                  const spent = monthExpenses
                    .filter((e) => e.category_id === cat.id)
                    .reduce((acc, e) => acc + Number(e.amount), 0);
                  const draft =
                    budgetDrafts[cat.id] ?? (row ? String(row.amount) : "");

                  return (
                    <div
                      key={cat.id}
                      className={cn(
                        "flex flex-col gap-2 py-2.5 min-[640px]:flex-row min-[640px]:items-center min-[640px]:justify-between",
                        idx > 0 && "border-t border-border",
                      )}
                    >
                      <div className="min-w-0">
                        <div className="text-[14px] font-medium text-foreground">
                          {cat.name}
                        </div>
                        <div className="text-[12.5px] text-muted-foreground tabular-nums">
                          Spent {formatMoney(spent, currency)}
                          {row
                            ? spent > row.amount
                              ? ` · Over by ${formatMoney(spent - row.amount, currency)}`
                              : ` · ${formatMoney(row.amount - spent, currency)} left`
                            : ""}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <Input
                          type="number"
                          inputMode="decimal"
                          min="0"
                          step="1"
                          aria-label={`${cat.name} budget`}
                          placeholder="No limit"
                          value={draft}
                          onChange={(e) =>
                            setBudgetDrafts((prev) => ({
                              ...prev,
                              [cat.id]: e.target.value,
                            }))
                          }
                          className="h-10 w-[140px]"
                        />
                        <Button
                          variant="secondary"
                          size="sm"
                          disabled={isPending || draft === ""}
                          onClick={() => handleSaveBudget(cat.id, draft)}
                        >
                          Save
                        </Button>
                        {row && (
                          <button
                            type="button"
                            aria-label={`Remove ${cat.name} budget`}
                            onClick={() =>
                              setDeleteTarget({
                                kind: "budget",
                                id: row.id,
                                label: `${cat.name} budget`,
                              })
                            }
                            className="inline-flex h-9 w-9 items-center justify-center rounded-[8px] text-muted-foreground hover:bg-background hover:text-destructive cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Panel>
        </div>
      )}

      {/* SAVINGS & SNAPSHOTS */}
      {tab === "savings" && (
        <SavingsSection
          emergencyFund={emergencyFund}
          savingsGoals={savingsGoals}
          contributions={contributions}
          snapshots={snapshots}
          todayIso={todayIso}
          currency={currency}
        />
      )}

      {/* FINANCIAL INDEPENDENCE */}
      {tab === "fi" && (
        <FiSection
          savedAssumptions={fiAssumptions}
          projectionSnapshots={fiSnapshots}
          latestFinanceSnapshot={snapshots[0] ?? null}
          recentAvgMonthlyExpense={recentAvgMonthlyExpense}
          todayIso={todayIso}
          currency={currency}
          fiLoadError={fiLoadError}
        />
      )}

      <IncomeFormDialog
        open={incomeDialogOpen}
        mode={editingIncome ? "edit" : "create"}
        defaultDate={defaultEntryDate}
        currency={currency}
        initialRecord={editingIncome}
        onClose={() => setIncomeDialogOpen(false)}
        onSubmit={async (payload) => {
          const res = editingIncome
            ? await updateIncomeAction(editingIncome.id, payload)
            : await createIncomeAction(payload);
          if (res.ok) toast.success(res.message);
          return { ok: res.ok, message: res.message };
        }}
      />

      <ExpenseFormDialog
        open={expenseDialogOpen}
        mode={editingExpense ? "edit" : "create"}
        defaultDate={defaultEntryDate}
        currency={currency}
        categories={categories}
        initialRecord={editingExpense}
        onClose={() => setExpenseDialogOpen(false)}
        onSubmit={async (payload) => {
          const res = editingExpense
            ? await updateExpenseAction(editingExpense.id, payload)
            : await createExpenseAction(payload);
          if (res.ok) toast.success(res.message);
          return { ok: res.ok, message: res.message };
        }}
      />

      <ConfirmDeleteDialog
        open={Boolean(deleteTarget)}
        title="Delete this record?"
        description={
          deleteTarget
            ? `"${deleteTarget.label}" will be permanently removed.`
            : ""
        }
        confirmLabel="Delete"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </>
  );
}

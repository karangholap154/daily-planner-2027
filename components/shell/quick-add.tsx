"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  CalendarDays,
  Check,
  CheckSquare,
  NotebookPen,
  Repeat,
  SkipForward,
  Wallet,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button, FormField, Input, Select } from "@/components/daymark";
import { createTaskAction } from "@/lib/actions/tasks";
import {
  createExpenseAction,
  seedDefaultExpenseCategoriesAction,
} from "@/lib/actions/finance";
import { setHabitLogAction } from "@/lib/actions/habits";
import {
  createStepsRecordAction,
  createWeightRecordAction,
} from "@/lib/actions/health";
import {
  loadQuickAddContextAction,
  type QuickAddExpenseCategory,
  type QuickAddHabit,
} from "@/lib/actions/quick-add";
import { TASK_CATEGORIES } from "@/lib/validation/planning";
import { DEFAULT_CURRENCY } from "@/lib/constants";
import type {
  HabitLogStatus,
  TaskPriority,
} from "@/lib/supabase/database.types";
import { cn } from "@/lib/utils";

type QuickAddTab = "task" | "expense" | "habit" | "health";

const TABS: Array<{
  id: QuickAddTab;
  label: string;
  icon: typeof CheckSquare;
}> = [
  { id: "task", label: "Task", icon: CheckSquare },
  { id: "expense", label: "Expense", icon: Wallet },
  { id: "habit", label: "Habit", icon: Repeat },
  { id: "health", label: "Health", icon: Activity },
];

export function QuickAddDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [openCount, setOpenCount] = useState(0);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
      if (!wasOpenRef.current) {
        wasOpenRef.current = true;
        // Increment after showModal via microtask so form resets cleanly on open
        queueMicrotask(() => setOpenCount((c) => c + 1));
      }
    } else if (!open && dialog.open) {
      wasOpenRef.current = false;
      dialog.close();
    }
  }, [open]);

  function handleClose() {
    wasOpenRef.current = false;
    dialogRef.current?.close();
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="quick-add-title"
      onClose={() => {
        if (dialogRef.current) {
          dialogRef.current.returnValue = "";
        }
        wasOpenRef.current = false;
        onClose();
      }}
      onPointerDown={(event) => {
        const dialog = dialogRef.current;
        if (!dialog) return;
        const rect = dialog.getBoundingClientRect();
        const outside =
          event.clientX < rect.left ||
          event.clientX > rect.right ||
          event.clientY < rect.top ||
          event.clientY > rect.bottom;
        if (outside) {
          dialog.close();
        }
      }}
      className="m-0 mt-auto max-h-[88dvh] w-full max-w-full overflow-y-auto rounded-t-[20px] bg-card p-[22px] text-foreground shadow-[var(--floating-shadow)] min-[900px]:m-auto min-[900px]:max-w-[500px] min-[900px]:rounded-[20px]"
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h1
            id="quick-add-title"
            className="font-display text-[18px] leading-[1.3] font-bold tracking-[-0.01em]"
          >
            Quick add
          </h1>
          <p className="mt-0.5 text-[12.5px] text-muted-foreground">
            Capture a record without leaving this screen.
          </p>
        </div>
        <button
          type="button"
          onClick={handleClose}
          aria-label="Close quick add"
          className="inline-flex h-11 w-11 items-center justify-center rounded-[12px] text-muted-foreground hover:bg-background hover:text-foreground cursor-pointer"
        >
          <X className="h-[18px] w-[18px]" strokeWidth={1.8} aria-hidden="true" />
        </button>
      </div>

      {open && (
        <QuickAddBody key={openCount} onClose={handleClose} />
      )}
    </dialog>
  );
}

function QuickAddBody({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const [tab, setTab] = useState<QuickAddTab>("task");
  const [loadingCtx, setLoadingCtx] = useState(true);
  const [ctxError, setCtxError] = useState<string | null>(null);
  const [todayIso, setTodayIso] = useState("");
  const [currency, setCurrency] = useState(DEFAULT_CURRENCY);
  const [categories, setCategories] = useState<QuickAddExpenseCategory[]>([]);
  const [habits, setHabits] = useState<QuickAddHabit[]>([]);

  // Form states (preserved across tab switches within the same open dialog)
  const [taskTitle, setTaskTitle] = useState("");
  const [taskDue, setTaskDue] = useState("");
  const [taskPriority, setTaskPriority] = useState<TaskPriority>("medium");
  const [taskCategory, setTaskCategory] = useState<string>("Personal");

  const [expAmount, setExpAmount] = useState("");
  const [expDesc, setExpDesc] = useState("");
  const [expCategoryId, setExpCategoryId] = useState("");
  const [expDate, setExpDate] = useState("");

  const [healthMode, setHealthMode] = useState<"weight" | "steps">("weight");
  const [healthValue, setHealthValue] = useState("");
  const [weightUnit, setWeightUnit] = useState<"kg" | "lb">("kg");
  const [healthDate, setHealthDate] = useState("");

  const [formError, setFormError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    let active = true;
    loadQuickAddContextAction()
      .then((res) => {
        if (!active) return;
        setLoadingCtx(false);
        if (!res.ok) {
          setCtxError(res.error);
          return;
        }
        setTodayIso(res.todayIso);
        setCurrency(res.currency);
        setCategories(res.expenseCategories);
        setHabits(res.habits);
        setTaskDue((prev) => prev || res.todayIso);
        setExpDate((prev) => prev || res.todayIso);
        setHealthDate((prev) => prev || res.todayIso);
        setExpCategoryId((prev) => prev || res.expenseCategories[0]?.id || "");
      })
      .catch(() => {
        if (!active) return;
        setLoadingCtx(false);
        setCtxError("Could not load quick add options right now.");
      });

    return () => {
      active = false;
    };
  }, []);

  function switchTab(next: QuickAddTab) {
    setFormError(null);
    setTab(next);
  }

  function handleSaveTask(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    startTransition(async () => {
      const result = await createTaskAction({
        title: taskTitle,
        description: "",
        category: taskCategory,
        priority: taskPriority,
        status: "not_started",
        start_date: "",
        due_date: taskDue,
        start_time: "",
        end_time: "",
        recurrence: null,
      });

      if (!result.ok) {
        setFormError(result.message);
        return;
      }

      toast.success(result.message);
      router.refresh();
      onClose();
    });
  }

  function handleSaveExpense(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    startTransition(async () => {
      const result = await createExpenseAction({
        amount: expAmount,
        expense_date: expDate || todayIso,
        category_id: expCategoryId,
        description: expDesc,
        notes: "",
      });

      if (!result.ok) {
        setFormError(result.message);
        return;
      }

      toast.success(result.message);
      router.refresh();
      onClose();
    });
  }

  function handleSeedCategories() {
    setFormError(null);
    startTransition(async () => {
      const seedRes = await seedDefaultExpenseCategoriesAction();
      if (!seedRes.ok) {
        setFormError(seedRes.message);
        return;
      }
      const ctx = await loadQuickAddContextAction();
      if (ctx.ok) {
        setCategories(ctx.expenseCategories);
        setExpCategoryId(ctx.expenseCategories[0]?.id ?? "");
      }
      toast.success(seedRes.message);
    });
  }

  function handleToggleHabit(habitId: string, nextStatus: HabitLogStatus) {
    if (!todayIso) return;
    setFormError(null);
    const current = habits.find((h) => h.id === habitId)?.todayStatus ?? null;
    const targetStatus: HabitLogStatus | null =
      current === nextStatus ? null : nextStatus;

    setHabits((prev) =>
      prev.map((h) =>
        h.id === habitId ? { ...h, todayStatus: targetStatus } : h,
      ),
    );

    startTransition(async () => {
      const result = await setHabitLogAction(habitId, todayIso, targetStatus);
      if (!result.ok) {
        setHabits((prev) =>
          prev.map((h) =>
            h.id === habitId ? { ...h, todayStatus: current } : h,
          ),
        );
        setFormError(result.message);
        return;
      }
      toast.success(result.message);
      router.refresh();
    });
  }

  function handleSaveHealth(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    startTransition(async () => {
      const result =
        healthMode === "weight"
          ? await createWeightRecordAction({
              record_date: healthDate || todayIso,
              value: healthValue,
              unit: weightUnit,
              notes: "",
            })
          : await createStepsRecordAction({
              record_date: healthDate || todayIso,
              value: healthValue,
              notes: "",
            });

      if (!result.ok) {
        setFormError(result.message);
        return;
      }

      toast.success(result.message);
      router.refresh();
      onClose();
    });
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Segmented tabs */}
      <div
        role="tablist"
        aria-label="Quick add record type"
        className="grid grid-cols-4 gap-1 rounded-[12px] bg-background p-1"
      >
        {TABS.map(({ id, label, icon: Icon }) => {
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => switchTab(id)}
              className={cn(
                "flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-[9px] px-1.5 py-1.5 text-[12px] font-semibold transition-colors cursor-pointer min-[900px]:flex-row min-[900px]:gap-1.5 min-[900px]:text-[13px]",
                active
                  ? "bg-card text-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Icon className="h-[15px] w-[15px]" strokeWidth={1.8} aria-hidden="true" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {formError && (
        <p
          role="alert"
          className="rounded-[10px] bg-background px-3 py-2 text-[13px] text-destructive"
        >
          {formError}
        </p>
      )}

      {ctxError && tab !== "task" && (
        <p
          role="alert"
          className="rounded-[10px] bg-background px-3 py-2 text-[13px] text-destructive"
        >
          {ctxError}
        </p>
      )}

      {/* TASK */}
      {tab === "task" && (
        <form onSubmit={handleSaveTask} className="flex flex-col gap-3">
          <FormField id="qa-task-title" label="Task title">
            <Input
              id="qa-task-title"
              autoFocus
              required
              maxLength={200}
              placeholder="e.g. Pay electricity bill"
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
            />
          </FormField>

          <div className="grid grid-cols-1 gap-3 min-[460px]:grid-cols-2">
            <FormField id="qa-task-due" label="Due date">
              <Input
                id="qa-task-due"
                type="date"
                value={taskDue}
                onChange={(e) => setTaskDue(e.target.value)}
              />
            </FormField>

            <FormField id="qa-task-priority" label="Priority">
              <Select
                id="qa-task-priority"
                value={taskPriority}
                onChange={(e) => setTaskPriority(e.target.value as TaskPriority)}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </Select>
            </FormField>
          </div>

          <FormField id="qa-task-category" label="Category">
            <Select
              id="qa-task-category"
              value={taskCategory}
              onChange={(e) => setTaskCategory(e.target.value)}
            >
              {TASK_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </Select>
          </FormField>

          <div className="flex items-center justify-end gap-2 pt-1">
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={isPending}>
              {isPending ? "Adding…" : "Add task"}
            </Button>
          </div>
        </form>
      )}

      {/* EXPENSE */}
      {tab === "expense" && (
        loadingCtx ? (
          <p className="py-4 text-[13.5px] text-muted-foreground">
            Loading categories…
          </p>
        ) : categories.length === 0 ? (
          <div className="flex flex-col items-start gap-3 rounded-[12px] bg-background p-4">
            <p className="text-[13.5px] text-muted-foreground">
              No expense categories yet. Add the default set to log expenses.
            </p>
            <Button
              variant="primary"
              disabled={isPending}
              onClick={handleSeedCategories}
            >
              {isPending ? "Adding…" : "Load default categories"}
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSaveExpense} className="flex flex-col gap-3">
            <div className="grid grid-cols-1 gap-3 min-[460px]:grid-cols-2">
              <FormField id="qa-exp-amount" label={`Amount (${currency})`}>
                <Input
                  id="qa-exp-amount"
                  type="number"
                  inputMode="decimal"
                  step="0.01"
                  min="0.01"
                  required
                  autoFocus
                  placeholder="0"
                  value={expAmount}
                  onChange={(e) => setExpAmount(e.target.value)}
                />
              </FormField>

              <FormField id="qa-exp-date" label="Date">
                <Input
                  id="qa-exp-date"
                  type="date"
                  required
                  value={expDate}
                  onChange={(e) => setExpDate(e.target.value)}
                />
              </FormField>
            </div>

            <FormField id="qa-exp-desc" label="Description">
              <Input
                id="qa-exp-desc"
                required
                maxLength={200}
                placeholder="e.g. Groceries, lunch, metro"
                value={expDesc}
                onChange={(e) => setExpDesc(e.target.value)}
              />
            </FormField>

            <FormField id="qa-exp-category" label="Category">
              <Select
                id="qa-exp-category"
                required
                value={expCategoryId}
                onChange={(e) => setExpCategoryId(e.target.value)}
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </Select>
            </FormField>

            <div className="flex items-center justify-end gap-2 pt-1">
              <Button variant="secondary" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" disabled={isPending}>
                {isPending ? "Saving…" : "Add expense"}
              </Button>
            </div>
          </form>
        )
      )}

      {/* HABIT */}
      {tab === "habit" && (
        loadingCtx ? (
          <p className="py-4 text-[13.5px] text-muted-foreground">
            Loading today’s habits…
          </p>
        ) : habits.length === 0 ? (
          <div className="flex flex-col items-start gap-3 rounded-[12px] bg-background p-4">
            <p className="text-[13.5px] text-muted-foreground">
              No active habits yet. Create your first habit on the Habits page.
            </p>
            <Link
              href="/habits"
              onClick={onClose}
              className="inline-flex h-11 items-center rounded-[12px] bg-primary px-4 text-[13.5px] font-semibold text-primary-foreground"
            >
              Open habits
            </Link>
          </div>
        ) : (
          <div className="flex flex-col">
            <p className="mb-2 text-[12.5px] text-muted-foreground">
              Log for today ({todayIso}). Tap again to clear.
            </p>
            <div className="flex max-h-[280px] flex-col overflow-y-auto">
              {habits.map((habit, idx) => {
                const done = habit.todayStatus === "completed";
                const skipped = habit.todayStatus === "skipped";
                return (
                  <div
                    key={habit.id}
                    className={cn(
                      "flex min-h-[52px] items-center justify-between gap-2 py-2",
                      idx > 0 && "border-t border-border",
                    )}
                  >
                    <div className="min-w-0">
                      <div
                        className={cn(
                          "truncate text-[14px] font-medium",
                          done
                            ? "text-success"
                            : skipped
                              ? "text-muted-foreground"
                              : "text-foreground",
                        )}
                      >
                        {habit.name}
                      </div>
                      <div className="text-[12px] text-muted-foreground">
                        {done
                          ? "Completed today"
                          : skipped
                            ? "Skipped today"
                            : habit.category}
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleToggleHabit(habit.id, "completed")}
                        aria-label={`Mark ${habit.name} completed`}
                        aria-pressed={done}
                        className={cn(
                          "inline-flex h-11 items-center gap-1 rounded-[10px] px-3 text-[12.5px] font-semibold transition-colors cursor-pointer disabled:opacity-45",
                          done
                            ? "bg-success text-white dark:text-background"
                            : "border border-input bg-transparent text-foreground hover:bg-background",
                        )}
                      >
                        <Check className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                        <span>Done</span>
                      </button>
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleToggleHabit(habit.id, "skipped")}
                        aria-label={`Skip ${habit.name} today`}
                        aria-pressed={skipped}
                        className={cn(
                          "inline-flex h-11 items-center gap-1 rounded-[10px] px-2.5 text-[12.5px] font-semibold transition-colors cursor-pointer disabled:opacity-45",
                          skipped
                            ? "border-2 border-success bg-transparent text-success"
                            : "border border-input bg-transparent text-muted-foreground hover:bg-background hover:text-foreground",
                        )}
                      >
                        <SkipForward
                          className="h-3.5 w-3.5"
                          strokeWidth={1.8}
                          aria-hidden="true"
                        />
                        <span>Skip</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )
      )}

      {/* HEALTH */}
      {tab === "health" && (
        <form onSubmit={handleSaveHealth} className="flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-1 rounded-[10px] bg-background p-1">
            <button
              type="button"
              onClick={() => {
                setHealthMode("weight");
                setHealthValue("");
                setFormError(null);
              }}
              aria-pressed={healthMode === "weight"}
              className={cn(
                "h-11 rounded-[8px] text-[13px] font-semibold transition-colors cursor-pointer",
                healthMode === "weight"
                  ? "bg-card text-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              Weight
            </button>
            <button
              type="button"
              onClick={() => {
                setHealthMode("steps");
                setHealthValue("");
                setFormError(null);
              }}
              aria-pressed={healthMode === "steps"}
              className={cn(
                "h-11 rounded-[8px] text-[13px] font-semibold transition-colors cursor-pointer",
                healthMode === "steps"
                  ? "bg-card text-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              Steps
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 min-[460px]:grid-cols-2">
            <FormField
              id="qa-health-value"
              label={
                healthMode === "weight"
                  ? `Weight (${weightUnit})`
                  : "Steps"
              }
            >
              <Input
                id="qa-health-value"
                type="number"
                inputMode={healthMode === "weight" ? "decimal" : "numeric"}
                step={healthMode === "weight" ? "0.1" : "1"}
                min={healthMode === "weight" ? "0.1" : "1"}
                required
                autoFocus
                placeholder={healthMode === "weight" ? "72.4" : "8000"}
                value={healthValue}
                onChange={(e) => setHealthValue(e.target.value)}
              />
            </FormField>

            <FormField id="qa-health-date" label="Date">
              <Input
                id="qa-health-date"
                type="date"
                required
                value={healthDate}
                onChange={(e) => setHealthDate(e.target.value)}
              />
            </FormField>
          </div>

          {healthMode === "weight" && (
            <FormField id="qa-weight-unit" label="Unit">
              <Select
                id="qa-weight-unit"
                value={weightUnit}
                onChange={(e) =>
                  setWeightUnit(e.target.value === "lb" ? "lb" : "kg")
                }
              >
                <option value="kg">Kilograms (kg)</option>
                <option value="lb">Pounds (lb)</option>
              </Select>
            </FormField>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={isPending}>
              {isPending
                ? "Logging…"
                : healthMode === "weight"
                  ? "Log weight"
                  : "Log steps"}
            </Button>
          </div>
        </form>
      )}

      {/* Quick navigation links for Calendar & private Journal */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-[12.5px]">
        <div className="flex items-center gap-3">
          <Link
            href="/calendar"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 font-medium text-muted-foreground hover:text-foreground"
          >
            <CalendarDays className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden="true" />
            <span>Calendar</span>
          </Link>
          <Link
            href="/journal"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 font-medium text-muted-foreground hover:text-foreground"
          >
            <NotebookPen className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden="true" />
            <span>Journal</span>
          </Link>
        </div>

        <div className="hidden items-center gap-3 text-[12px] text-muted-foreground min-[900px]:flex">
          <span className="inline-flex items-center gap-1">
            <kbd className="rounded-[4px] bg-background px-1.5 py-0.5 font-sans text-[11px] font-semibold text-foreground">
              Ctrl/⌘ K
            </kbd>
            <span>Search</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <kbd className="rounded-[4px] bg-background px-1.5 py-0.5 font-sans text-[11px] font-semibold text-foreground">
              Esc
            </kbd>
            <span>Close</span>
          </span>
        </div>
      </div>
    </div>
  );
}

"use client";

import { useMemo, useState, useTransition } from "react";
import {
  Archive,
  ArchiveRestore,
  Check,
  Pencil,
  Plus,
  SkipForward,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import {
  Button,
  EmptyState,
  HabitWeek,
  PageHeader,
  Panel,
  Tag,
} from "@/components/daymark";
import { HeaderUtilities } from "@/components/shell/header-utilities";
import { ConfirmDeleteDialog } from "@/components/tasks/confirm-delete-dialog";
import {
  createHabitAction,
  deleteHabitAction,
  setHabitArchivedAction,
  setHabitLogAction,
  updateHabitAction,
} from "@/lib/actions/habits";
import type { WeekStart } from "@/lib/constants";
import {
  buildHabitWeekEntries,
  calculateHabitStats,
  formatHabitFrequencyLabel,
  isHabitScheduledOnDate,
} from "@/lib/habits/stats";
import type {
  HabitLogStatus,
  HabitWithLogs,
} from "@/lib/supabase/database.types";
import { cn } from "@/lib/utils";
import { HabitFormDialog } from "./habit-form-dialog";

type FilterKey = "active" | "archived";

export function HabitsWorkspace({
  habits,
  todayIso,
  weekStart,
  loadError,
}: {
  habits: HabitWithLogs[];
  todayIso: string;
  weekStart: WeekStart;
  loadError: string | null;
}) {
  const [filter, setFilter] = useState<FilterKey>("active");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<HabitWithLogs | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<HabitWithLogs | null>(null);
  const [isPending, startTransition] = useTransition();

  const activeHabits = useMemo(
    () => habits.filter((h) => !h.is_archived),
    [habits],
  );
  const archivedHabits = useMemo(
    () => habits.filter((h) => h.is_archived),
    [habits],
  );

  const scheduledToday = useMemo(
    () => activeHabits.filter((h) => isHabitScheduledOnDate(h, todayIso)),
    [activeHabits, todayIso],
  );

  const doneTodayCount = useMemo(
    () =>
      scheduledToday.filter((h) =>
        h.logs.some(
          (l) => l.log_date === todayIso && l.status === "completed",
        ),
      ).length,
    [scheduledToday, todayIso],
  );

  const visibleHabits = filter === "active" ? activeHabits : archivedHabits;

  function handleSetLog(
    habit: HabitWithLogs,
    nextStatus: HabitLogStatus | null,
  ) {
    const existing = habit.logs.find((l) => l.log_date === todayIso);
    const prevStatus: HabitLogStatus | null = existing?.status ?? null;
    const effectiveNext = prevStatus === nextStatus ? null : nextStatus;

    startTransition(async () => {
      const res = await setHabitLogAction(habit.id, todayIso, effectiveNext);
      if (!res.ok) {
        toast.error(res.message);
        return;
      }
      toast.success(res.message, {
        action: {
          label: "Undo",
          onClick: () => {
            startTransition(async () => {
              await setHabitLogAction(habit.id, todayIso, prevStatus);
            });
          },
        },
      });
    });
  }

  return (
    <>
      <PageHeader
        compact
        title="Habits"
        subtitle={`${doneTodayCount}/${scheduledToday.length} scheduled completed today · Skipped days preserve streaks`}
        utilities={<HeaderUtilities showQuickAdd={false} />}
        actions={
          <Button
            variant="primary-hero"
            onClick={() => {
              setEditingHabit(null);
              setDialogOpen(true);
            }}
          >
            <Plus className="h-[18px] w-[18px]" strokeWidth={2} aria-hidden="true" />
            <span>Add habit</span>
          </Button>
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

      {/* Legend + Filter bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" aria-label="Filter habits" className="flex gap-2">
          <button
            type="button"
            role="tab"
            aria-selected={filter === "active"}
            onClick={() => setFilter("active")}
            className={cn(
              "inline-flex h-10 items-center gap-2 rounded-[12px] px-3.5 text-[13.5px] font-semibold cursor-pointer",
              filter === "active"
                ? "bg-primary text-primary-foreground"
                : "border border-input bg-card text-foreground hover:bg-background",
            )}
          >
            <span>Active</span>
            <span className="text-[12px] tabular-nums">{activeHabits.length}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={filter === "archived"}
            onClick={() => setFilter("archived")}
            className={cn(
              "inline-flex h-10 items-center gap-2 rounded-[12px] px-3.5 text-[13.5px] font-semibold cursor-pointer",
              filter === "archived"
                ? "bg-primary text-primary-foreground"
                : "border border-input bg-card text-foreground hover:bg-background",
            )}
          >
            <span>Archived</span>
            <span className="text-[12px] tabular-nums">{archivedHabits.length}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[12.5px] text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-3 w-3 rounded-[3px] bg-success" />
            Done
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-3 w-3 rounded-[3px] border-2 border-success bg-transparent" />
            Skipped
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-3 w-3 rounded-[3px] bg-border" />
            Missed
          </span>
        </div>
      </div>

      <Panel
        title={filter === "active" ? "Active habits" : "Archived habits"}
        meta={`Week starts ${weekStart === "monday" ? "Monday" : "Sunday"}`}
      >
        {visibleHabits.length === 0 ? (
          <EmptyState
            message={
              filter === "archived"
                ? "No archived habits yet. Archiving keeps all past logs intact."
                : "No habits added yet. Start with one small daily or weekday behaviour."
            }
            action={
              filter === "active" ? (
                <Button
                  variant="secondary"
                  onClick={() => {
                    setEditingHabit(null);
                    setDialogOpen(true);
                  }}
                >
                  Add habit
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className="flex flex-col">
            {visibleHabits.map((habit, idx) => {
              const stats = calculateHabitStats(
                habit,
                habit.logs,
                todayIso,
                weekStart,
              );
              const weekEntries = buildHabitWeekEntries(
                habit,
                habit.logs,
                todayIso,
                weekStart,
              );
              const scheduledNow = isHabitScheduledOnDate(habit, todayIso);
              const todayLog = habit.logs.find(
                (l) => l.log_date === todayIso,
              );

              return (
                <div
                  key={habit.id}
                  className={cn(
                    "flex flex-col gap-3 py-3 min-[860px]:flex-row min-[860px]:items-center min-[860px]:justify-between",
                    idx > 0 && "border-t border-border",
                  )}
                >
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[14px] font-semibold text-foreground">
                        {habit.name}
                      </span>
                      <Tag>{habit.category}</Tag>
                      {!scheduledNow && !habit.is_archived && (
                        <Tag>Not today</Tag>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] text-muted-foreground tabular-nums">
                      <span>{formatHabitFrequencyLabel(habit)}</span>
                      <span>
                        Streak: {stats.currentStreak} (best {stats.bestStreak})
                      </span>
                      <span>
                        Week:{" "}
                        {stats.weeklyConsistencyPercent === null
                          ? "—"
                          : `${stats.weeklyConsistencyPercent}%`}
                      </span>
                      <span>
                        Month:{" "}
                        {stats.monthlyConsistencyPercent === null
                          ? "—"
                          : `${stats.monthlyConsistencyPercent}%`}
                      </span>
                      <span>{stats.completedCount} done</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <HabitWeek days={weekEntries} />

                    {!habit.is_archived && scheduledNow && (
                      <div className="flex items-center gap-1.5">
                        <Button
                          variant={
                            todayLog?.status === "completed"
                              ? "primary"
                              : "secondary"
                          }
                          size="sm"
                          disabled={isPending}
                          aria-pressed={todayLog?.status === "completed"}
                          onClick={() => handleSetLog(habit, "completed")}
                        >
                          <Check className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
                          <span>
                            {todayLog?.status === "completed" ? "Done" : "Complete"}
                          </span>
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          disabled={isPending}
                          aria-pressed={todayLog?.status === "skipped"}
                          onClick={() => handleSetLog(habit, "skipped")}
                          className={cn(
                            todayLog?.status === "skipped" &&
                              "border-2 border-success text-success",
                          )}
                        >
                          <SkipForward className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
                          <span>
                            {todayLog?.status === "skipped" ? "Skipped" : "Skip"}
                          </span>
                        </Button>
                      </div>
                    )}

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        aria-label={`Edit "${habit.name}"`}
                        onClick={() => {
                          setEditingHabit(habit);
                          setDialogOpen(true);
                        }}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-[8px] text-muted-foreground hover:bg-background hover:text-foreground cursor-pointer"
                      >
                        <Pencil className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        aria-label={
                          habit.is_archived
                            ? `Restore "${habit.name}"`
                            : `Archive "${habit.name}"`
                        }
                        onClick={() => {
                          startTransition(async () => {
                            const res = await setHabitArchivedAction(
                              habit.id,
                              !habit.is_archived,
                            );
                            if (!res.ok) toast.error(res.message);
                            else toast.success(res.message);
                          });
                        }}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-[8px] text-muted-foreground hover:bg-background hover:text-foreground cursor-pointer"
                      >
                        {habit.is_archived ? (
                          <ArchiveRestore className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
                        ) : (
                          <Archive className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
                        )}
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete "${habit.name}"`}
                        onClick={() => setDeleteTarget(habit)}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-[8px] text-muted-foreground hover:bg-background hover:text-destructive cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Panel>

      <HabitFormDialog
        open={dialogOpen}
        mode={editingHabit ? "edit" : "create"}
        todayIso={todayIso}
        initialHabit={editingHabit}
        onClose={() => setDialogOpen(false)}
        onSubmit={async (payload) => {
          const res = editingHabit
            ? await updateHabitAction(editingHabit.id, payload)
            : await createHabitAction(payload);
          if (res.ok) toast.success(res.message);
          return { ok: res.ok, message: res.message };
        }}
      />

      <ConfirmDeleteDialog
        open={Boolean(deleteTarget)}
        title="Delete this habit?"
        description={
          deleteTarget
            ? `"${deleteTarget.name}" and all of its historical logs will be permanently deleted. Consider archiving instead to preserve history.`
            : ""
        }
        confirmLabel="Delete habit"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return;
          const target = deleteTarget;
          startTransition(async () => {
            const res = await deleteHabitAction(target.id);
            if (!res.ok) toast.error(res.message);
            else toast.success(res.message);
          });
        }}
      />
    </>
  );
}

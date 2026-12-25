"use client";

import { useMemo, useState, useTransition } from "react";
import {
  Check,
  ChevronDown,
  ChevronRight,
  Pencil,
  Plus,
  Repeat,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import {
  Button,
  EmptyState,
  Input,
  PageHeader,
  Panel,
  Tag,
} from "@/components/daymark";
import { HeaderUtilities } from "@/components/shell/header-utilities";
import {
  createSubtaskAction,
  createTaskAction,
  deleteSubtaskAction,
  deleteTaskAction,
  setTaskStatusAction,
  toggleSubtaskAction,
  updateTaskAction,
  upsertTaskOccurrenceAction,
} from "@/lib/actions/tasks";
import {
  expandRecurrenceDates,
  formatShortIsoDate,
  formatShortTime,
  getDaysOverdue,
  isMultiDayTask,
  isTaskOverdue,
  taskOverlapsDate,
} from "@/lib/planning/rules";
import type {
  TaskPriority,
  TaskStatus,
  TaskWithRelations,
} from "@/lib/supabase/database.types";
import { cn } from "@/lib/utils";
import { ConfirmDeleteDialog } from "./confirm-delete-dialog";
import { TaskFormDialog, type TaskDraftPayload } from "./task-form-dialog";

type FilterKey = "active" | "today" | "overdue" | "upcoming" | "completed";

const PRIORITY_LABELS: Record<TaskPriority, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
  urgent: "Urgent",
};

const STATUS_LABELS: Record<TaskStatus, string> = {
  not_started: "Not started",
  in_progress: "In progress",
  completed: "Completed",
  cancelled: "Cancelled",
};

export function TasksWorkspace({
  initialTasks,
  todayIso,
  loadError,
}: {
  initialTasks: TaskWithRelations[];
  todayIso: string;
  loadError: string | null;
}) {
  const [filter, setFilter] = useState<FilterKey>("active");
  const [expandedTaskId, setExpandedTaskId] = useState<string | null>(null);
  const [subtaskDrafts, setSubtaskDrafts] = useState<Record<string, string>>({});
  const [formOpen, setFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskWithRelations | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TaskWithRelations | null>(
    null,
  );
  const [isPending, startTransition] = useTransition();

  const counts = useMemo(() => {
    let active = 0;
    let today = 0;
    let overdue = 0;
    let upcoming = 0;
    let completed = 0;

    for (const task of initialTasks) {
      const isDone = task.status === "completed" || task.status === "cancelled";
      if (isDone) {
        completed += 1;
        continue;
      }
      active += 1;
      const hasRecToday =
        task.recurrence &&
        expandRecurrenceDates(task.recurrence, todayIso, todayIso).length > 0;
      if (
        taskOverlapsDate(task.start_date, task.due_date, todayIso) ||
        hasRecToday
      ) {
        today += 1;
      }
      if (isTaskOverdue(task.due_date, task.status, todayIso)) {
        overdue += 1;
      }
      if (task.due_date && task.due_date > todayIso) {
        upcoming += 1;
      }
    }

    return { active, today, overdue, upcoming, completed };
  }, [initialTasks, todayIso]);

  const filteredTasks = useMemo(() => {
    return initialTasks.filter((task) => {
      const isDone = task.status === "completed" || task.status === "cancelled";
      switch (filter) {
        case "active":
          return !isDone;
        case "today": {
          if (isDone) return false;
          const hasRecToday =
            task.recurrence &&
            expandRecurrenceDates(task.recurrence, todayIso, todayIso).length >
              0;
          return (
            taskOverlapsDate(task.start_date, task.due_date, todayIso) ||
            Boolean(hasRecToday)
          );
        }
        case "overdue":
          return isTaskOverdue(task.due_date, task.status, todayIso);
        case "upcoming":
          return !isDone && Boolean(task.due_date && task.due_date > todayIso);
        case "completed":
          return isDone;
      }
    });
  }, [initialTasks, filter, todayIso]);

  async function handleFormSubmit(payload: TaskDraftPayload) {
    const result = editingTask
      ? await updateTaskAction(editingTask.id, payload)
      : await createTaskAction(payload);

    if (result.ok) {
      toast.success(result.message);
    }
    return { ok: result.ok, message: result.message };
  }

  function handleToggleComplete(task: TaskWithRelations) {
    const previousStatus = task.status;
    const nextStatus: TaskStatus =
      previousStatus === "completed" ? "not_started" : "completed";

    startTransition(async () => {
      const result = await setTaskStatusAction(task.id, nextStatus);
      if (!result.ok) {
        toast.error(result.message);
        return;
      }
      toast.success(result.message, {
        action: {
          label: "Undo",
          onClick: () => {
            startTransition(async () => {
              await setTaskStatusAction(task.id, previousStatus);
            });
          },
        },
      });
    });
  }

  function handleToggleOccurrenceToday(task: TaskWithRelations) {
    const existing = task.occurrences.find(
      (o) => o.occurrence_date === todayIso,
    );
    const prevStatus: TaskStatus = existing?.status ?? "not_started";
    const nextStatus: TaskStatus =
      prevStatus === "completed" ? "not_started" : "completed";

    startTransition(async () => {
      const result = await upsertTaskOccurrenceAction({
        task_id: task.id,
        occurrence_date: todayIso,
        status: nextStatus,
      });
      if (!result.ok) {
        toast.error(result.message);
        return;
      }
      toast.success(
        nextStatus === "completed"
          ? "Today’s occurrence completed"
          : "Occurrence reopened",
        {
          action: {
            label: "Undo",
            onClick: () => {
              startTransition(async () => {
                await upsertTaskOccurrenceAction({
                  task_id: task.id,
                  occurrence_date: todayIso,
                  status: prevStatus,
                });
              });
            },
          },
        },
      );
    });
  }

  function handleAddSubtask(task: TaskWithRelations) {
    const title = (subtaskDrafts[task.id] ?? "").trim();
    if (!title) return;

    startTransition(async () => {
      const result = await createSubtaskAction(
        task.id,
        title,
        task.subtasks.length,
      );
      if (!result.ok) {
        toast.error(result.message);
        return;
      }
      setSubtaskDrafts((prev) => ({ ...prev, [task.id]: "" }));
      toast.success(result.message);
    });
  }

  function handleConfirmDelete() {
    if (!deleteTarget) return;
    const target = deleteTarget;
    startTransition(async () => {
      const result = await deleteTaskAction(target.id);
      if (!result.ok) {
        toast.error(result.message);
        return;
      }
      toast.success(result.message);
    });
  }

  const filterTabs: Array<{ key: FilterKey; label: string; count: number }> = [
    { key: "active", label: "Active", count: counts.active },
    { key: "today", label: "Today", count: counts.today },
    { key: "overdue", label: "Overdue", count: counts.overdue },
    { key: "upcoming", label: "Upcoming", count: counts.upcoming },
    { key: "completed", label: "Completed", count: counts.completed },
  ];

  return (
    <>
      <PageHeader
        compact
        title="Tasks"
        subtitle={`${counts.active} active · ${counts.overdue} overdue · ${counts.completed} completed`}
        utilities={<HeaderUtilities showQuickAdd={false} />}
        actions={
          <Button
            variant="primary-hero"
            onClick={() => {
              setEditingTask(null);
              setFormOpen(true);
            }}
          >
            <Plus className="h-[18px] w-[18px]" strokeWidth={2} aria-hidden="true" />
            <span>Add task</span>
          </Button>
        }
      />

      {loadError && (
        <div
          role="alert"
          className="rounded-[16px] border border-destructive bg-card px-[22px] py-3.5 text-[13.5px] leading-[1.45] text-destructive"
        >
          {loadError}
        </div>
      )}

      {/* Filter bar */}
      <div
        role="tablist"
        aria-label="Filter tasks"
        className="flex flex-wrap gap-2"
      >
        {filterTabs.map((tab) => {
          const active = filter === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setFilter(tab.key)}
              className={cn(
                "inline-flex h-10 items-center gap-2 rounded-[12px] px-3.5 text-[13.5px] font-semibold transition-colors cursor-pointer",
                active
                  ? "bg-primary text-primary-foreground"
                  : "border border-input bg-card text-foreground hover:bg-background",
              )}
            >
              <span>{tab.label}</span>
              <span
                className={cn(
                  "text-[12px] tabular-nums",
                  active ? "opacity-90" : "text-muted-foreground",
                )}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Single sheet of task rows per design.md List template */}
      <Panel
        title={filterTabs.find((t) => t.key === filter)?.label ?? "Tasks"}
        meta={`${filteredTasks.length} ${filteredTasks.length === 1 ? "task" : "tasks"}`}
      >
        {filteredTasks.length === 0 ? (
          <EmptyState
            message={
              filter === "overdue"
                ? "No overdue tasks right now."
                : filter === "completed"
                  ? "No completed tasks yet."
                  : "No tasks in this view yet. Add a task only when you need to track one."
            }
            action={
              filter !== "completed" && filter !== "overdue" ? (
                <Button
                  variant="secondary"
                  onClick={() => {
                    setEditingTask(null);
                    setFormOpen(true);
                  }}
                >
                  Add task
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className="flex flex-col">
            {filteredTasks.map((task, idx) => {
              const isCompleted = task.status === "completed";
              const isCancelled = task.status === "cancelled";
              const overdueDays = getDaysOverdue(
                task.due_date,
                task.status,
                todayIso,
              );
              const multiDay = isMultiDayTask(task.start_date, task.due_date);
              const isExpanded = expandedTaskId === task.id;
              const completedSubtasks = task.subtasks.filter(
                (s) => s.is_completed,
              ).length;
              const todayOccurrence = task.recurrence
                ? task.occurrences.find((o) => o.occurrence_date === todayIso)
                : null;
              const occursToday = Boolean(
                task.recurrence &&
                  expandRecurrenceDates(task.recurrence, todayIso, todayIso)
                    .length > 0,
              );

              return (
                <div
                  key={task.id}
                  className={cn(
                    "py-2.5",
                    idx > 0 && "border-t border-border",
                  )}
                >
                  <div className="flex flex-col gap-2 min-[720px]:flex-row min-[720px]:items-center min-[720px]:justify-between">
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={isCompleted}
                        aria-label={`Mark "${task.title}" ${
                          isCompleted ? "incomplete" : "complete"
                        }`}
                        disabled={isPending}
                        onClick={() => handleToggleComplete(task)}
                        className={cn(
                          "mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-[6px] border transition-colors cursor-pointer",
                          isCompleted
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-input bg-card hover:bg-background",
                        )}
                      >
                        {isCompleted && (
                          <Check className="h-3.5 w-3.5" strokeWidth={2.5} aria-hidden="true" />
                        )}
                      </button>

                      <div className="min-w-0 flex-1">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedTaskId(isExpanded ? null : task.id)
                          }
                          aria-expanded={isExpanded}
                          className="flex w-full items-center gap-1.5 text-left cursor-pointer"
                        >
                          <span
                            className={cn(
                              "text-[14px] leading-[1.45] font-medium",
                              isCompleted || isCancelled
                                ? "text-muted-foreground line-through"
                                : "text-foreground",
                            )}
                          >
                            {task.title}
                          </span>
                          {isExpanded ? (
                            <ChevronDown
                              className="h-4 w-4 shrink-0 text-muted-foreground"
                              strokeWidth={1.8}
                              aria-hidden="true"
                            />
                          ) : (
                            <ChevronRight
                              className="h-4 w-4 shrink-0 text-muted-foreground"
                              strokeWidth={1.8}
                              aria-hidden="true"
                            />
                          )}
                        </button>

                        <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12.5px] text-muted-foreground">
                          <span>{task.category}</span>
                          {task.due_date && (
                            <span className="tabular-nums">
                              {multiDay && task.start_date
                                ? `${formatShortIsoDate(
                                    task.start_date,
                                  )} – ${formatShortIsoDate(task.due_date)}`
                                : formatShortIsoDate(task.due_date)}
                            </span>
                          )}
                          {task.start_time && task.end_time && (
                            <span className="tabular-nums">
                              {formatShortTime(task.start_time)}–
                              {formatShortTime(task.end_time)}
                            </span>
                          )}
                          {task.subtasks.length > 0 && (
                            <span className="tabular-nums">
                              {completedSubtasks}/{task.subtasks.length} subtasks
                            </span>
                          )}
                          {task.recurrence && (
                            <span className="inline-flex items-center gap-1">
                              <Repeat className="h-3 w-3" strokeWidth={2} aria-hidden="true" />
                              Repeats {task.recurrence.frequency}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-end gap-2 pl-8 min-[720px]:pl-0">
                      {overdueDays > 0 && (
                        <Tag variant="overdue">
                          {overdueDays === 1
                            ? "1 day late"
                            : `${overdueDays} days late`}
                        </Tag>
                      )}
                      {isCancelled && <Tag>{STATUS_LABELS[task.status]}</Tag>}
                      {task.priority !== "medium" && (
                        <Tag>{PRIORITY_LABELS[task.priority]}</Tag>
                      )}
                      {occursToday && (
                        <Button
                          variant="secondary"
                          size="sm"
                          disabled={isPending}
                          onClick={() => handleToggleOccurrenceToday(task)}
                        >
                          {todayOccurrence?.status === "completed"
                            ? "Done today"
                            : "Complete today"}
                        </Button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setEditingTask(task);
                          setFormOpen(true);
                        }}
                        aria-label={`Edit "${task.title}"`}
                        className="inline-flex h-10 w-10 items-center justify-center rounded-[10px] text-muted-foreground hover:bg-background hover:text-foreground cursor-pointer"
                      >
                        <Pencil className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(task)}
                        aria-label={`Delete "${task.title}"`}
                        className="inline-flex h-10 w-10 items-center justify-center rounded-[10px] text-muted-foreground hover:bg-background hover:text-destructive cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {/* Expanded notes & subtasks panel */}
                  {isExpanded && (
                    <div className="mt-3 ml-8 flex flex-col gap-3 rounded-[14px] bg-background p-3.5">
                      {task.description && (
                        <p className="max-w-[68ch] text-[13.5px] leading-[1.45] text-foreground">
                          {task.description}
                        </p>
                      )}

                      <div className="flex flex-col gap-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[12.5px] font-semibold text-foreground">
                            Subtasks
                          </span>
                          <span className="text-[12px] text-muted-foreground">
                            Checking subtasks does not auto-complete the parent task.
                          </span>
                        </div>

                        {task.subtasks.map((sub) => (
                          <div
                            key={sub.id}
                            className="flex min-h-[38px] items-center justify-between gap-2 rounded-[10px] bg-card px-3 py-1.5"
                          >
                            <label className="flex min-w-0 flex-1 items-center gap-2.5 text-[13.5px] cursor-pointer">
                              <input
                                type="checkbox"
                                checked={sub.is_completed}
                                disabled={isPending}
                                onChange={(event) => {
                                  const checked = event.target.checked;
                                  startTransition(async () => {
                                    const res = await toggleSubtaskAction(
                                      sub.id,
                                      checked,
                                    );
                                    if (!res.ok) toast.error(res.message);
                                  });
                                }}
                                className="h-4 w-4 rounded-[4px]"
                              />
                              <span
                                className={cn(
                                  "truncate",
                                  sub.is_completed
                                    ? "text-muted-foreground line-through"
                                    : "text-foreground",
                                )}
                              >
                                {sub.title}
                              </span>
                            </label>
                            <button
                              type="button"
                              aria-label={`Remove subtask "${sub.title}"`}
                              onClick={() => {
                                startTransition(async () => {
                                  const res = await deleteSubtaskAction(sub.id);
                                  if (!res.ok) toast.error(res.message);
                                });
                              }}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-muted-foreground hover:text-destructive cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden="true" />
                            </button>
                          </div>
                        ))}

                        <div className="flex gap-2">
                          <Input
                            type="text"
                            placeholder="Add a subtask..."
                            aria-label={`Add subtask for ${task.title}`}
                            value={subtaskDrafts[task.id] ?? ""}
                            onChange={(event) =>
                              setSubtaskDrafts((prev) => ({
                                ...prev,
                                [task.id]: event.target.value,
                              }))
                            }
                            onKeyDown={(event) => {
                              if (event.key === "Enter") {
                                event.preventDefault();
                                handleAddSubtask(task);
                              }
                            }}
                            className="h-10"
                          />
                          <Button
                            variant="secondary"
                            size="sm"
                            disabled={isPending}
                            onClick={() => handleAddSubtask(task)}
                          >
                            Add
                          </Button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </Panel>

      <TaskFormDialog
        open={formOpen}
        mode={editingTask ? "edit" : "create"}
        todayIso={todayIso}
        initialTask={editingTask}
        onClose={() => setFormOpen(false)}
        onSubmit={handleFormSubmit}
      />

      <ConfirmDeleteDialog
        open={Boolean(deleteTarget)}
        title="Delete this task?"
        description={
          deleteTarget
            ? `"${deleteTarget.title}" and its subtasks and recurrence rules will be permanently removed.`
            : ""
        }
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </>
  );
}

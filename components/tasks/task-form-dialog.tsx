"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { ChevronDown, ChevronUp, X } from "lucide-react";
import { Button, FormField, Input, Select } from "@/components/daymark";
import type {
  RecurrenceFrequency,
  TaskPriority,
  TaskStatus,
  TaskWithRelations,
} from "@/lib/supabase/database.types";
import { TASK_CATEGORIES } from "@/lib/validation/planning";

const WEEKDAY_OPTIONS = [
  { value: 1, label: "Mon" },
  { value: 2, label: "Tue" },
  { value: 3, label: "Wed" },
  { value: 4, label: "Thu" },
  { value: 5, label: "Fri" },
  { value: 6, label: "Sat" },
  { value: 7, label: "Sun" },
];

export interface TaskDraftPayload {
  title: string;
  description: string;
  category: string;
  priority: TaskPriority;
  status: TaskStatus;
  start_date: string;
  due_date: string;
  start_time: string;
  end_time: string;
  recurrence: {
    frequency: RecurrenceFrequency;
    interval_count: number;
    weekdays: number[] | null;
    start_date: string;
    end_date: string;
  } | null;
}

function TaskFormBody({
  mode,
  todayIso,
  initialTask,
  onCancel,
  onSubmit,
}: {
  mode: "create" | "edit";
  todayIso: string;
  initialTask: TaskWithRelations | null;
  onCancel: () => void;
  onSubmit: (
    payload: TaskDraftPayload,
  ) => Promise<{ ok: boolean; message: string }>;
}) {
  const initialRec = mode === "edit" ? initialTask?.recurrence ?? null : null;

  const [title, setTitle] = useState(
    mode === "edit" ? initialTask?.title ?? "" : "",
  );
  const [description, setDescription] = useState(
    mode === "edit" ? initialTask?.description ?? "" : "",
  );
  const [category, setCategory] = useState<string>(
    mode === "edit" ? initialTask?.category ?? "Personal" : "Personal",
  );
  const [priority, setPriority] = useState<TaskPriority>(
    mode === "edit" ? initialTask?.priority ?? "medium" : "medium",
  );
  const [status, setStatus] = useState<TaskStatus>(
    mode === "edit" ? initialTask?.status ?? "not_started" : "not_started",
  );
  const [startDate, setStartDate] = useState(
    mode === "edit" ? initialTask?.start_date ?? "" : "",
  );
  const [dueDate, setDueDate] = useState(
    mode === "edit" ? initialTask?.due_date ?? "" : "",
  );
  const [startTime, setStartTime] = useState(
    mode === "edit" ? initialTask?.start_time?.slice(0, 5) ?? "" : "",
  );
  const [endTime, setEndTime] = useState(
    mode === "edit" ? initialTask?.end_time?.slice(0, 5) ?? "" : "",
  );
  const [showMore, setShowMore] = useState(
    mode === "edit" &&
      Boolean(
        initialTask?.description ||
          initialTask?.start_date ||
          initialTask?.start_time ||
          initialRec,
      ),
  );

  const [repeatEnabled, setRepeatEnabled] = useState(Boolean(initialRec));
  const [frequency, setFrequency] = useState<RecurrenceFrequency>(
    initialRec?.frequency ?? "weekly",
  );
  const [intervalCount, setIntervalCount] = useState(
    initialRec?.interval_count ?? 1,
  );
  const [weekdays, setWeekdays] = useState<number[]>(
    initialRec?.weekdays ?? [],
  );
  const [repeatStartDate, setRepeatStartDate] = useState(
    initialRec?.start_date ?? todayIso,
  );
  const [repeatEndDate, setRepeatEndDate] = useState(
    initialRec?.end_date ?? "",
  );

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function toggleWeekday(day: number) {
    setWeekdays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day].sort(),
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!title.trim()) {
      setError("Enter a task title.");
      return;
    }

    setSubmitting(true);
    try {
      const result = await onSubmit({
        title: title.trim(),
        description,
        category,
        priority,
        status,
        start_date: startDate,
        due_date: dueDate,
        start_time: startTime,
        end_time: endTime,
        recurrence: repeatEnabled
          ? {
              frequency,
              interval_count: Number(intervalCount) || 1,
              weekdays:
                frequency === "weekly" && weekdays.length > 0
                  ? weekdays
                  : null,
              start_date: repeatStartDate || startDate || dueDate || todayIso,
              end_date: repeatEndDate,
            }
          : null,
      });

      if (!result.ok) {
        setError(result.message);
        return;
      }

      onCancel();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
      {error && (
        <div
          role="alert"
          className="rounded-[12px] border border-destructive bg-card px-3.5 py-2.5 text-[13px] text-destructive"
        >
          {error}
        </div>
      )}

      <FormField id="task-title" label="Title">
        <Input
          id="task-title"
          name="title"
          type="text"
          autoFocus
          required
          placeholder="Prepare for Python interview"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
        />
      </FormField>

      <div className="grid grid-cols-1 gap-3 min-[520px]:grid-cols-2">
        <FormField id="task-due-date" label="Due date" help="Optional">
          <Input
            id="task-due-date"
            name="due_date"
            type="date"
            value={dueDate}
            onChange={(event) => setDueDate(event.target.value)}
          />
        </FormField>

        <FormField id="task-priority" label="Priority">
          <Select
            id="task-priority"
            value={priority}
            onChange={(event) =>
              setPriority(event.target.value as TaskPriority)
            }
          >
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="urgent">Urgent</option>
          </Select>
        </FormField>
      </div>

      <button
        type="button"
        onClick={() => setShowMore((prev) => !prev)}
        aria-expanded={showMore}
        className="inline-flex h-10 w-fit items-center gap-1.5 rounded-[10px] px-2 text-[13.5px] font-semibold text-primary hover:bg-background cursor-pointer"
      >
        {showMore ? (
          <ChevronUp className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
        ) : (
          <ChevronDown className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
        )}
        <span>{showMore ? "Fewer details" : "More details"}</span>
      </button>

      {showMore && (
        <div className="flex flex-col gap-4 border-t border-border pt-4">
          <div className="grid grid-cols-1 gap-3 min-[520px]:grid-cols-2">
            <FormField id="task-category" label="Category">
              <Select
                id="task-category"
                value={category}
                onChange={(event) => setCategory(event.target.value)}
              >
                {TASK_CATEGORIES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </Select>
            </FormField>

            <FormField id="task-status" label="Status">
              <Select
                id="task-status"
                value={status}
                onChange={(event) => setStatus(event.target.value as TaskStatus)}
              >
                <option value="not_started">Not started</option>
                <option value="in_progress">In progress</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </Select>
            </FormField>
          </div>

          <FormField
            id="task-start-date"
            label="Start date"
            help="Set an earlier start date for multi-day tasks."
          >
            <Input
              id="task-start-date"
              type="date"
              value={startDate}
              onChange={(event) => setStartDate(event.target.value)}
            />
          </FormField>

          <div className="grid grid-cols-2 gap-3">
            <FormField id="task-start-time" label="Start time">
              <Input
                id="task-start-time"
                type="time"
                value={startTime}
                onChange={(event) => setStartTime(event.target.value)}
              />
            </FormField>
            <FormField id="task-end-time" label="End time">
              <Input
                id="task-end-time"
                type="time"
                value={endTime}
                onChange={(event) => setEndTime(event.target.value)}
              />
            </FormField>
          </div>

          <FormField id="task-description" label="Notes">
            <textarea
              id="task-description"
              rows={3}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Context, links, or checklist notes"
              className="w-full rounded-[12px] border border-input bg-card px-3.5 py-2.5 text-[14px] text-foreground placeholder:text-muted-foreground"
            />
          </FormField>

          <div className="flex flex-col gap-3 rounded-[14px] bg-background p-3.5">
            <label className="flex min-h-[32px] items-center gap-2.5 text-[13.5px] font-semibold text-foreground cursor-pointer">
              <input
                type="checkbox"
                checked={repeatEnabled}
                onChange={(event) => setRepeatEnabled(event.target.checked)}
                className="h-5 w-5 rounded-[4px]"
              />
              <span>Repeat this task</span>
            </label>

            {repeatEnabled && (
              <div className="flex flex-col gap-3 pt-1">
                <p className="text-[12.5px] text-muted-foreground">
                  For repeatable actions like bills or monthly reviews. Personal behaviours belong in Habits.
                </p>

                <div className="grid grid-cols-2 gap-3">
                  <FormField id="rec-frequency" label="Frequency">
                    <Select
                      id="rec-frequency"
                      value={frequency}
                      onChange={(event) =>
                        setFrequency(event.target.value as RecurrenceFrequency)
                      }
                    >
                      <option value="daily">Daily</option>
                      <option value="weekly">Weekly</option>
                      <option value="monthly">Monthly</option>
                    </Select>
                  </FormField>

                  <FormField id="rec-interval" label="Every">
                    <Input
                      id="rec-interval"
                      type="number"
                      min={1}
                      max={365}
                      value={intervalCount}
                      onChange={(event) =>
                        setIntervalCount(Number(event.target.value))
                      }
                    />
                  </FormField>
                </div>

                {frequency === "weekly" && (
                  <div className="flex flex-col gap-1.5">
                    <span className="text-[13px] font-medium text-foreground">
                      On days (optional)
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {WEEKDAY_OPTIONS.map((day) => {
                        const selected = weekdays.includes(day.value);
                        return (
                          <button
                            key={day.value}
                            type="button"
                            aria-pressed={selected}
                            onClick={() => toggleWeekday(day.value)}
                            className={`h-9 rounded-[8px] px-2.5 text-[12.5px] font-semibold cursor-pointer ${
                              selected
                                ? "bg-primary text-primary-foreground"
                                : "border border-input bg-card text-foreground"
                            }`}
                          >
                            {day.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 gap-3 min-[520px]:grid-cols-2">
                  <FormField id="rec-start" label="Starts">
                    <Input
                      id="rec-start"
                      type="date"
                      value={repeatStartDate}
                      onChange={(event) =>
                        setRepeatStartDate(event.target.value)
                      }
                    />
                  </FormField>
                  <FormField id="rec-end" label="Ends (optional)">
                    <Input
                      id="rec-end"
                      type="date"
                      value={repeatEndDate}
                      onChange={(event) => setRepeatEndDate(event.target.value)}
                    />
                  </FormField>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="mt-1 flex items-center justify-end gap-2">
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={submitting}>
          {submitting
            ? "Saving..."
            : mode === "edit"
              ? "Save changes"
              : "Add task"}
        </Button>
      </div>
    </form>
  );
}

export function TaskFormDialog({
  open,
  mode,
  todayIso,
  initialTask,
  onClose,
  onSubmit,
}: {
  open: boolean;
  mode: "create" | "edit";
  todayIso: string;
  initialTask: TaskWithRelations | null;
  onClose: () => void;
  onSubmit: (
    payload: TaskDraftPayload,
  ) => Promise<{ ok: boolean; message: string }>;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const formKey = `${open ? "open" : "closed"}-${mode}-${initialTask?.id ?? "new"}-${initialTask?.updated_at ?? ""}`;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="task-form-title"
      onClose={() => {
        if (dialogRef.current) dialogRef.current.returnValue = "";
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
        if (outside) dialog.close();
      }}
      className="m-0 mt-auto max-h-[90dvh] w-full max-w-full overflow-y-auto rounded-t-[20px] bg-card p-[22px] text-foreground shadow-[var(--floating-shadow)] min-[900px]:m-auto min-[900px]:max-w-[540px] min-[900px]:rounded-[20px]"
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <h1
          id="task-form-title"
          className="font-display text-[18px] font-bold tracking-[-0.01em]"
        >
          {mode === "edit" ? "Edit task" : "Add task"}
        </h1>
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          aria-label="Close task form"
          className="inline-flex h-11 w-11 items-center justify-center rounded-[12px] text-muted-foreground hover:bg-background hover:text-foreground cursor-pointer"
        >
          <X className="h-[18px] w-[18px]" strokeWidth={1.8} aria-hidden="true" />
        </button>
      </div>

      <TaskFormBody
        key={formKey}
        mode={mode}
        todayIso={todayIso}
        initialTask={initialTask}
        onCancel={() => dialogRef.current?.close()}
        onSubmit={onSubmit}
      />
    </dialog>
  );
}

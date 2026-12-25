"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { X } from "lucide-react";
import { Button, FormField, Input, Select } from "@/components/daymark";
import type {
  HabitFrequency,
  HabitWithLogs,
} from "@/lib/supabase/database.types";
import { HABIT_CATEGORIES, type HabitFormInput } from "@/lib/validation/habits";

const WEEKDAY_OPTIONS = [
  { value: 1, label: "Mon" },
  { value: 2, label: "Tue" },
  { value: 3, label: "Wed" },
  { value: 4, label: "Thu" },
  { value: 5, label: "Fri" },
  { value: 6, label: "Sat" },
  { value: 7, label: "Sun" },
];

function HabitFormBody({
  mode,
  todayIso,
  initialHabit,
  onCancel,
  onSubmit,
}: {
  mode: "create" | "edit";
  todayIso: string;
  initialHabit: HabitWithLogs | null;
  onCancel: () => void;
  onSubmit: (
    payload: HabitFormInput,
  ) => Promise<{ ok: boolean; message: string }>;
}) {
  const [name, setName] = useState(
    mode === "edit" ? initialHabit?.name ?? "" : "",
  );
  const [description, setDescription] = useState(
    mode === "edit" ? initialHabit?.description ?? "" : "",
  );
  const [category, setCategory] = useState(
    mode === "edit" ? initialHabit?.category ?? "Health" : "Health",
  );
  const [frequency, setFrequency] = useState<HabitFrequency>(
    mode === "edit" ? initialHabit?.frequency ?? "daily" : "daily",
  );
  const [weekdays, setWeekdays] = useState<number[]>(
    mode === "edit" ? initialHabit?.weekdays ?? [1, 3, 5] : [1, 2, 3, 4, 5],
  );
  const [startDate, setStartDate] = useState(
    mode === "edit" ? initialHabit?.start_date ?? todayIso : todayIso,
  );
  const [endDate, setEndDate] = useState(
    mode === "edit" ? initialHabit?.end_date ?? "" : "",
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
    if (!name.trim()) {
      setError("Enter a habit name.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await onSubmit({
        name: name.trim(),
        description,
        category,
        frequency,
        weekdays: frequency === "weekdays" ? weekdays : null,
        start_date: startDate,
        end_date: endDate,
      });
      if (!res.ok) {
        setError(res.message);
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

      <FormField id="habit-name" label="Name">
        <Input
          id="habit-name"
          autoFocus
          required
          placeholder="Wake up on time"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </FormField>

      <div className="grid grid-cols-1 gap-3 min-[520px]:grid-cols-2">
        <FormField id="habit-category" label="Category">
          <Select
            id="habit-category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            {HABIT_CATEGORIES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </Select>
        </FormField>

        <FormField id="habit-frequency" label="Frequency">
          <Select
            id="habit-frequency"
            value={frequency}
            onChange={(e) => setFrequency(e.target.value as HabitFrequency)}
          >
            <option value="daily">Every day</option>
            <option value="weekdays">Selected weekdays</option>
          </Select>
        </FormField>
      </div>

      {frequency === "weekdays" && (
        <div className="flex flex-col gap-1.5">
          <span className="text-[13px] font-medium text-foreground">
            Scheduled days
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
        <FormField id="habit-start" label="Start date">
          <Input
            id="habit-start"
            type="date"
            required
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
        </FormField>

        <FormField id="habit-end" label="End date" help="Optional">
          <Input
            id="habit-end"
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
          />
        </FormField>
      </div>

      <FormField id="habit-desc" label="Notes" help="Optional">
        <textarea
          id="habit-desc"
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="w-full rounded-[12px] border border-input bg-card px-3.5 py-2.5 text-[14px] text-foreground placeholder:text-muted-foreground"
        />
      </FormField>

      <div className="mt-1 flex items-center justify-end gap-2">
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={submitting}>
          {submitting
            ? "Saving..."
            : mode === "edit"
              ? "Save habit"
              : "Add habit"}
        </Button>
      </div>
    </form>
  );
}

export function HabitFormDialog({
  open,
  mode,
  todayIso,
  initialHabit,
  onClose,
  onSubmit,
}: {
  open: boolean;
  mode: "create" | "edit";
  todayIso: string;
  initialHabit: HabitWithLogs | null;
  onClose: () => void;
  onSubmit: (
    payload: HabitFormInput,
  ) => Promise<{ ok: boolean; message: string }>;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open]);

  const formKey = `${open ? "open" : "closed"}-${mode}-${initialHabit?.id ?? "new"}-${initialHabit?.updated_at ?? ""}`;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="habit-form-title"
      onClose={() => {
        if (dialogRef.current) dialogRef.current.returnValue = "";
        onClose();
      }}
      onPointerDown={(event) => {
        const dialog = dialogRef.current;
        if (!dialog) return;
        const rect = dialog.getBoundingClientRect();
        if (
          event.clientX < rect.left ||
          event.clientX > rect.right ||
          event.clientY < rect.top ||
          event.clientY > rect.bottom
        ) {
          dialog.close();
        }
      }}
      className="m-0 mt-auto max-h-[90dvh] w-full max-w-full overflow-y-auto rounded-t-[20px] bg-card p-[22px] text-foreground shadow-[var(--floating-shadow)] min-[900px]:m-auto min-[900px]:max-w-[480px] min-[900px]:rounded-[20px]"
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <h1
          id="habit-form-title"
          className="font-display text-[18px] font-bold tracking-[-0.01em]"
        >
          {mode === "edit" ? "Edit habit" : "Add habit"}
        </h1>
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          aria-label="Close habit form"
          className="inline-flex h-11 w-11 items-center justify-center rounded-[12px] text-muted-foreground hover:bg-background hover:text-foreground cursor-pointer"
        >
          <X className="h-[18px] w-[18px]" strokeWidth={1.8} aria-hidden="true" />
        </button>
      </div>
      <HabitFormBody
        key={formKey}
        mode={mode}
        todayIso={todayIso}
        initialHabit={initialHabit}
        onCancel={() => dialogRef.current?.close()}
        onSubmit={onSubmit}
      />
    </dialog>
  );
}

"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { X } from "lucide-react";
import { Button, FormField, Input, Select } from "@/components/daymark";
import type {
  GoalProgressMode,
  GoalStatus,
  GoalWithRelations,
} from "@/lib/supabase/database.types";
import { GOAL_CATEGORIES, type GoalFormInput } from "@/lib/validation/goals";

function GoalFormBody({
  mode,
  initialGoal,
  onCancel,
  onSubmit,
}: {
  mode: "create" | "edit";
  initialGoal: GoalWithRelations | null;
  onCancel: () => void;
  onSubmit: (
    payload: GoalFormInput,
  ) => Promise<{ ok: boolean; message: string }>;
}) {
  const [title, setTitle] = useState(
    mode === "edit" ? initialGoal?.title ?? "" : "",
  );
  const [description, setDescription] = useState(
    mode === "edit" ? initialGoal?.description ?? "" : "",
  );
  const [category, setCategory] = useState(
    mode === "edit"
      ? initialGoal?.category ?? "Personal development"
      : "Personal development",
  );
  const [status, setStatus] = useState<GoalStatus>(
    mode === "edit" ? initialGoal?.status ?? "in_progress" : "in_progress",
  );
  const [progressMode, setProgressMode] = useState<GoalProgressMode>(
    mode === "edit" ? initialGoal?.progress_mode ?? "milestones" : "milestones",
  );
  const [manualProgress, setManualProgress] = useState(
    mode === "edit" ? initialGoal?.manual_progress ?? 0 : 0,
  );
  const [startDate, setStartDate] = useState(
    mode === "edit" ? initialGoal?.start_date ?? "" : "",
  );
  const [targetDate, setTargetDate] = useState(
    mode === "edit" ? initialGoal?.target_date ?? "" : "",
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (!title.trim()) {
      setError("Enter a goal title.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await onSubmit({
        title: title.trim(),
        description,
        category,
        status,
        progress_mode: progressMode,
        manual_progress: Number(manualProgress) || 0,
        start_date: startDate,
        target_date: targetDate,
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

      <FormField id="goal-title" label="Title">
        <Input
          id="goal-title"
          autoFocus
          required
          placeholder="Transition to a senior backend role"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </FormField>

      <div className="grid grid-cols-1 gap-3 min-[520px]:grid-cols-2">
        <FormField id="goal-category" label="Category">
          <Select
            id="goal-category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            {GOAL_CATEGORIES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </Select>
        </FormField>

        <FormField id="goal-status" label="Status">
          <Select
            id="goal-status"
            value={status}
            onChange={(e) => setStatus(e.target.value as GoalStatus)}
          >
            <option value="not_started">Not started</option>
            <option value="in_progress">In progress</option>
            <option value="completed">Completed</option>
            <option value="paused">Paused</option>
            <option value="abandoned">Abandoned</option>
          </Select>
        </FormField>
      </div>

      <div className="grid grid-cols-1 gap-3 min-[520px]:grid-cols-2">
        <FormField id="goal-mode" label="Progress tracking">
          <Select
            id="goal-mode"
            value={progressMode}
            onChange={(e) =>
              setProgressMode(e.target.value as GoalProgressMode)
            }
          >
            <option value="milestones">From milestones</option>
            <option value="manual">Manual percentage</option>
          </Select>
        </FormField>

        <FormField
          id="goal-manual"
          label={
            progressMode === "manual"
              ? "Progress (%)"
              : "Fallback progress (%)"
          }
          help={
            progressMode === "milestones"
              ? "Used only before milestones are added."
              : "0 to 100."
          }
        >
          <Input
            id="goal-manual"
            type="number"
            min={0}
            max={100}
            value={manualProgress}
            onChange={(e) => setManualProgress(Number(e.target.value))}
          />
        </FormField>
      </div>

      <div className="grid grid-cols-1 gap-3 min-[520px]:grid-cols-2">
        <FormField id="goal-start" label="Start date" help="Optional">
          <Input
            id="goal-start"
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
        </FormField>

        <FormField id="goal-target" label="Target date" help="Optional">
          <Input
            id="goal-target"
            type="date"
            value={targetDate}
            onChange={(e) => setTargetDate(e.target.value)}
          />
        </FormField>
      </div>

      <FormField id="goal-desc" label="Notes" help="Optional">
        <textarea
          id="goal-desc"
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
              ? "Save goal"
              : "Add goal"}
        </Button>
      </div>
    </form>
  );
}

export function GoalFormDialog({
  open,
  mode,
  initialGoal,
  onClose,
  onSubmit,
}: {
  open: boolean;
  mode: "create" | "edit";
  initialGoal: GoalWithRelations | null;
  onClose: () => void;
  onSubmit: (
    payload: GoalFormInput,
  ) => Promise<{ ok: boolean; message: string }>;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open]);

  const formKey = `${open ? "open" : "closed"}-${mode}-${initialGoal?.id ?? "new"}-${initialGoal?.updated_at ?? ""}`;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="goal-form-title"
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
      className="m-0 mt-auto max-h-[90dvh] w-full max-w-full overflow-y-auto rounded-t-[20px] bg-card p-[22px] text-foreground shadow-[var(--floating-shadow)] min-[900px]:m-auto min-[900px]:max-w-[520px] min-[900px]:rounded-[20px]"
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <h1
          id="goal-form-title"
          className="font-display text-[18px] font-bold tracking-[-0.01em]"
        >
          {mode === "edit" ? "Edit goal" : "Add goal"}
        </h1>
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          aria-label="Close goal form"
          className="inline-flex h-11 w-11 items-center justify-center rounded-[12px] text-muted-foreground hover:bg-background hover:text-foreground cursor-pointer"
        >
          <X className="h-[18px] w-[18px]" strokeWidth={1.8} aria-hidden="true" />
        </button>
      </div>
      <GoalFormBody
        key={formKey}
        mode={mode}
        initialGoal={initialGoal}
        onCancel={() => dialogRef.current?.close()}
        onSubmit={onSubmit}
      />
    </dialog>
  );
}

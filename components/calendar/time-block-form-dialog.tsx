"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { X } from "lucide-react";
import { Button, FormField, Input, Select } from "@/components/daymark";
import type {
  TaskWithRelations,
  TimeBlockRow,
} from "@/lib/supabase/database.types";
import type { TimeBlockInput } from "@/lib/validation/calendar";

function TimeBlockFormBody({
  mode,
  defaultDate,
  initialBlock,
  tasks,
  onCancel,
  onSubmit,
}: {
  mode: "create" | "edit";
  defaultDate: string;
  initialBlock: TimeBlockRow | null;
  tasks: TaskWithRelations[];
  onCancel: () => void;
  onSubmit: (
    payload: TimeBlockInput,
  ) => Promise<{ ok: boolean; message: string }>;
}) {
  const [title, setTitle] = useState(
    mode === "edit" ? initialBlock?.title ?? "" : "",
  );
  const [blockDate, setBlockDate] = useState(
    mode === "edit" ? initialBlock?.block_date ?? defaultDate : defaultDate,
  );
  const [startTime, setStartTime] = useState(
    mode === "edit" ? initialBlock?.start_time?.slice(0, 5) ?? "09:00" : "09:00",
  );
  const [endTime, setEndTime] = useState(
    mode === "edit" ? initialBlock?.end_time?.slice(0, 5) ?? "10:30" : "10:30",
  );
  const [taskId, setTaskId] = useState(
    mode === "edit" ? initialBlock?.task_id ?? "" : "",
  );
  const [notes, setNotes] = useState(
    mode === "edit" ? initialBlock?.notes ?? "" : "",
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const openTasks = tasks.filter(
    (t) => t.status !== "cancelled" || t.id === taskId,
  );

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (!title.trim()) {
      setError("Enter a time block title.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await onSubmit({
        title: title.trim(),
        block_date: blockDate,
        start_time: startTime,
        end_time: endTime,
        task_id: taskId,
        notes,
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

      <FormField id="block-title" label="Title">
        <Input
          id="block-title"
          autoFocus
          required
          placeholder="Deep work: system design"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </FormField>

      <FormField id="block-date" label="Date">
        <Input
          id="block-date"
          type="date"
          required
          value={blockDate}
          onChange={(e) => setBlockDate(e.target.value)}
        />
      </FormField>

      <div className="grid grid-cols-2 gap-3">
        <FormField id="block-start-time" label="Start time">
          <Input
            id="block-start-time"
            type="time"
            required
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
          />
        </FormField>
        <FormField id="block-end-time" label="End time">
          <Input
            id="block-end-time"
            type="time"
            required
            value={endTime}
            onChange={(e) => setEndTime(e.target.value)}
          />
        </FormField>
      </div>

      <FormField id="block-task" label="Link task" help="Optional">
        <Select
          id="block-task"
          value={taskId}
          onChange={(e) => setTaskId(e.target.value)}
        >
          <option value="">No linked task</option>
          {openTasks.map((task) => (
            <option key={task.id} value={task.id}>
              {task.title}
            </option>
          ))}
        </Select>
      </FormField>

      <FormField id="block-notes" label="Notes" help="Optional">
        <textarea
          id="block-notes"
          rows={2}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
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
              ? "Save block"
              : "Add block"}
        </Button>
      </div>
    </form>
  );
}

export function TimeBlockFormDialog({
  open,
  mode,
  defaultDate,
  initialBlock,
  tasks,
  onClose,
  onSubmit,
}: {
  open: boolean;
  mode: "create" | "edit";
  defaultDate: string;
  initialBlock: TimeBlockRow | null;
  tasks: TaskWithRelations[];
  onClose: () => void;
  onSubmit: (
    payload: TimeBlockInput,
  ) => Promise<{ ok: boolean; message: string }>;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open]);

  const formKey = `${open ? "open" : "closed"}-${mode}-${initialBlock?.id ?? "new"}-${defaultDate}-${initialBlock?.updated_at ?? ""}`;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="block-form-title"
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
          id="block-form-title"
          className="font-display text-[18px] font-bold tracking-[-0.01em]"
        >
          {mode === "edit" ? "Edit time block" : "Add time block"}
        </h1>
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          aria-label="Close time block form"
          className="inline-flex h-11 w-11 items-center justify-center rounded-[12px] text-muted-foreground hover:bg-background hover:text-foreground cursor-pointer"
        >
          <X className="h-[18px] w-[18px]" strokeWidth={1.8} aria-hidden="true" />
        </button>
      </div>
      <TimeBlockFormBody
        key={formKey}
        mode={mode}
        defaultDate={defaultDate}
        initialBlock={initialBlock}
        tasks={tasks}
        onCancel={() => dialogRef.current?.close()}
        onSubmit={onSubmit}
      />
    </dialog>
  );
}

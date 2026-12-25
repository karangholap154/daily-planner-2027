"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { X } from "lucide-react";
import { Button, FormField, Input } from "@/components/daymark";
import type { CalendarEventRow } from "@/lib/supabase/database.types";
import type { CalendarEventInput } from "@/lib/validation/calendar";

function EventFormBody({
  mode,
  defaultDate,
  initialEvent,
  onCancel,
  onSubmit,
}: {
  mode: "create" | "edit";
  defaultDate: string;
  initialEvent: CalendarEventRow | null;
  onCancel: () => void;
  onSubmit: (
    payload: CalendarEventInput,
  ) => Promise<{ ok: boolean; message: string }>;
}) {
  const [title, setTitle] = useState(
    mode === "edit" ? initialEvent?.title ?? "" : "",
  );
  const [description, setDescription] = useState(
    mode === "edit" ? initialEvent?.description ?? "" : "",
  );
  const [startDate, setStartDate] = useState(
    mode === "edit" ? initialEvent?.start_date ?? defaultDate : defaultDate,
  );
  const [endDate, setEndDate] = useState(
    mode === "edit" ? initialEvent?.end_date ?? defaultDate : defaultDate,
  );
  const [isAllDay, setIsAllDay] = useState(
    mode === "edit" ? initialEvent?.is_all_day ?? false : false,
  );
  const [startTime, setStartTime] = useState(
    mode === "edit" ? initialEvent?.start_time?.slice(0, 5) ?? "09:00" : "09:00",
  );
  const [endTime, setEndTime] = useState(
    mode === "edit" ? initialEvent?.end_time?.slice(0, 5) ?? "10:00" : "10:00",
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (!title.trim()) {
      setError("Enter an event title.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await onSubmit({
        title: title.trim(),
        description,
        start_date: startDate,
        end_date: endDate < startDate ? startDate : endDate,
        is_all_day: isAllDay,
        start_time: isAllDay ? "" : startTime,
        end_time: isAllDay ? "" : endTime,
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

      <FormField id="event-title" label="Title">
        <Input
          id="event-title"
          autoFocus
          required
          placeholder="Dentist appointment"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </FormField>

      <label className="flex min-h-[32px] items-center gap-2.5 text-[13.5px] font-medium text-foreground cursor-pointer">
        <input
          type="checkbox"
          checked={isAllDay}
          onChange={(e) => setIsAllDay(e.target.checked)}
          className="h-5 w-5 rounded-[4px]"
        />
        <span>All-day event</span>
      </label>

      <div className="grid grid-cols-1 gap-3 min-[520px]:grid-cols-2">
        <FormField id="event-start-date" label="Start date">
          <Input
            id="event-start-date"
            type="date"
            required
            value={startDate}
            onChange={(e) => {
              const next = e.target.value;
              setStartDate(next);
              if (endDate < next) setEndDate(next);
            }}
          />
        </FormField>
        <FormField id="event-end-date" label="End date">
          <Input
            id="event-end-date"
            type="date"
            required
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
          />
        </FormField>
      </div>

      {!isAllDay && (
        <div className="grid grid-cols-2 gap-3">
          <FormField id="event-start-time" label="Start time">
            <Input
              id="event-start-time"
              type="time"
              required
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
            />
          </FormField>
          <FormField id="event-end-time" label="End time">
            <Input
              id="event-end-time"
              type="time"
              required
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
            />
          </FormField>
        </div>
      )}

      <FormField id="event-notes" label="Notes" help="Optional">
        <textarea
          id="event-notes"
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
              ? "Save event"
              : "Add event"}
        </Button>
      </div>
    </form>
  );
}

export function EventFormDialog({
  open,
  mode,
  defaultDate,
  initialEvent,
  onClose,
  onSubmit,
}: {
  open: boolean;
  mode: "create" | "edit";
  defaultDate: string;
  initialEvent: CalendarEventRow | null;
  onClose: () => void;
  onSubmit: (
    payload: CalendarEventInput,
  ) => Promise<{ ok: boolean; message: string }>;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open]);

  const formKey = `${open ? "open" : "closed"}-${mode}-${initialEvent?.id ?? "new"}-${defaultDate}-${initialEvent?.updated_at ?? ""}`;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="event-form-title"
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
          id="event-form-title"
          className="font-display text-[18px] font-bold tracking-[-0.01em]"
        >
          {mode === "edit" ? "Edit event" : "Add event"}
        </h1>
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          aria-label="Close event form"
          className="inline-flex h-11 w-11 items-center justify-center rounded-[12px] text-muted-foreground hover:bg-background hover:text-foreground cursor-pointer"
        >
          <X className="h-[18px] w-[18px]" strokeWidth={1.8} aria-hidden="true" />
        </button>
      </div>
      <EventFormBody
        key={formKey}
        mode={mode}
        defaultDate={defaultDate}
        initialEvent={initialEvent}
        onCancel={() => dialogRef.current?.close()}
        onSubmit={onSubmit}
      />
    </dialog>
  );
}

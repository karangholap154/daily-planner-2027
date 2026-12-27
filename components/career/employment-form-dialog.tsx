"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { X } from "lucide-react";
import { Button, FormField, Input, Select } from "@/components/daymark";
import type { EmploymentRow } from "@/lib/supabase/database.types";
import {
  EMPLOYMENT_TYPES,
  type EmploymentFormInput,
} from "@/lib/validation/career";

function EmploymentFormBody({
  mode,
  todayIso,
  initialRecord,
  onCancel,
  onSubmit,
}: {
  mode: "create" | "edit";
  todayIso: string;
  initialRecord: EmploymentRow | null;
  onCancel: () => void;
  onSubmit: (
    payload: EmploymentFormInput,
  ) => Promise<{ ok: boolean; message: string }>;
}) {
  const [company, setCompany] = useState(
    mode === "edit" ? initialRecord?.company ?? "" : "",
  );
  const [jobTitle, setJobTitle] = useState(
    mode === "edit" ? initialRecord?.job_title ?? "" : "",
  );
  const [employmentType, setEmploymentType] = useState(
    mode === "edit" ? initialRecord?.employment_type ?? "Full-time" : "Full-time",
  );
  const [startDate, setStartDate] = useState(
    mode === "edit" ? initialRecord?.start_date ?? todayIso : todayIso,
  );
  const [endDate, setEndDate] = useState(
    mode === "edit" ? initialRecord?.end_date ?? "" : "",
  );
  const [isCurrent, setIsCurrent] = useState(
    mode === "edit" ? initialRecord?.is_current ?? false : true,
  );
  const [locationMode, setLocationMode] = useState(
    mode === "edit" ? initialRecord?.location_mode ?? "" : "",
  );
  const [notes, setNotes] = useState(
    mode === "edit" ? initialRecord?.notes ?? "" : "",
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (!company.trim() || !jobTitle.trim()) {
      setError("Enter both company name and job title.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await onSubmit({
        company: company.trim(),
        job_title: jobTitle.trim(),
        employment_type: employmentType,
        start_date: startDate,
        end_date: isCurrent ? "" : endDate,
        is_current: isCurrent,
        location_mode: locationMode,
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

      <div className="grid grid-cols-1 gap-3 min-[520px]:grid-cols-2">
        <FormField id="emp-company" label="Company">
          <Input
            id="emp-company"
            autoFocus
            required
            placeholder="Acme Corp"
            value={company}
            onChange={(e) => setCompany(e.target.value)}
          />
        </FormField>
        <FormField id="emp-title" label="Job title">
          <Input
            id="emp-title"
            required
            placeholder="Software Engineer"
            value={jobTitle}
            onChange={(e) => setJobTitle(e.target.value)}
          />
        </FormField>
      </div>

      <div className="grid grid-cols-1 gap-3 min-[520px]:grid-cols-2">
        <FormField id="emp-type" label="Employment type">
          <Select
            id="emp-type"
            value={employmentType}
            onChange={(e) => setEmploymentType(e.target.value)}
          >
            {EMPLOYMENT_TYPES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </Select>
        </FormField>
        <FormField id="emp-location" label="Location / mode" help="Optional">
          <Input
            id="emp-location"
            placeholder="Bengaluru · Hybrid"
            value={locationMode}
            onChange={(e) => setLocationMode(e.target.value)}
          />
        </FormField>
      </div>

      <label className="flex min-h-[32px] items-center gap-2.5 text-[13.5px] font-medium text-foreground cursor-pointer">
        <input
          type="checkbox"
          checked={isCurrent}
          onChange={(e) => setIsCurrent(e.target.checked)}
          className="h-5 w-5 rounded-[4px]"
        />
        <span>Current employment (unmarks any previous current role)</span>
      </label>

      <div className="grid grid-cols-1 gap-3 min-[520px]:grid-cols-2">
        <FormField id="emp-start" label="Start date">
          <Input
            id="emp-start"
            type="date"
            required
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
        </FormField>
        {!isCurrent && (
          <FormField id="emp-end" label="End date">
            <Input
              id="emp-end"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </FormField>
        )}
      </div>

      <FormField id="emp-notes" label="Notes" help="Optional">
        <textarea
          id="emp-notes"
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
              ? "Save role"
              : "Add role"}
        </Button>
      </div>
    </form>
  );
}

export function EmploymentFormDialog({
  open,
  mode,
  todayIso,
  initialRecord,
  onClose,
  onSubmit,
}: {
  open: boolean;
  mode: "create" | "edit";
  todayIso: string;
  initialRecord: EmploymentRow | null;
  onClose: () => void;
  onSubmit: (
    payload: EmploymentFormInput,
  ) => Promise<{ ok: boolean; message: string }>;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open]);

  const formKey = `${open ? "open" : "closed"}-${mode}-${initialRecord?.id ?? "new"}-${initialRecord?.updated_at ?? ""}`;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="employment-form-title"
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
          id="employment-form-title"
          className="font-display text-[18px] font-bold tracking-[-0.01em]"
        >
          {mode === "edit" ? "Edit employment" : "Add employment"}
        </h1>
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          aria-label="Close employment form"
          className="inline-flex h-11 w-11 items-center justify-center rounded-[12px] text-muted-foreground hover:bg-background hover:text-foreground cursor-pointer"
        >
          <X className="h-[18px] w-[18px]" strokeWidth={1.8} aria-hidden="true" />
        </button>
      </div>
      <EmploymentFormBody
        key={formKey}
        mode={mode}
        todayIso={todayIso}
        initialRecord={initialRecord}
        onCancel={() => dialogRef.current?.close()}
        onSubmit={onSubmit}
      />
    </dialog>
  );
}

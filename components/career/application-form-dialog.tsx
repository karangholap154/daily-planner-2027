"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { X } from "lucide-react";
import { Button, FormField, Input, Select } from "@/components/daymark";
import type {
  JobApplicationRow,
  JobApplicationStatus,
} from "@/lib/supabase/database.types";
import {
  JOB_STATUS_OPTIONS,
  type JobApplicationInput,
} from "@/lib/validation/career-jobs";

function ApplicationFormBody({
  mode,
  todayIso,
  currency,
  initialRecord,
  onCancel,
  onSubmit,
}: {
  mode: "create" | "edit";
  todayIso: string;
  currency: string;
  initialRecord: JobApplicationRow | null;
  onCancel: () => void;
  onSubmit: (
    payload: JobApplicationInput,
  ) => Promise<{ ok: boolean; message: string }>;
}) {
  const [company, setCompany] = useState(
    mode === "edit" ? initialRecord?.company ?? "" : "",
  );
  const [roleTitle, setRoleTitle] = useState(
    mode === "edit" ? initialRecord?.role_title ?? "" : "",
  );
  const [status, setStatus] = useState<JobApplicationStatus>(
    mode === "edit" ? initialRecord?.status ?? "applied" : "interested",
  );
  const [jobUrl, setJobUrl] = useState(
    mode === "edit" ? initialRecord?.job_url ?? "" : "",
  );
  const [dateApplied, setDateApplied] = useState(
    mode === "edit" ? initialRecord?.date_applied ?? "" : todayIso,
  );
  const [expectedComp, setExpectedComp] = useState(
    mode === "edit" && initialRecord?.expected_compensation !== null
      ? String(initialRecord?.expected_compensation ?? "")
      : "",
  );
  const [locationMode, setLocationMode] = useState(
    mode === "edit" ? initialRecord?.location_mode ?? "" : "",
  );
  const [nextFollowUp, setNextFollowUp] = useState(
    mode === "edit" ? initialRecord?.next_follow_up_date ?? "" : "",
  );
  const [notes, setNotes] = useState(
    mode === "edit" ? initialRecord?.notes ?? "" : "",
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (!company.trim() || !roleTitle.trim()) {
      setError("Enter both company and role title.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await onSubmit({
        company: company.trim(),
        role_title: roleTitle.trim(),
        status,
        job_url: jobUrl,
        date_applied: dateApplied,
        expected_compensation: expectedComp,
        location_mode: locationMode,
        next_follow_up_date: nextFollowUp,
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
        <FormField id="app-company" label="Company">
          <Input
            id="app-company"
            autoFocus
            required
            placeholder="Company name"
            value={company}
            onChange={(e) => setCompany(e.target.value)}
          />
        </FormField>
        <FormField id="app-role" label="Role">
          <Input
            id="app-role"
            required
            placeholder="Senior Backend Engineer"
            value={roleTitle}
            onChange={(e) => setRoleTitle(e.target.value)}
          />
        </FormField>
      </div>

      <div className="grid grid-cols-1 gap-3 min-[520px]:grid-cols-2">
        <FormField id="app-status" label="Status">
          <Select
            id="app-status"
            value={status}
            onChange={(e) => setStatus(e.target.value as JobApplicationStatus)}
          >
            {JOB_STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </Select>
        </FormField>
        <FormField id="app-date-applied" label="Date applied" help="Optional">
          <Input
            id="app-date-applied"
            type="date"
            value={dateApplied}
            onChange={(e) => setDateApplied(e.target.value)}
          />
        </FormField>
      </div>

      <FormField id="app-url" label="Job URL" help="Optional">
        <Input
          id="app-url"
          type="url"
          placeholder="https://..."
          value={jobUrl}
          onChange={(e) => setJobUrl(e.target.value)}
        />
      </FormField>

      <div className="grid grid-cols-1 gap-3 min-[520px]:grid-cols-2">
        <FormField
          id="app-comp"
          label={`Expected compensation (${currency})`}
          help="Optional"
        >
          <Input
            id="app-comp"
            type="number"
            min="0"
            value={expectedComp}
            onChange={(e) => setExpectedComp(e.target.value)}
          />
        </FormField>
        <FormField id="app-followup" label="Next follow-up" help="Optional">
          <Input
            id="app-followup"
            type="date"
            value={nextFollowUp}
            onChange={(e) => setNextFollowUp(e.target.value)}
          />
        </FormField>
      </div>

      <FormField id="app-location" label="Location / mode" help="Optional">
        <Input
          id="app-location"
          placeholder="Remote / Bengaluru"
          value={locationMode}
          onChange={(e) => setLocationMode(e.target.value)}
        />
      </FormField>

      <FormField id="app-notes" label="Notes" help="Optional">
        <textarea
          id="app-notes"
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
              ? "Save application"
              : "Add application"}
        </Button>
      </div>
    </form>
  );
}

export function ApplicationFormDialog({
  open,
  mode,
  todayIso,
  currency,
  initialRecord,
  onClose,
  onSubmit,
}: {
  open: boolean;
  mode: "create" | "edit";
  todayIso: string;
  currency: string;
  initialRecord: JobApplicationRow | null;
  onClose: () => void;
  onSubmit: (
    payload: JobApplicationInput,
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
      aria-labelledby="application-form-title"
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
      className="m-0 mt-auto max-h-[90dvh] w-full max-w-full overflow-y-auto rounded-t-[20px] bg-card p-[22px] text-foreground shadow-[var(--floating-shadow)] min-[900px]:m-auto min-[900px]:max-w-[540px] min-[900px]:rounded-[20px]"
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <h1
          id="application-form-title"
          className="font-display text-[18px] font-bold tracking-[-0.01em]"
        >
          {mode === "edit" ? "Edit application" : "Add application"}
        </h1>
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          aria-label="Close application form"
          className="inline-flex h-11 w-11 items-center justify-center rounded-[12px] text-muted-foreground hover:bg-background hover:text-foreground cursor-pointer"
        >
          <X className="h-[18px] w-[18px]" strokeWidth={1.8} aria-hidden="true" />
        </button>
      </div>
      <ApplicationFormBody
        key={formKey}
        mode={mode}
        todayIso={todayIso}
        currency={currency}
        initialRecord={initialRecord}
        onCancel={() => dialogRef.current?.close()}
        onSubmit={onSubmit}
      />
    </dialog>
  );
}

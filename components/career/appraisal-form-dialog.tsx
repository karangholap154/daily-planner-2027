"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { X } from "lucide-react";
import { Button, FormField, Input, Select } from "@/components/daymark";
import type { EmploymentRow } from "@/lib/supabase/database.types";
import type { AppraisalFormInput } from "@/lib/validation/career";

function AppraisalFormBody({
  employments,
  todayIso,
  currency,
  onCancel,
  onSubmit,
}: {
  employments: EmploymentRow[];
  todayIso: string;
  currency: string;
  onCancel: () => void;
  onSubmit: (
    payload: AppraisalFormInput,
  ) => Promise<{ ok: boolean; message: string }>;
}) {
  const defaultEmp =
    employments.find((e) => e.is_current)?.id ?? employments[0]?.id ?? "";

  const [employmentId, setEmploymentId] = useState(defaultEmp);
  const [effectiveDate, setEffectiveDate] = useState(todayIso);
  const [previousComp, setPreviousComp] = useState("");
  const [newComp, setNewComp] = useState("");
  const [takeHome, setTakeHome] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (!employmentId) {
      setError("Add an employment record first.");
      return;
    }
    if (!newComp) {
      setError("Enter the new annual compensation.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await onSubmit({
        employment_id: employmentId,
        effective_date: effectiveDate,
        previous_compensation: previousComp,
        new_compensation: Number(newComp),
        monthly_take_home: takeHome,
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

      <p className="text-[12.5px] leading-[1.45] text-muted-foreground">
        Appraisals are stored as historical records. Past salary entries are never overwritten.
      </p>

      <FormField id="app-emp" label="Employment record">
        <Select
          id="app-emp"
          value={employmentId}
          onChange={(e) => setEmploymentId(e.target.value)}
        >
          {employments.length === 0 ? (
            <option value="">No employment records yet</option>
          ) : (
            employments.map((emp) => (
              <option key={emp.id} value={emp.id}>
                {emp.company} · {emp.job_title}
              </option>
            ))
          )}
        </Select>
      </FormField>

      <FormField id="app-date" label="Effective date">
        <Input
          id="app-date"
          type="date"
          required
          value={effectiveDate}
          onChange={(e) => setEffectiveDate(e.target.value)}
        />
      </FormField>

      <div className="grid grid-cols-1 gap-3 min-[520px]:grid-cols-2">
        <FormField
          id="app-prev"
          label={`Previous (${currency})`}
          help="Optional"
        >
          <Input
            id="app-prev"
            type="number"
            min="0"
            step="1"
            value={previousComp}
            onChange={(e) => setPreviousComp(e.target.value)}
          />
        </FormField>
        <FormField id="app-new" label={`New compensation (${currency})`}>
          <Input
            id="app-new"
            type="number"
            min="0"
            step="1"
            required
            value={newComp}
            onChange={(e) => setNewComp(e.target.value)}
          />
        </FormField>
      </div>

      <FormField
        id="app-takehome"
        label={`Monthly take-home (${currency})`}
        help="Optional"
      >
        <Input
          id="app-takehome"
          type="number"
          min="0"
          step="1"
          value={takeHome}
          onChange={(e) => setTakeHome(e.target.value)}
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
        <Button type="submit" disabled={submitting || !employmentId}>
          {submitting ? "Saving..." : "Add appraisal"}
        </Button>
      </div>
    </form>
  );
}

export function AppraisalFormDialog({
  open,
  employments,
  todayIso,
  currency,
  onClose,
  onSubmit,
}: {
  open: boolean;
  employments: EmploymentRow[];
  todayIso: string;
  currency: string;
  onClose: () => void;
  onSubmit: (
    payload: AppraisalFormInput,
  ) => Promise<{ ok: boolean; message: string }>;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="appraisal-form-title"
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
      className="m-0 mt-auto max-h-[90dvh] w-full max-w-full overflow-y-auto rounded-t-[20px] bg-card p-[22px] text-foreground shadow-[var(--floating-shadow)] min-[900px]:m-auto min-[900px]:max-w-[500px] min-[900px]:rounded-[20px]"
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <h1
          id="appraisal-form-title"
          className="font-display text-[18px] font-bold tracking-[-0.01em]"
        >
          Add appraisal
        </h1>
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          aria-label="Close appraisal form"
          className="inline-flex h-11 w-11 items-center justify-center rounded-[12px] text-muted-foreground hover:bg-background hover:text-foreground cursor-pointer"
        >
          <X className="h-[18px] w-[18px]" strokeWidth={1.8} aria-hidden="true" />
        </button>
      </div>
      <AppraisalFormBody
        key={open ? "open" : "closed"}
        employments={employments}
        todayIso={todayIso}
        currency={currency}
        onCancel={() => dialogRef.current?.close()}
        onSubmit={onSubmit}
      />
    </dialog>
  );
}

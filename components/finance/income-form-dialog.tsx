"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { X } from "lucide-react";
import { Button, FormField, Input } from "@/components/daymark";
import type { IncomeRow } from "@/lib/supabase/database.types";
import type { IncomeFormInput } from "@/lib/validation/finance";

function IncomeFormBody({
  mode,
  defaultDate,
  currency,
  initialRecord,
  onCancel,
  onSubmit,
}: {
  mode: "create" | "edit";
  defaultDate: string;
  currency: string;
  initialRecord: IncomeRow | null;
  onCancel: () => void;
  onSubmit: (
    payload: IncomeFormInput,
  ) => Promise<{ ok: boolean; message: string }>;
}) {
  const [source, setSource] = useState(
    mode === "edit" ? initialRecord?.source ?? "" : "",
  );
  const [amount, setAmount] = useState(
    mode === "edit" ? String(initialRecord?.amount ?? "") : "",
  );
  const [receivedDate, setReceivedDate] = useState(
    mode === "edit" ? initialRecord?.received_date ?? defaultDate : defaultDate,
  );
  const [isRecurring, setIsRecurring] = useState(
    mode === "edit" ? initialRecord?.is_recurring ?? false : false,
  );
  const [notes, setNotes] = useState(
    mode === "edit" ? initialRecord?.notes ?? "" : "",
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!source.trim()) {
      setError("Enter an income source.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await onSubmit({
        source: source.trim(),
        amount: Number(amount),
        received_date: receivedDate,
        is_recurring: isRecurring,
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

      <FormField id="income-source" label="Source">
        <Input
          id="income-source"
          autoFocus
          required
          placeholder="Salary, freelance, dividend"
          value={source}
          onChange={(e) => setSource(e.target.value)}
        />
      </FormField>

      <div className="grid grid-cols-1 gap-3 min-[520px]:grid-cols-2">
        <FormField id="income-amount" label={`Amount (${currency})`}>
          <Input
            id="income-amount"
            type="number"
            inputMode="decimal"
            min="0.01"
            step="0.01"
            required
            placeholder="0"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </FormField>

        <FormField id="income-date" label="Date received">
          <Input
            id="income-date"
            type="date"
            required
            value={receivedDate}
            onChange={(e) => setReceivedDate(e.target.value)}
          />
        </FormField>
      </div>

      <label className="flex min-h-[32px] items-center gap-2.5 text-[13.5px] font-medium text-foreground cursor-pointer">
        <input
          type="checkbox"
          checked={isRecurring}
          onChange={(e) => setIsRecurring(e.target.checked)}
          className="h-5 w-5 rounded-[4px]"
        />
        <span>Recurring monthly income</span>
      </label>

      <FormField id="income-notes" label="Notes" help="Optional">
        <textarea
          id="income-notes"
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
              ? "Save income"
              : "Add income"}
        </Button>
      </div>
    </form>
  );
}

export function IncomeFormDialog({
  open,
  mode,
  defaultDate,
  currency,
  initialRecord,
  onClose,
  onSubmit,
}: {
  open: boolean;
  mode: "create" | "edit";
  defaultDate: string;
  currency: string;
  initialRecord: IncomeRow | null;
  onClose: () => void;
  onSubmit: (
    payload: IncomeFormInput,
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
      aria-labelledby="income-form-title"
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
          id="income-form-title"
          className="font-display text-[18px] font-bold tracking-[-0.01em]"
        >
          {mode === "edit" ? "Edit income" : "Add income"}
        </h1>
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          aria-label="Close income form"
          className="inline-flex h-11 w-11 items-center justify-center rounded-[12px] text-muted-foreground hover:bg-background hover:text-foreground cursor-pointer"
        >
          <X className="h-[18px] w-[18px]" strokeWidth={1.8} aria-hidden="true" />
        </button>
      </div>
      <IncomeFormBody
        key={formKey}
        mode={mode}
        defaultDate={defaultDate}
        currency={currency}
        initialRecord={initialRecord}
        onCancel={() => dialogRef.current?.close()}
        onSubmit={onSubmit}
      />
    </dialog>
  );
}

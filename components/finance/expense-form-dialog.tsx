"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { X } from "lucide-react";
import { Button, FormField, Input, Select } from "@/components/daymark";
import type {
  ExpenseCategoryRow,
  ExpenseRow,
} from "@/lib/supabase/database.types";
import type { ExpenseFormInput } from "@/lib/validation/finance";

function ExpenseFormBody({
  mode,
  defaultDate,
  currency,
  categories,
  initialRecord,
  onCancel,
  onSubmit,
}: {
  mode: "create" | "edit";
  defaultDate: string;
  currency: string;
  categories: ExpenseCategoryRow[];
  initialRecord: ExpenseRow | null;
  onCancel: () => void;
  onSubmit: (
    payload: ExpenseFormInput,
  ) => Promise<{ ok: boolean; message: string }>;
}) {
  const selectableCategories = categories.filter(
    (c) => !c.is_archived || c.id === initialRecord?.category_id,
  );

  const [description, setDescription] = useState(
    mode === "edit" ? initialRecord?.description ?? "" : "",
  );
  const [amount, setAmount] = useState(
    mode === "edit" ? String(initialRecord?.amount ?? "") : "",
  );
  const [expenseDate, setExpenseDate] = useState(
    mode === "edit" ? initialRecord?.expense_date ?? defaultDate : defaultDate,
  );
  const [categoryId, setCategoryId] = useState(
    mode === "edit"
      ? initialRecord?.category_id ?? selectableCategories[0]?.id ?? ""
      : selectableCategories[0]?.id ?? "",
  );
  const [notes, setNotes] = useState(
    mode === "edit" ? initialRecord?.notes ?? "" : "",
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!description.trim()) {
      setError("Enter a description.");
      return;
    }
    if (!categoryId) {
      setError("Add an expense category first.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await onSubmit({
        description: description.trim(),
        amount: Number(amount),
        expense_date: expenseDate,
        category_id: categoryId,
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

      <FormField id="expense-desc" label="Description">
        <Input
          id="expense-desc"
          autoFocus
          required
          placeholder="Groceries, metro pass, electricity bill"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </FormField>

      <div className="grid grid-cols-1 gap-3 min-[520px]:grid-cols-2">
        <FormField id="expense-amount" label={`Amount (${currency})`}>
          <Input
            id="expense-amount"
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

        <FormField id="expense-date" label="Date">
          <Input
            id="expense-date"
            type="date"
            required
            value={expenseDate}
            onChange={(e) => setExpenseDate(e.target.value)}
          />
        </FormField>
      </div>

      <FormField id="expense-category" label="Category">
        <Select
          id="expense-category"
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
        >
          {selectableCategories.length === 0 ? (
            <option value="">No categories yet</option>
          ) : (
            selectableCategories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))
          )}
        </Select>
      </FormField>

      <FormField id="expense-notes" label="Notes" help="Optional">
        <textarea
          id="expense-notes"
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
        <Button type="submit" disabled={submitting || !categoryId}>
          {submitting
            ? "Saving..."
            : mode === "edit"
              ? "Save expense"
              : "Add expense"}
        </Button>
      </div>
    </form>
  );
}

export function ExpenseFormDialog({
  open,
  mode,
  defaultDate,
  currency,
  categories,
  initialRecord,
  onClose,
  onSubmit,
}: {
  open: boolean;
  mode: "create" | "edit";
  defaultDate: string;
  currency: string;
  categories: ExpenseCategoryRow[];
  initialRecord: ExpenseRow | null;
  onClose: () => void;
  onSubmit: (
    payload: ExpenseFormInput,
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
      aria-labelledby="expense-form-title"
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
          id="expense-form-title"
          className="font-display text-[18px] font-bold tracking-[-0.01em]"
        >
          {mode === "edit" ? "Edit expense" : "Add expense"}
        </h1>
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          aria-label="Close expense form"
          className="inline-flex h-11 w-11 items-center justify-center rounded-[12px] text-muted-foreground hover:bg-background hover:text-foreground cursor-pointer"
        >
          <X className="h-[18px] w-[18px]" strokeWidth={1.8} aria-hidden="true" />
        </button>
      </div>
      <ExpenseFormBody
        key={formKey}
        mode={mode}
        defaultDate={defaultDate}
        currency={currency}
        categories={categories}
        initialRecord={initialRecord}
        onCancel={() => dialogRef.current?.close()}
        onSubmit={onSubmit}
      />
    </dialog>
  );
}

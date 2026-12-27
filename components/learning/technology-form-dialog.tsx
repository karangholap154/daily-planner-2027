"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { X } from "lucide-react";
import { Button, FormField, Input, Select } from "@/components/daymark";
import type {
  TechProficiency,
  TechStatus,
  TechnologyWithTopics,
} from "@/lib/supabase/database.types";
import {
  PROFICIENCY_OPTIONS,
  TECH_CATEGORIES,
  type TechnologyFormInput,
} from "@/lib/validation/learning";

function TechFormBody({
  mode,
  initialRecord,
  onCancel,
  onSubmit,
}: {
  mode: "create" | "edit";
  initialRecord: TechnologyWithTopics | null;
  onCancel: () => void;
  onSubmit: (
    payload: TechnologyFormInput,
  ) => Promise<{ ok: boolean; message: string }>;
}) {
  const [name, setName] = useState(
    mode === "edit" ? initialRecord?.name ?? "" : "",
  );
  const [category, setCategory] = useState(
    mode === "edit" ? initialRecord?.category ?? "Programming" : "Programming",
  );
  const [proficiency, setProficiency] = useState<TechProficiency>(
    mode === "edit" ? initialRecord?.proficiency ?? "beginner" : "beginner",
  );
  const [status, setStatus] = useState<TechStatus>(
    mode === "edit" ? initialRecord?.status ?? "active" : "active",
  );
  const [notes, setNotes] = useState(
    mode === "edit" ? initialRecord?.notes ?? "" : "",
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (!name.trim()) {
      setError("Enter a technology or skill name.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await onSubmit({
        name: name.trim(),
        category,
        proficiency,
        status,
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

      <FormField id="tech-name" label="Technology or skill">
        <Input
          id="tech-name"
          autoFocus
          required
          placeholder="PostgreSQL, Python, System Design"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </FormField>

      <div className="grid grid-cols-1 gap-3 min-[520px]:grid-cols-3">
        <FormField id="tech-category" label="Category">
          <Select
            id="tech-category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            {TECH_CATEGORIES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </Select>
        </FormField>

        <FormField id="tech-prof" label="Proficiency">
          <Select
            id="tech-prof"
            value={proficiency}
            onChange={(e) => setProficiency(e.target.value as TechProficiency)}
          >
            {PROFICIENCY_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </Select>
        </FormField>

        <FormField id="tech-status" label="Status">
          <Select
            id="tech-status"
            value={status}
            onChange={(e) => setStatus(e.target.value as TechStatus)}
          >
            <option value="active">Active</option>
            <option value="paused">Paused</option>
            <option value="completed">Completed</option>
          </Select>
        </FormField>
      </div>

      <FormField id="tech-notes" label="Notes" help="Optional">
        <textarea
          id="tech-notes"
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
              ? "Save technology"
              : "Add technology"}
        </Button>
      </div>
    </form>
  );
}

export function TechnologyFormDialog({
  open,
  mode,
  initialRecord,
  onClose,
  onSubmit,
}: {
  open: boolean;
  mode: "create" | "edit";
  initialRecord: TechnologyWithTopics | null;
  onClose: () => void;
  onSubmit: (
    payload: TechnologyFormInput,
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
      aria-labelledby="tech-form-title"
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
          id="tech-form-title"
          className="font-display text-[18px] font-bold tracking-[-0.01em]"
        >
          {mode === "edit" ? "Edit technology" : "Add technology"}
        </h1>
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          aria-label="Close technology form"
          className="inline-flex h-11 w-11 items-center justify-center rounded-[12px] text-muted-foreground hover:bg-background hover:text-foreground cursor-pointer"
        >
          <X className="h-[18px] w-[18px]" strokeWidth={1.8} aria-hidden="true" />
        </button>
      </div>
      <TechFormBody
        key={formKey}
        mode={mode}
        initialRecord={initialRecord}
        onCancel={() => dialogRef.current?.close()}
        onSubmit={onSubmit}
      />
    </dialog>
  );
}

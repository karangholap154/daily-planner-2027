"use client";

import { useEffect, useRef } from "react";
import { Button } from "@/components/daymark";

export function ConfirmDeleteDialog({
  open,
  title,
  description,
  confirmLabel = "Delete task",
  onCancel,
  onConfirm,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="confirm-delete-title"
      onClose={() => {
        if (dialogRef.current) dialogRef.current.returnValue = "";
        onCancel();
      }}
      className="m-auto w-[calc(100%-28px)] max-w-[420px] rounded-[20px] bg-card p-[22px] text-foreground shadow-[var(--floating-shadow)]"
    >
      <h1
        id="confirm-delete-title"
        className="font-display text-[18px] font-bold tracking-[-0.01em]"
      >
        {title}
      </h1>
      <p className="mt-2 text-[14px] leading-[1.45] text-muted-foreground">
        {description}
      </p>
      <div className="mt-5 flex items-center justify-end gap-2">
        <Button
          variant="secondary"
          autoFocus
          onClick={() => dialogRef.current?.close()}
        >
          Cancel
        </Button>
        <Button
          variant="destructive"
          onClick={() => {
            onConfirm();
            dialogRef.current?.close();
          }}
        >
          {confirmLabel}
        </Button>
      </div>
    </dialog>
  );
}

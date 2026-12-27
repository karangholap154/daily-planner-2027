"use client";

import Link from "next/link";
import { useEffect } from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button, buttonVariants } from "@/components/daymark";
import { cn } from "@/lib/utils";

export default function GlobalSegmentError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const digest =
    error instanceof Error &&
    "digest" in error &&
    typeof error.digest === "string"
      ? error.digest
      : undefined;

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-background px-4 py-12">
      <div className="flex w-full max-w-[460px] flex-col gap-6">
        <Link
          href="/"
          className="flex w-fit items-center gap-2.5 self-center rounded-[12px] px-2.5 py-1.5 text-foreground"
        >
          <span
            className="inline-block h-2.5 w-2.5 rounded-full bg-now"
            aria-hidden="true"
          />
          <span className="font-display text-[20px] font-bold tracking-[-0.02em]">
            Daymark
          </span>
        </Link>

        <section
          role="alert"
          aria-labelledby="error-heading"
          className="flex flex-col gap-5 rounded-[20px] bg-card p-6 min-[900px]:p-7"
        >
          <div className="flex items-start gap-4">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] bg-background text-destructive">
              <AlertTriangle className="h-[18px] w-[18px]" strokeWidth={1.8} />
            </span>
            <div className="min-w-0">
              <h1
                id="error-heading"
                className="font-display text-[24px] leading-[1.15] font-bold tracking-[-0.02em] text-foreground"
              >
                Something went wrong
              </h1>
              <p className="mt-1.5 text-[14px] leading-[1.45] text-muted-foreground">
                This page hit an unexpected problem. Your saved data is safe,
                and trying again usually clears temporary issues.
              </p>
            </div>
          </div>

          {digest && (
            <p className="rounded-[10px] bg-background px-3 py-2 text-[12.5px] text-muted-foreground">
              Reference code:{" "}
              <span className="font-medium text-foreground">{digest}</span>
            </p>
          )}

          <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
            <Button variant="primary" onClick={() => retry()}>
              <RotateCcw className="h-[18px] w-[18px]" strokeWidth={1.8} />
              Try again
            </Button>
            <Link
              href="/dashboard"
              className={cn(buttonVariants({ variant: "secondary" }))}
            >
              Go to dashboard
            </Link>
            <Link
              href="/"
              className={cn(buttonVariants({ variant: "ghost" }))}
            >
              Home
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}

"use client";

import Link from "next/link";
import { useEffect } from "react";
import { AlertCircle, RotateCcw } from "lucide-react";
import {
  Button,
  PageHeader,
  Panel,
  buttonVariants,
} from "@/components/daymark";
import { cn } from "@/lib/utils";

export default function AppSegmentError({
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
    <div className="flex flex-col gap-3 min-[900px]:gap-[18px]">
      <PageHeader
        compact
        title="Couldn’t load this view"
        subtitle="An unexpected error interrupted this screen. Your saved records were not changed."
        actions={
          <>
            <Button variant="primary-hero" onClick={() => retry()}>
              <RotateCcw className="h-[18px] w-[18px]" strokeWidth={1.8} />
              Try again
            </Button>
            <Link
              href="/dashboard"
              className={cn(buttonVariants({ variant: "secondary-hero" }))}
            >
              Dashboard
            </Link>
          </>
        }
      />

      <Panel title="What you can do" meta="Error recovery">
        <div role="alert" className="flex flex-col gap-4">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-background text-destructive">
              <AlertCircle className="h-[18px] w-[18px]" strokeWidth={1.8} />
            </span>
            <p className="max-w-[65ch] text-[14px] leading-[1.45] text-muted-foreground">
              Select <span className="font-medium text-foreground">Try again</span>{" "}
              to reload this route. If the issue keeps happening, switch to
              another section from the navigation menu or refresh the browser.
            </p>
          </div>

          {digest && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-[12.5px] text-muted-foreground">
              <span>Reference code for server logs</span>
              <span className="rounded-[6px] bg-background px-2.5 py-1 font-medium text-foreground">
                {digest}
              </span>
            </div>
          )}
        </div>
      </Panel>
    </div>
  );
}

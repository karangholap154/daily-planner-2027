import type { Metadata } from "next";
import Link from "next/link";
import { Compass } from "lucide-react";
import { buttonVariants } from "@/components/daymark/button";
import { Tag } from "@/components/daymark/tag";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Page not found",
  description: "The page you requested does not exist in Daymark.",
};

export default function NotFound() {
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
          aria-labelledby="not-found-heading"
          className="flex flex-col gap-5 rounded-[20px] bg-card p-6 min-[900px]:p-7"
        >
          <div className="flex items-start gap-4">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] bg-background text-primary">
              <Compass className="h-[18px] w-[18px]" strokeWidth={1.8} />
            </span>
            <div className="min-w-0">
              <Tag className="mb-2">404</Tag>
              <h1
                id="not-found-heading"
                className="font-display text-[24px] leading-[1.15] font-bold tracking-[-0.02em] text-foreground"
              >
                Page not found
              </h1>
              <p className="mt-1.5 text-[14px] leading-[1.45] text-muted-foreground">
                That address doesn’t match any Daymark view. Check the URL or
                head back to your dashboard.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
            <Link
              href="/dashboard"
              className={cn(buttonVariants({ variant: "primary" }))}
            >
              Open dashboard
            </Link>
            <Link
              href="/"
              className={cn(buttonVariants({ variant: "secondary" }))}
            >
              Back to home
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}

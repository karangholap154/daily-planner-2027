import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/login-form";
import { ThemeToggle } from "@/components/shell/theme-toggle";

export const metadata: Metadata = {
  title: "Sign in",
};

export default function LoginPage() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-background p-4">
      <div className="w-full max-w-[420px]">
        <div className="mb-4 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5 text-foreground hover:opacity-85">
            <span
              className="inline-block h-2.5 w-2.5 rounded-full bg-now"
              aria-hidden="true"
            />
            <span className="font-display text-[22px] font-bold tracking-[-0.02em]">
              Daymark
            </span>
          </Link>
          <ThemeToggle />
        </div>

        <main className="flex flex-col gap-5 rounded-[20px] bg-card p-[26px]">
          <div>
            <h1 className="font-display text-[28px] leading-[1.1] font-bold tracking-[-0.025em] text-foreground">
              Sign in
            </h1>
            <p className="mt-1.5 text-[14px] leading-[1.45] text-muted-foreground">
              Private personal Life OS. Public registration is disabled for this release.
            </p>
          </div>

          <Suspense
            fallback={
              <div className="flex flex-col gap-4" aria-busy="true">
                <div className="h-[68px] rounded-[12px] bg-border/60" />
                <div className="h-[68px] rounded-[12px] bg-border/60" />
                <div className="h-11 rounded-[12px] bg-border/60" />
              </div>
            }
          >
            <LoginForm />
          </Suspense>

          <p className="border-t border-border pt-4 text-[12.5px] leading-[1.45] text-muted-foreground">
            Add your account user in Supabase Auth (Authentication → Users) before signing in for the first time.
          </p>
        </main>
      </div>
    </div>
  );
}

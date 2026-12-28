"use client";

import { useState, type FormEvent, type KeyboardEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Button, FormField, Input } from "@/components/daymark";
import { signInSchema } from "@/lib/validation/profile";

function getSafeNextPath(raw: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//") || raw === "/") {
    return "/dashboard";
  }
  return raw;
}

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{
    email?: string;
    password?: string;
  }>({});

  function handlePasswordKeyEvent(event: KeyboardEvent<HTMLInputElement>) {
    if (typeof event.getModifierState === "function") {
      setCapsLockOn(event.getModifierState("CapsLock"));
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setFieldErrors({});

    const parsed = signInSchema.safeParse({ email, password });
    if (!parsed.success) {
      const nextErrors: { email?: string; password?: string } = {};
      for (const issue of parsed.error.issues) {
        if (issue.path[0] === "email") nextErrors.email = issue.message;
        if (issue.path[0] === "password") nextErrors.password = issue.message;
      }
      setFieldErrors(nextErrors);
      return;
    }

    setSubmitting(true);

    try {
      const supabase = createClient();
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: parsed.data.email,
        password: parsed.data.password,
      });

      if (signInError) {
        setError(
          signInError.message === "Invalid login credentials"
            ? "Email or password did not match. Check both fields and try again."
            : signInError.message,
        );
        return;
      }

      const nextPath = getSafeNextPath(searchParams.get("next"));
      router.replace(nextPath);
      router.refresh();
    } catch (err) {
      if (
        err instanceof Error &&
        err.message.includes("Missing Supabase environment variables")
      ) {
        setError(
          "Sign-in service is not configured for this environment yet.",
        );
      } else {
        setError(
          "Could not reach the sign-in service. Check your connection and try again.",
        );
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-[12px] border border-destructive/40 bg-background px-3.5 py-2.5 text-[13px] leading-[1.45] text-destructive"
        >
          <AlertCircle
            className="mt-0.5 h-4 w-4 shrink-0"
            strokeWidth={1.8}
            aria-hidden="true"
          />
          <span>{error}</span>
        </div>
      )}

      <FormField id="email" label="Email" error={fieldErrors.email}>
        <div className="relative">
          <Mail
            className="pointer-events-none absolute top-1/2 left-3.5 h-[17px] w-[17px] -translate-y-1/2 text-muted-foreground"
            strokeWidth={1.8}
            aria-hidden="true"
          />
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="username"
            autoFocus
            spellCheck={false}
            enterKeyHint="next"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            aria-invalid={Boolean(fieldErrors.email)}
            placeholder="you@example.com"
            className="pl-10"
          />
        </div>
      </FormField>

      <FormField
        id="password"
        label="Password"
        error={fieldErrors.password}
        help={capsLockOn ? "Caps Lock is on." : undefined}
      >
        <div className="relative">
          <Lock
            className="pointer-events-none absolute top-1/2 left-3.5 h-[17px] w-[17px] -translate-y-1/2 text-muted-foreground"
            strokeWidth={1.8}
            aria-hidden="true"
          />
          <Input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            enterKeyHint="done"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            onKeyDown={handlePasswordKeyEvent}
            onKeyUp={handlePasswordKeyEvent}
            onBlur={() => setCapsLockOn(false)}
            aria-invalid={Boolean(fieldErrors.password)}
            placeholder="Enter password"
            className="pr-12 pl-10"
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            aria-pressed={showPassword}
            className="absolute inset-y-0 right-0 inline-flex w-11 items-center justify-center rounded-r-[12px] text-muted-foreground transition-colors hover:text-foreground cursor-pointer"
          >
            {showPassword ? (
              <EyeOff
                className="h-[18px] w-[18px]"
                strokeWidth={1.8}
                aria-hidden="true"
              />
            ) : (
              <Eye
                className="h-[18px] w-[18px]"
                strokeWidth={1.8}
                aria-hidden="true"
              />
            )}
          </button>
        </div>
      </FormField>

      <Button type="submit" disabled={submitting} className="mt-1 w-full">
        {submitting ? (
          <>
            <Loader2
              className="h-[17px] w-[17px] animate-spin"
              strokeWidth={1.8}
              aria-hidden="true"
            />
            <span>Signing in…</span>
          </>
        ) : (
          <>
            <span>Sign in</span>
            <ArrowRight
              className="h-[17px] w-[17px]"
              strokeWidth={1.8}
              aria-hidden="true"
            />
          </>
        )}
      </Button>
    </form>
  );
}

import "server-only";
import { cache } from "react";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/supabase/database.types";
import {
  DEFAULT_CURRENCY,
  DEFAULT_DATE_FORMAT,
  DEFAULT_TIMEZONE,
  DEFAULT_WEEK_START,
} from "@/lib/constants";

export interface AuthenticatedContext {
  userId: string;
  email: string;
  profile: Profile | null;
  profileLoadError: string | null;
}

export const getAuthenticatedUser = cache(async () => {
  await io();
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    redirect("/login");
  }

  return user;
});

export const getAuthenticatedContext = cache(
  async (): Promise<AuthenticatedContext> => {
    const user = await getAuthenticatedUser();
    const supabase = await createClient();

    const { data, error } = await supabase
      .from("profiles")
      .select(
        "id, display_name, timezone, week_start, currency, date_format, theme_preference, created_at, updated_at",
      )
      .eq("id", user.id)
      .maybeSingle();

    if (error) {
      return {
        userId: user.id,
        email: user.email ?? "",
        profile: null,
        profileLoadError:
          error.code === "PGRST205" || error.code === "42P01"
            ? "The profiles table has not been created yet. Run the Phase 1 SQL migration in Supabase to save preferences."
            : "We could not load your profile right now.",
      };
    }

    return {
      userId: user.id,
      email: user.email ?? "",
      profile: data,
      profileLoadError: null,
    };
  },
);

export function resolveProfileDefaults(
  profile: Profile | null,
  email: string,
): {
  displayName: string;
  timezone: string;
  weekStart: "monday" | "sunday";
  currency: string;
  dateFormat: "DD MMM YYYY" | "YYYY-MM-DD" | "MM/DD/YYYY";
  themePreference: "light" | "dark" | "system";
} {
  return {
    displayName:
      profile?.display_name?.trim() || email.split("@")[0] || "there",
    timezone: profile?.timezone || DEFAULT_TIMEZONE,
    weekStart: profile?.week_start || DEFAULT_WEEK_START,
    currency: profile?.currency || DEFAULT_CURRENCY,
    dateFormat: profile?.date_format || DEFAULT_DATE_FORMAT,
    themePreference: profile?.theme_preference || "system",
  };
}

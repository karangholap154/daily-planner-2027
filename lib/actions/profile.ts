"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import {
  profileUpdateSchema,
  type ProfileUpdateInput,
} from "@/lib/validation/profile";

export interface ActionResult {
  ok: boolean;
  message: string;
  fieldErrors?: Partial<Record<keyof ProfileUpdateInput, string>>;
}

export async function updateProfileAction(
  raw: ProfileUpdateInput,
): Promise<ActionResult> {
  const parsed = profileUpdateSchema.safeParse(raw);

  if (!parsed.success) {
    const fieldErrors: Partial<Record<keyof ProfileUpdateInput, string>> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0] as keyof ProfileUpdateInput | undefined;
      if (key && !fieldErrors[key]) {
        fieldErrors[key] = issue.message;
      }
    }
    return {
      ok: false,
      message: "Check the highlighted fields and try again.",
      fieldErrors,
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      ok: false,
      message: "Your session expired. Sign in again to save changes.",
    };
  }

  const { error } = await supabase
    .from("profiles")
    .upsert(
      {
        id: user.id,
        display_name: parsed.data.display_name,
        timezone: parsed.data.timezone,
        week_start: parsed.data.week_start,
        currency: parsed.data.currency,
        date_format: parsed.data.date_format,
        theme_preference: parsed.data.theme_preference,
      },
      { onConflict: "id" },
    );

  if (error) {
    if (error.code === "PGRST205" || error.code === "42P01") {
      return {
        ok: false,
        message:
          "The profiles table does not exist yet. Run supabase/migrations/20261225000001_phase1_profiles.sql in your Supabase SQL Editor first.",
      };
    }

    return {
      ok: false,
      message: "Could not save preferences right now. Try again.",
    };
  }

  revalidatePath("/", "layout");
  revalidatePath("/settings");

  return {
    ok: true,
    message: "Preferences saved",
  };
}

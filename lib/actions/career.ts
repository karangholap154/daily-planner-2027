"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import {
  appraisalFormSchema,
  employmentFormSchema,
  type AppraisalFormInput,
  type EmploymentFormInput,
} from "@/lib/validation/career";

export interface CareerActionResult {
  ok: boolean;
  message: string;
  id?: string;
}

function mapError(error: { code?: string; message?: string }): string {
  if (error.code === "PGRST205" || error.code === "42P01") {
    return "Run supabase/migrations/20261227000006_phase6_career.sql in your Supabase SQL Editor first.";
  }
  return error.message || "Could not complete this action. Try again.";
}

async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  return { supabase, user: error || !user ? null : user };
}

function revalidateCareer() {
  revalidatePath("/career");
  revalidatePath("/dashboard");
}

export async function createEmploymentAction(
  raw: EmploymentFormInput,
): Promise<CareerActionResult> {
  const parsed = employmentFormSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Check employment fields.",
    };
  }

  const { supabase, user } = await requireUser();
  if (!user) return { ok: false, message: "Your session expired. Sign in again." };

  const d = parsed.data;
  if (d.is_current) {
    await supabase
      .from("employment_records")
      .update({ is_current: false })
      .eq("user_id", user.id)
      .eq("is_current", true);
  }

  const { data, error } = await supabase
    .from("employment_records")
    .insert({
      user_id: user.id,
      company: d.company,
      job_title: d.job_title,
      employment_type: d.employment_type,
      start_date: d.start_date,
      end_date: d.is_current ? null : d.end_date,
      is_current: d.is_current,
      location_mode: d.location_mode,
      notes: d.notes,
    })
    .select("id")
    .single();

  if (error || !data) {
    return {
      ok: false,
      message: mapError(error ?? { message: "Could not save employment record." }),
    };
  }

  revalidateCareer();
  return { ok: true, id: data.id, message: "Employment record added" };
}

export async function updateEmploymentAction(
  employmentId: string,
  raw: EmploymentFormInput,
): Promise<CareerActionResult> {
  const parsed = employmentFormSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Check employment fields.",
    };
  }

  const { supabase, user } = await requireUser();
  if (!user) return { ok: false, message: "Your session expired. Sign in again." };

  const d = parsed.data;
  if (d.is_current) {
    await supabase
      .from("employment_records")
      .update({ is_current: false })
      .eq("user_id", user.id)
      .eq("is_current", true)
      .neq("id", employmentId);
  }

  const { error } = await supabase
    .from("employment_records")
    .update({
      company: d.company,
      job_title: d.job_title,
      employment_type: d.employment_type,
      start_date: d.start_date,
      end_date: d.is_current ? null : d.end_date,
      is_current: d.is_current,
      location_mode: d.location_mode,
      notes: d.notes,
    })
    .eq("id", employmentId)
    .eq("user_id", user.id);

  if (error) return { ok: false, message: mapError(error) };

  revalidateCareer();
  return { ok: true, id: employmentId, message: "Employment record updated" };
}

export async function deleteEmploymentAction(
  employmentId: string,
): Promise<CareerActionResult> {
  const { supabase, user } = await requireUser();
  if (!user) return { ok: false, message: "Your session expired. Sign in again." };

  const { error } = await supabase
    .from("employment_records")
    .delete()
    .eq("id", employmentId)
    .eq("user_id", user.id);

  if (error) return { ok: false, message: mapError(error) };

  revalidateCareer();
  return { ok: true, message: "Employment record deleted" };
}

export async function createAppraisalAction(
  raw: AppraisalFormInput,
): Promise<CareerActionResult> {
  const parsed = appraisalFormSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Check appraisal fields.",
    };
  }

  const { supabase, user } = await requireUser();
  if (!user) return { ok: false, message: "Your session expired. Sign in again." };

  const d = parsed.data;
  const { data, error } = await supabase
    .from("appraisal_records")
    .insert({
      user_id: user.id,
      employment_id: d.employment_id,
      effective_date: d.effective_date,
      previous_compensation: d.previous_compensation,
      new_compensation: d.new_compensation,
      monthly_take_home: d.monthly_take_home,
      notes: d.notes,
    })
    .select("id")
    .single();

  if (error || !data) {
    return {
      ok: false,
      message: mapError(error ?? { message: "Could not add appraisal." }),
    };
  }

  revalidateCareer();
  return { ok: true, id: data.id, message: "Appraisal recorded" };
}

export async function deleteAppraisalAction(
  appraisalId: string,
): Promise<CareerActionResult> {
  const { supabase, user } = await requireUser();
  if (!user) return { ok: false, message: "Your session expired. Sign in again." };

  const { error } = await supabase
    .from("appraisal_records")
    .delete()
    .eq("id", appraisalId)
    .eq("user_id", user.id);

  if (error) return { ok: false, message: mapError(error) };

  revalidateCareer();
  return { ok: true, message: "Appraisal deleted" };
}

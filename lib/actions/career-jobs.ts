"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import {
  interviewFormSchema,
  jobApplicationSchema,
  type InterviewFormInput,
  type JobApplicationInput,
} from "@/lib/validation/career-jobs";

export interface CareerJobActionResult {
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

export async function createJobApplicationAction(
  raw: JobApplicationInput,
): Promise<CareerJobActionResult> {
  const parsed = jobApplicationSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Check application fields.",
    };
  }

  const { supabase, user } = await requireUser();
  if (!user) return { ok: false, message: "Your session expired. Sign in again." };

  const d = parsed.data;
  const { data, error } = await supabase
    .from("job_applications")
    .insert({
      user_id: user.id,
      company: d.company,
      role_title: d.role_title,
      job_url: d.job_url,
      date_applied: d.date_applied,
      status: d.status,
      expected_compensation: d.expected_compensation,
      location_mode: d.location_mode,
      next_follow_up_date: d.next_follow_up_date,
      notes: d.notes,
    })
    .select("id")
    .single();

  if (error || !data) {
    return {
      ok: false,
      message: mapError(error ?? { message: "Could not add application." }),
    };
  }

  revalidateCareer();
  return { ok: true, id: data.id, message: "Application added" };
}

export async function updateJobApplicationAction(
  applicationId: string,
  raw: JobApplicationInput,
): Promise<CareerJobActionResult> {
  const parsed = jobApplicationSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Check application fields.",
    };
  }

  const { supabase, user } = await requireUser();
  if (!user) return { ok: false, message: "Your session expired. Sign in again." };

  const d = parsed.data;
  const { error } = await supabase
    .from("job_applications")
    .update({
      company: d.company,
      role_title: d.role_title,
      job_url: d.job_url,
      date_applied: d.date_applied,
      status: d.status,
      expected_compensation: d.expected_compensation,
      location_mode: d.location_mode,
      next_follow_up_date: d.next_follow_up_date,
      notes: d.notes,
    })
    .eq("id", applicationId)
    .eq("user_id", user.id);

  if (error) return { ok: false, message: mapError(error) };

  revalidateCareer();
  return { ok: true, id: applicationId, message: "Application updated" };
}

export async function deleteJobApplicationAction(
  applicationId: string,
): Promise<CareerJobActionResult> {
  const { supabase, user } = await requireUser();
  if (!user) return { ok: false, message: "Your session expired. Sign in again." };

  const { error } = await supabase
    .from("job_applications")
    .delete()
    .eq("id", applicationId)
    .eq("user_id", user.id);

  if (error) return { ok: false, message: mapError(error) };

  revalidateCareer();
  return { ok: true, message: "Application deleted" };
}

export async function createInterviewAction(
  raw: InterviewFormInput,
): Promise<CareerJobActionResult> {
  const parsed = interviewFormSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Check interview fields.",
    };
  }

  const { supabase, user } = await requireUser();
  if (!user) return { ok: false, message: "Your session expired. Sign in again." };

  const d = parsed.data;
  let scheduledIso: string | null = null;
  if (d.scheduled_at) {
    const dt = new Date(d.scheduled_at);
    if (!Number.isNaN(dt.getTime())) scheduledIso = dt.toISOString();
  }

  const { data, error } = await supabase
    .from("interview_records")
    .insert({
      user_id: user.id,
      application_id: d.application_id,
      round_name: d.round_name,
      scheduled_at: scheduledIso,
      status: d.status,
      outcome: d.outcome,
      topics_notes: d.topics_notes,
      feedback: d.feedback,
    })
    .select("id")
    .single();

  if (error || !data) {
    return {
      ok: false,
      message: mapError(error ?? { message: "Could not add interview round." }),
    };
  }

  revalidateCareer();
  return { ok: true, id: data.id, message: "Interview round added" };
}

export async function updateInterviewOutcomeAction(
  interviewId: string,
  status: "scheduled" | "completed" | "cancelled",
  outcome: "pending" | "passed" | "rejected" | "on_hold",
): Promise<CareerJobActionResult> {
  const { supabase, user } = await requireUser();
  if (!user) return { ok: false, message: "Your session expired. Sign in again." };

  const { error } = await supabase
    .from("interview_records")
    .update({ status, outcome })
    .eq("id", interviewId)
    .eq("user_id", user.id);

  if (error) return { ok: false, message: mapError(error) };

  revalidateCareer();
  return { ok: true, message: "Interview updated" };
}

export async function deleteInterviewAction(
  interviewId: string,
): Promise<CareerJobActionResult> {
  const { supabase, user } = await requireUser();
  if (!user) return { ok: false, message: "Your session expired. Sign in again." };

  const { error } = await supabase
    .from("interview_records")
    .delete()
    .eq("id", interviewId)
    .eq("user_id", user.id);

  if (error) return { ok: false, message: mapError(error) };

  revalidateCareer();
  return { ok: true, message: "Interview removed" };
}

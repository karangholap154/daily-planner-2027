import "server-only";
import { createClient } from "@/lib/supabase/server";
import { getAuthenticatedUser } from "@/lib/dal/auth";
import type {
  AppraisalRow,
  EmploymentRow,
  InterviewRow,
  JobApplicationWithInterviews,
} from "@/lib/supabase/database.types";

export interface CareerPageData {
  employments: EmploymentRow[];
  appraisals: AppraisalRow[];
  applications: JobApplicationWithInterviews[];
  loadError: string | null;
}

export async function getCareerData(): Promise<CareerPageData> {
  const user = await getAuthenticatedUser();
  const supabase = await createClient();

  const [empRes, appRes, jobsRes, intRes] = await Promise.all([
    supabase
      .from("employment_records")
      .select(
        "id, user_id, company, job_title, employment_type, start_date, end_date, is_current, location_mode, notes, created_at, updated_at",
      )
      .eq("user_id", user.id)
      .order("is_current", { ascending: false })
      .order("start_date", { ascending: false }),
    supabase
      .from("appraisal_records")
      .select(
        "id, user_id, employment_id, effective_date, previous_compensation, new_compensation, monthly_take_home, notes, created_at, updated_at",
      )
      .eq("user_id", user.id)
      .order("effective_date", { ascending: false }),
    supabase
      .from("job_applications")
      .select(
        "id, user_id, company, role_title, job_url, date_applied, status, expected_compensation, location_mode, next_follow_up_date, notes, created_at, updated_at",
      )
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("interview_records")
      .select(
        "id, user_id, application_id, round_name, scheduled_at, status, outcome, topics_notes, feedback, created_at, updated_at",
      )
      .eq("user_id", user.id)
      .order("scheduled_at", { ascending: true }),
  ]);

  const firstError = empRes.error ?? appRes.error ?? jobsRes.error ?? intRes.error;
  if (firstError) {
    return {
      employments: [],
      appraisals: [],
      applications: [],
      loadError:
        firstError.code === "PGRST205" || firstError.code === "42P01"
          ? "Phase 6 tables have not been created yet. Run supabase/migrations/20261227000006_phase6_career.sql in your Supabase SQL Editor."
          : "We could not load your career records right now. Try again.",
    };
  }

  const interviewsByApp = new Map<string, InterviewRow[]>();
  for (const row of intRes.data ?? []) {
    const list = interviewsByApp.get(row.application_id) ?? [];
    list.push(row);
    interviewsByApp.set(row.application_id, list);
  }

  return {
    employments: empRes.data ?? [],
    appraisals: (appRes.data ?? []).map((a) => ({
      ...a,
      previous_compensation:
        a.previous_compensation === null ? null : Number(a.previous_compensation),
      new_compensation: Number(a.new_compensation),
      monthly_take_home:
        a.monthly_take_home === null ? null : Number(a.monthly_take_home),
    })),
    applications: (jobsRes.data ?? []).map((j) => ({
      ...j,
      expected_compensation:
        j.expected_compensation === null ? null : Number(j.expected_compensation),
      interviews: interviewsByApp.get(j.id) ?? [],
    })),
    loadError: null,
  };
}

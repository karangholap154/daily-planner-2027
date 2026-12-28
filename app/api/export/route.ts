import { NextResponse, type NextRequest } from "next/server";
import { rowsToCsv } from "@/lib/export/csv";
import { createClient } from "@/lib/supabase/server";

const CSV_MODULES = [
  "tasks",
  "habits",
  "goals",
  "income",
  "expenses",
  "career",
  "learning",
  "health",
] as const;

type CsvModule = (typeof CSV_MODULES)[number];

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const format = request.nextUrl.searchParams.get("format") ?? "json";
  const dateStamp = new Date().toISOString().slice(0, 10);

  if (format === "csv") {
    const mod = request.nextUrl.searchParams.get("module") as CsvModule | null;
    if (!mod || !CSV_MODULES.includes(mod)) {
      return NextResponse.json(
        { error: "Specify a valid CSV module." },
        { status: 400 },
      );
    }

    let csv = "";
    switch (mod) {
      case "tasks": {
        const { data } = await supabase
          .from("tasks")
          .select("title, category, priority, status, start_date, due_date, completed_at")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false });
        csv = rowsToCsv(
          ["title", "category", "priority", "status", "start_date", "due_date", "completed_at"],
          data ?? [],
        );
        break;
      }
      case "habits": {
        const { data } = await supabase
          .from("habits")
          .select("name, category, frequency, start_date, end_date, is_archived")
          .eq("user_id", user.id);
        csv = rowsToCsv(
          ["name", "category", "frequency", "start_date", "end_date", "is_archived"],
          data ?? [],
        );
        break;
      }
      case "goals": {
        const { data } = await supabase
          .from("goals")
          .select("title, category, status, progress_mode, manual_progress, start_date, target_date")
          .eq("user_id", user.id);
        csv = rowsToCsv(
          ["title", "category", "status", "progress_mode", "manual_progress", "start_date", "target_date"],
          data ?? [],
        );
        break;
      }
      case "income": {
        const { data } = await supabase
          .from("income_records")
          .select("received_date, source, amount, is_recurring, notes")
          .eq("user_id", user.id)
          .order("received_date", { ascending: false });
        csv = rowsToCsv(
          ["received_date", "source", "amount", "is_recurring", "notes"],
          data ?? [],
        );
        break;
      }
      case "expenses": {
        const { data } = await supabase
          .from("expense_records")
          .select("expense_date, description, amount, category_id, notes")
          .eq("user_id", user.id)
          .order("expense_date", { ascending: false });
        csv = rowsToCsv(
          ["expense_date", "description", "amount", "category_id", "notes"],
          data ?? [],
        );
        break;
      }
      case "career": {
        const { data } = await supabase
          .from("job_applications")
          .select("company, role_title, status, date_applied, expected_compensation, next_follow_up_date")
          .eq("user_id", user.id);
        csv = rowsToCsv(
          ["company", "role_title", "status", "date_applied", "expected_compensation", "next_follow_up_date"],
          data ?? [],
        );
        break;
      }
      case "learning": {
        const { data } = await supabase
          .from("technologies")
          .select("name, category, proficiency, status, notes")
          .eq("user_id", user.id);
        csv = rowsToCsv(
          ["name", "category", "proficiency", "status", "notes"],
          data ?? [],
        );
        break;
      }
      case "health": {
        const { data } = await supabase
          .from("health_records")
          .select("record_date, record_type, value, unit, activity_label, notes")
          .eq("user_id", user.id)
          .order("record_date", { ascending: false });
        csv = rowsToCsv(
          ["record_date", "record_type", "value", "unit", "activity_label", "notes"],
          data ?? [],
        );
        break;
      }
    }

    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="daymark-${mod}-${dateStamp}.csv"`,
        "Cache-Control": "no-store",
      },
    });
  }

  // Full authenticated user-scoped JSON backup archive (all 35 tables)
  const [
    profile,
    tasks,
    subtasks,
    taskRecurrence,
    taskOccurrences,
    events,
    blocks,
    habits,
    habitLogs,
    goals,
    milestones,
    goalLinks,
    income,
    categories,
    expenses,
    budgets,
    emergencyFund,
    savingsGoals,
    contributions,
    snapshots,
    fiAssumptions,
    fiSnapshots,
    employments,
    appraisals,
    applications,
    interviews,
    technologies,
    topics,
    topicLogs,
    healthRecords,
    measurements,
    journalEntries,
    weeklyReviews,
    notifications,
    notificationPreferences,
  ] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
    supabase.from("tasks").select("*").eq("user_id", user.id),
    supabase.from("subtasks").select("*").eq("user_id", user.id),
    supabase.from("task_recurrence").select("*").eq("user_id", user.id),
    supabase.from("task_occurrences").select("*").eq("user_id", user.id),
    supabase.from("calendar_events").select("*").eq("user_id", user.id),
    supabase.from("time_blocks").select("*").eq("user_id", user.id),
    supabase.from("habits").select("*").eq("user_id", user.id),
    supabase.from("habit_logs").select("*").eq("user_id", user.id),
    supabase.from("goals").select("*").eq("user_id", user.id),
    supabase.from("goal_milestones").select("*").eq("user_id", user.id),
    supabase.from("goal_links").select("*").eq("user_id", user.id),
    supabase.from("income_records").select("*").eq("user_id", user.id),
    supabase.from("expense_categories").select("*").eq("user_id", user.id),
    supabase.from("expense_records").select("*").eq("user_id", user.id),
    supabase.from("budgets").select("*").eq("user_id", user.id),
    supabase.from("emergency_fund").select("*").eq("user_id", user.id),
    supabase.from("savings_goals").select("*").eq("user_id", user.id),
    supabase.from("savings_contributions").select("*").eq("user_id", user.id),
    supabase.from("financial_snapshots").select("*").eq("user_id", user.id),
    supabase.from("fi_assumptions").select("*").eq("user_id", user.id),
    supabase.from("fi_projection_snapshots").select("*").eq("user_id", user.id),
    supabase.from("employment_records").select("*").eq("user_id", user.id),
    supabase.from("appraisal_records").select("*").eq("user_id", user.id),
    supabase.from("job_applications").select("*").eq("user_id", user.id),
    supabase.from("interview_records").select("*").eq("user_id", user.id),
    supabase.from("technologies").select("*").eq("user_id", user.id),
    supabase.from("learning_topics").select("*").eq("user_id", user.id),
    supabase.from("learning_topic_logs").select("*").eq("user_id", user.id),
    supabase.from("health_records").select("*").eq("user_id", user.id),
    supabase.from("body_measurements").select("*").eq("user_id", user.id),
    supabase.from("journal_entries").select("*").eq("user_id", user.id),
    supabase.from("weekly_reviews").select("*").eq("user_id", user.id),
    supabase.from("notifications").select("*").eq("user_id", user.id),
    supabase.from("notification_preferences").select("*").eq("user_id", user.id),
  ]);

  const payload = {
    schema_version: 2,
    exported_at: new Date().toISOString(),
    data: {
      profile: profile.data,
      tasks: tasks.data ?? [],
      subtasks: subtasks.data ?? [],
      task_recurrence: taskRecurrence.data ?? [],
      task_occurrences: taskOccurrences.data ?? [],
      calendar_events: events.data ?? [],
      time_blocks: blocks.data ?? [],
      habits: habits.data ?? [],
      habit_logs: habitLogs.data ?? [],
      goals: goals.data ?? [],
      goal_milestones: milestones.data ?? [],
      goal_links: goalLinks.data ?? [],
      income_records: income.data ?? [],
      expense_categories: categories.data ?? [],
      expense_records: expenses.data ?? [],
      budgets: budgets.data ?? [],
      emergency_fund: emergencyFund.data ?? [],
      savings_goals: savingsGoals.data ?? [],
      savings_contributions: contributions.data ?? [],
      financial_snapshots: snapshots.data ?? [],
      fi_assumptions: fiAssumptions.data ?? [],
      fi_projection_snapshots: fiSnapshots.data ?? [],
      employment_records: employments.data ?? [],
      appraisal_records: appraisals.data ?? [],
      job_applications: applications.data ?? [],
      interview_records: interviews.data ?? [],
      technologies: technologies.data ?? [],
      learning_topics: topics.data ?? [],
      learning_topic_logs: topicLogs.data ?? [],
      health_records: healthRecords.data ?? [],
      body_measurements: measurements.data ?? [],
      journal_entries: journalEntries.data ?? [],
      weekly_reviews: weeklyReviews.data ?? [],
      notifications: notifications.data ?? [],
      notification_preferences: notificationPreferences.data ?? [],
    },
  };

  return new NextResponse(JSON.stringify(payload, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="daymark-backup-${dateStamp}.json"`,
      "Cache-Control": "no-store",
    },
  });
}

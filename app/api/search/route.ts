import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

interface SearchHit {
  id: string;
  title: string;
  subtitle: string;
  href: string;
}

interface SearchGroup {
  module: string;
  items: SearchHit[];
}

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rawQuery = (request.nextUrl.searchParams.get("q") ?? "").trim();
  if (rawQuery.length < 2) {
    return NextResponse.json({ groups: [] });
  }

  // Strip wildcard and PostgREST filter-delimiter characters so ilike/.or() stay safe
  const safe = rawQuery.replace(/[%_,()]/g, "").trim();
  if (safe.length < 2) {
    return NextResponse.json({ groups: [] });
  }
  const pattern = `%${safe}%`;

  const [
    tasksRes,
    subtasksRes,
    goalsRes,
    habitsRes,
    eventsRes,
    incomeRes,
    expensesRes,
    jobsRes,
    techsRes,
    topicsRes,
    healthRes,
  ] = await Promise.all([
    supabase
      .from("tasks")
      .select("id, title, category, due_date")
      .eq("user_id", user.id)
      .ilike("title", pattern)
      .limit(6),
    supabase
      .from("subtasks")
      .select("id, title")
      .eq("user_id", user.id)
      .ilike("title", pattern)
      .limit(5),
    supabase
      .from("goals")
      .select("id, title, category, status")
      .eq("user_id", user.id)
      .ilike("title", pattern)
      .limit(6),
    supabase
      .from("habits")
      .select("id, name, category")
      .eq("user_id", user.id)
      .ilike("name", pattern)
      .limit(6),
    supabase
      .from("calendar_events")
      .select("id, title, start_date")
      .eq("user_id", user.id)
      .ilike("title", pattern)
      .limit(6),
    supabase
      .from("income_records")
      .select("id, source, received_date")
      .eq("user_id", user.id)
      .ilike("source", pattern)
      .limit(5),
    supabase
      .from("expense_records")
      .select("id, description, expense_date")
      .eq("user_id", user.id)
      .ilike("description", pattern)
      .limit(5),
    supabase
      .from("job_applications")
      .select("id, company, role_title, status")
      .eq("user_id", user.id)
      .or(`company.ilike.${pattern},role_title.ilike.${pattern}`)
      .limit(6),
    supabase
      .from("technologies")
      .select("id, name, proficiency")
      .eq("user_id", user.id)
      .ilike("name", pattern)
      .limit(6),
    supabase
      .from("learning_topics")
      .select("id, title")
      .eq("user_id", user.id)
      .ilike("title", pattern)
      .limit(5),
    supabase
      .from("health_records")
      .select("id, record_type, activity_label, record_date")
      .eq("user_id", user.id)
      .ilike("activity_label", pattern)
      .limit(5),
  ]);

  const groups: SearchGroup[] = [];

  const taskHits: SearchHit[] = [
    ...(tasksRes.data ?? []).map((t) => ({
      id: `task-${t.id}`,
      title: t.title,
      subtitle: t.due_date ? `${t.category} · Due ${t.due_date}` : t.category,
      href: "/tasks",
    })),
    ...(subtasksRes.data ?? []).map((s) => ({
      id: `sub-${s.id}`,
      title: s.title,
      subtitle: "Subtask",
      href: "/tasks",
    })),
  ];
  if (taskHits.length > 0) groups.push({ module: "Tasks", items: taskHits });

  if ((goalsRes.data ?? []).length > 0) {
    groups.push({
      module: "Goals",
      items: (goalsRes.data ?? []).map((g) => ({
        id: `goal-${g.id}`,
        title: g.title,
        subtitle: `${g.category} · ${g.status.replace("_", " ")}`,
        href: "/goals",
      })),
    });
  }

  if ((habitsRes.data ?? []).length > 0) {
    groups.push({
      module: "Habits",
      items: (habitsRes.data ?? []).map((h) => ({
        id: `habit-${h.id}`,
        title: h.name,
        subtitle: h.category,
        href: "/habits",
      })),
    });
  }

  if ((eventsRes.data ?? []).length > 0) {
    groups.push({
      module: "Calendar",
      items: (eventsRes.data ?? []).map((e) => ({
        id: `event-${e.id}`,
        title: e.title,
        subtitle: e.start_date,
        href: "/calendar",
      })),
    });
  }

  const financeHits: SearchHit[] = [
    ...(incomeRes.data ?? []).map((i) => ({
      id: `inc-${i.id}`,
      title: i.source,
      subtitle: `Income · ${i.received_date}`,
      href: "/finance",
    })),
    ...(expensesRes.data ?? []).map((e) => ({
      id: `exp-${e.id}`,
      title: e.description,
      subtitle: `Expense · ${e.expense_date}`,
      href: "/finance",
    })),
  ];
  if (financeHits.length > 0) {
    groups.push({ module: "Finance", items: financeHits });
  }

  if ((jobsRes.data ?? []).length > 0) {
    groups.push({
      module: "Career",
      items: (jobsRes.data ?? []).map((j) => ({
        id: `job-${j.id}`,
        title: `${j.role_title} · ${j.company}`,
        subtitle: j.status,
        href: "/career",
      })),
    });
  }

  const learningHits: SearchHit[] = [
    ...(techsRes.data ?? []).map((t) => ({
      id: `tech-${t.id}`,
      title: t.name,
      subtitle: t.proficiency,
      href: "/learning",
    })),
    ...(topicsRes.data ?? []).map((t) => ({
      id: `topic-${t.id}`,
      title: t.title,
      subtitle: "Learning topic",
      href: "/learning",
    })),
  ];
  if (learningHits.length > 0) {
    groups.push({ module: "Learning", items: learningHits });
  }

  if ((healthRes.data ?? []).length > 0) {
    groups.push({
      module: "Health",
      items: (healthRes.data ?? []).map((h) => ({
        id: `health-${h.id}`,
        title: h.activity_label || h.record_type,
        subtitle: h.record_date,
        href: "/health",
      })),
    });
  }

  // Note: Journal body text is strictly excluded from default Global Search (PRD §5.14).
  return NextResponse.json({ groups });
}

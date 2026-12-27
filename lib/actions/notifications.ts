"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { DEFAULT_TIMEZONE } from "@/lib/constants";
import { addDaysIso, getTodayIsoInTimezone } from "@/lib/planning/rules";
import type {
  NotificationPreferencesRow,
  NotificationRow,
  NotificationType,
} from "@/lib/supabase/database.types";

export interface NotificationsPayload {
  notifications: NotificationRow[];
  unreadCount: number;
  error: string | null;
}

export async function syncAndLoadNotificationsAction(): Promise<NotificationsPayload> {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { notifications: [], unreadCount: 0, error: "Sign in again." };
  }

  const [{ data: profile }, { data: prefs }] = await Promise.all([
    supabase.from("profiles").select("timezone").eq("id", user.id).maybeSingle(),
    supabase
      .from("notification_preferences")
      .select(
        "overdue_tasks_enabled, upcoming_deadlines_enabled, upcoming_events_enabled, habit_reminders_enabled, interview_followups_enabled",
      )
      .eq("user_id", user.id)
      .maybeSingle(),
  ]);

  const timezone = profile?.timezone || DEFAULT_TIMEZONE;
  const todayIso = getTodayIsoInTimezone(new Date(), timezone);
  const soonIso = addDaysIso(todayIso, 2);

  const overdueOn = prefs?.overdue_tasks_enabled ?? true;
  const deadlinesOn = prefs?.upcoming_deadlines_enabled ?? true;
  const eventsOn = prefs?.upcoming_events_enabled ?? true;
  const interviewsOn = prefs?.interview_followups_enabled ?? true;

  const toUpsert: Array<{
    user_id: string;
    notification_type: NotificationType;
    title: string;
    body: string;
    link_href: string;
    dedupe_key: string;
  }> = [];

  if (overdueOn || deadlinesOn) {
    const { data: openTasks } = await supabase
      .from("tasks")
      .select("id, title, due_date, status")
      .eq("user_id", user.id)
      .not("status", "in", "(completed,cancelled)")
      .not("due_date", "is", null)
      .lte("due_date", soonIso);

    for (const task of openTasks ?? []) {
      if (!task.due_date) continue;
      if (task.due_date < todayIso && overdueOn) {
        toUpsert.push({
          user_id: user.id,
          notification_type: "overdue_task",
          title: `Overdue: ${task.title}`,
          body: `Was due ${task.due_date}.`,
          link_href: "/tasks",
          dedupe_key: `overdue:${task.id}:${todayIso}`,
        });
      } else if (task.due_date >= todayIso && deadlinesOn) {
        toUpsert.push({
          user_id: user.id,
          notification_type: "upcoming_deadline",
          title: `Upcoming deadline: ${task.title}`,
          body: `Due ${task.due_date}.`,
          link_href: "/tasks",
          dedupe_key: `deadline:${task.id}:${task.due_date}`,
        });
      }
    }
  }

  if (eventsOn) {
    const { data: events } = await supabase
      .from("calendar_events")
      .select("id, title, start_date, is_all_day, start_time")
      .eq("user_id", user.id)
      .eq("start_date", todayIso);

    for (const ev of events ?? []) {
      toUpsert.push({
        user_id: user.id,
        notification_type: "upcoming_event",
        title: `Event today: ${ev.title}`,
        body: ev.is_all_day
          ? "All-day event"
          : `Starts at ${ev.start_time?.slice(0, 5) ?? "today"}.`,
        link_href: "/calendar",
        dedupe_key: `event:${ev.id}:${todayIso}`,
      });
    }
  }

  if (interviewsOn) {
    const { data: followups } = await supabase
      .from("job_applications")
      .select("id, company, role_title, next_follow_up_date")
      .eq("user_id", user.id)
      .not("status", "in", "(rejected,withdrawn)")
      .eq("next_follow_up_date", todayIso);

    for (const app of followups ?? []) {
      toUpsert.push({
        user_id: user.id,
        notification_type: "interview_followup",
        title: `Follow up: ${app.company}`,
        body: `Scheduled follow-up for ${app.role_title}.`,
        link_href: "/career",
        dedupe_key: `followup:${app.id}:${todayIso}`,
      });
    }
  }

  if (toUpsert.length > 0) {
    await supabase
      .from("notifications")
      .upsert(toUpsert, { onConflict: "user_id,dedupe_key", ignoreDuplicates: true });
  }

  const { data: rows, error } = await supabase
    .from("notifications")
    .select(
      "id, user_id, notification_type, title, body, link_href, dedupe_key, is_read, read_at, created_at",
    )
    .eq("user_id", user.id)
    .order("is_read", { ascending: true })
    .order("created_at", { ascending: false })
    .limit(30);

  if (error) {
    return {
      notifications: [],
      unreadCount: 0,
      error:
        error.code === "PGRST205" || error.code === "42P01"
          ? "Run supabase/migrations/20261227000011_phase11_utilities.sql in your Supabase SQL Editor to enable notifications."
          : "Could not load notifications right now.",
    };
  }

  const list = rows ?? [];
  return {
    notifications: list,
    unreadCount: list.filter((n) => !n.is_read).length,
    error: null,
  };
}

export async function markNotificationReadAction(notificationId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  await supabase
    .from("notifications")
    .update({ is_read: true, read_at: new Date().toISOString() })
    .eq("id", notificationId)
    .eq("user_id", user.id);
}

export async function markAllNotificationsReadAction() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  await supabase
    .from("notifications")
    .update({ is_read: true, read_at: new Date().toISOString() })
    .eq("user_id", user.id)
    .eq("is_read", false);
}

export async function saveNotificationPreferencesAction(
  prefs: Pick<
    NotificationPreferencesRow,
    | "overdue_tasks_enabled"
    | "upcoming_deadlines_enabled"
    | "upcoming_events_enabled"
    | "habit_reminders_enabled"
    | "interview_followups_enabled"
  >,
): Promise<{ ok: boolean; message: string }> {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) {
    return { ok: false, message: "Your session expired. Sign in again." };
  }

  const { error } = await supabase.from("notification_preferences").upsert(
    {
      user_id: user.id,
      ...prefs,
    },
    { onConflict: "user_id" },
  );

  if (error) {
    return {
      ok: false,
      message:
        error.code === "PGRST205" || error.code === "42P01"
          ? "Run supabase/migrations/20261227000011_phase11_utilities.sql in your Supabase SQL Editor first."
          : "Could not save notification preferences.",
    };
  }

  revalidatePath("/settings");
  return { ok: true, message: "Notification preferences saved" };
}

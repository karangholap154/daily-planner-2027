"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import {
  calendarEventSchema,
  timeBlockSchema,
  type CalendarEventInput,
  type TimeBlockInput,
} from "@/lib/validation/calendar";

export interface CalendarActionResult {
  ok: boolean;
  message: string;
  id?: string;
}

function mapError(error: { code?: string; message?: string }): string {
  if (error.code === "PGRST205" || error.code === "42P01") {
    return "Run supabase/migrations/20261225000002_phase2_planning.sql in your Supabase SQL Editor first.";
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

function revalidateAll() {
  revalidatePath("/calendar");
  revalidatePath("/dashboard");
}

export async function createEventAction(
  raw: CalendarEventInput,
): Promise<CalendarActionResult> {
  const parsed = calendarEventSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Check event fields.",
    };
  }

  const { supabase, user } = await requireUser();
  if (!user) return { ok: false, message: "Your session expired. Sign in again." };

  const d = parsed.data;
  const { data, error } = await supabase
    .from("calendar_events")
    .insert({
      user_id: user.id,
      title: d.title,
      description: d.description,
      start_date: d.start_date,
      end_date: d.end_date,
      is_all_day: d.is_all_day,
      start_time: d.is_all_day ? null : d.start_time,
      end_time: d.is_all_day ? null : d.end_time,
    })
    .select("id")
    .single();

  if (error || !data) {
    return {
      ok: false,
      message: mapError(error ?? { message: "Could not create event." }),
    };
  }

  revalidateAll();
  return { ok: true, id: data.id, message: "Event added" };
}

export async function updateEventAction(
  eventId: string,
  raw: CalendarEventInput,
): Promise<CalendarActionResult> {
  const parsed = calendarEventSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Check event fields.",
    };
  }

  const { supabase, user } = await requireUser();
  if (!user) return { ok: false, message: "Your session expired. Sign in again." };

  const d = parsed.data;
  const { error } = await supabase
    .from("calendar_events")
    .update({
      title: d.title,
      description: d.description,
      start_date: d.start_date,
      end_date: d.end_date,
      is_all_day: d.is_all_day,
      start_time: d.is_all_day ? null : d.start_time,
      end_time: d.is_all_day ? null : d.end_time,
    })
    .eq("id", eventId)
    .eq("user_id", user.id);

  if (error) return { ok: false, message: mapError(error) };

  revalidateAll();
  return { ok: true, id: eventId, message: "Event updated" };
}

export async function deleteEventAction(
  eventId: string,
): Promise<CalendarActionResult> {
  const { supabase, user } = await requireUser();
  if (!user) return { ok: false, message: "Your session expired. Sign in again." };

  const { error } = await supabase
    .from("calendar_events")
    .delete()
    .eq("id", eventId)
    .eq("user_id", user.id);

  if (error) return { ok: false, message: mapError(error) };

  revalidateAll();
  return { ok: true, message: "Event deleted" };
}

export async function createTimeBlockAction(
  raw: TimeBlockInput,
): Promise<CalendarActionResult> {
  const parsed = timeBlockSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Check time block fields.",
    };
  }

  const { supabase, user } = await requireUser();
  if (!user) return { ok: false, message: "Your session expired. Sign in again." };

  const d = parsed.data;
  const { data, error } = await supabase
    .from("time_blocks")
    .insert({
      user_id: user.id,
      title: d.title,
      block_date: d.block_date,
      start_time: d.start_time,
      end_time: d.end_time,
      task_id: d.task_id,
      notes: d.notes,
    })
    .select("id")
    .single();

  if (error || !data) {
    return {
      ok: false,
      message: mapError(error ?? { message: "Could not create time block." }),
    };
  }

  revalidateAll();
  return { ok: true, id: data.id, message: "Time block added" };
}

export async function updateTimeBlockAction(
  blockId: string,
  raw: TimeBlockInput,
): Promise<CalendarActionResult> {
  const parsed = timeBlockSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Check time block fields.",
    };
  }

  const { supabase, user } = await requireUser();
  if (!user) return { ok: false, message: "Your session expired. Sign in again." };

  const d = parsed.data;
  const { error } = await supabase
    .from("time_blocks")
    .update({
      title: d.title,
      block_date: d.block_date,
      start_time: d.start_time,
      end_time: d.end_time,
      task_id: d.task_id,
      notes: d.notes,
    })
    .eq("id", blockId)
    .eq("user_id", user.id);

  if (error) return { ok: false, message: mapError(error) };

  revalidateAll();
  return { ok: true, id: blockId, message: "Time block updated" };
}

export async function deleteTimeBlockAction(
  blockId: string,
): Promise<CalendarActionResult> {
  const { supabase, user } = await requireUser();
  if (!user) return { ok: false, message: "Your session expired. Sign in again." };

  const { error } = await supabase
    .from("time_blocks")
    .delete()
    .eq("id", blockId)
    .eq("user_id", user.id);

  if (error) return { ok: false, message: mapError(error) };

  revalidateAll();
  return { ok: true, message: "Time block deleted" };
}

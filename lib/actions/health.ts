"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import {
  activityRecordSchema,
  bodyMeasurementSchema,
  stepsRecordSchema,
  weightRecordSchema,
  type ActivityRecordInput,
  type BodyMeasurementInput,
  type StepsRecordInput,
  type WeightRecordInput,
} from "@/lib/validation/health";

export interface HealthActionResult {
  ok: boolean;
  message: string;
}

function mapError(error: { code?: string; message?: string }): string {
  if (error.code === "PGRST205" || error.code === "42P01") {
    return "Run supabase/migrations/20261227000008_phase8_health.sql in your Supabase SQL Editor first.";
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

function revalidateHealth() {
  revalidatePath("/health");
  revalidatePath("/dashboard");
}

export async function createWeightRecordAction(
  raw: WeightRecordInput,
): Promise<HealthActionResult> {
  const parsed = weightRecordSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Check weight fields.",
    };
  }

  const { supabase, user } = await requireUser();
  if (!user) return { ok: false, message: "Your session expired. Sign in again." };

  const d = parsed.data;
  const { error } = await supabase.from("health_records").insert({
    user_id: user.id,
    record_type: "weight",
    record_date: d.record_date,
    value: d.value,
    unit: d.unit,
    activity_label: "",
    notes: d.notes,
  });

  if (error) return { ok: false, message: mapError(error) };

  revalidateHealth();
  return { ok: true, message: "Weight logged" };
}

export async function createStepsRecordAction(
  raw: StepsRecordInput,
): Promise<HealthActionResult> {
  const parsed = stepsRecordSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Check steps fields.",
    };
  }

  const { supabase, user } = await requireUser();
  if (!user) return { ok: false, message: "Your session expired. Sign in again." };

  const d = parsed.data;
  const { error } = await supabase.from("health_records").insert({
    user_id: user.id,
    record_type: "steps",
    record_date: d.record_date,
    value: d.value,
    unit: "steps",
    activity_label: "",
    notes: d.notes,
  });

  if (error) return { ok: false, message: mapError(error) };

  revalidateHealth();
  return { ok: true, message: "Steps logged" };
}

export async function createActivityRecordAction(
  raw: ActivityRecordInput,
): Promise<HealthActionResult> {
  const parsed = activityRecordSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Check activity fields.",
    };
  }

  const { supabase, user } = await requireUser();
  if (!user) return { ok: false, message: "Your session expired. Sign in again." };

  const d = parsed.data;
  const { error } = await supabase.from("health_records").insert({
    user_id: user.id,
    record_type: "activity",
    record_date: d.record_date,
    value: d.duration_minutes,
    unit: d.duration_minutes !== null ? "min" : "",
    activity_label: d.activity_label,
    notes: d.notes,
  });

  if (error) return { ok: false, message: mapError(error) };

  revalidateHealth();
  return { ok: true, message: "Activity logged" };
}

export async function deleteHealthRecordAction(
  recordId: string,
): Promise<HealthActionResult> {
  const { supabase, user } = await requireUser();
  if (!user) return { ok: false, message: "Your session expired. Sign in again." };

  const { error } = await supabase
    .from("health_records")
    .delete()
    .eq("id", recordId)
    .eq("user_id", user.id);

  if (error) return { ok: false, message: mapError(error) };

  revalidateHealth();
  return { ok: true, message: "Record deleted" };
}

export async function createBodyMeasurementAction(
  raw: BodyMeasurementInput,
): Promise<HealthActionResult> {
  const parsed = bodyMeasurementSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Check measurement fields.",
    };
  }

  const { supabase, user } = await requireUser();
  if (!user) return { ok: false, message: "Your session expired. Sign in again." };

  const d = parsed.data;
  const { error } = await supabase.from("body_measurements").insert({
    user_id: user.id,
    measurement_type: d.measurement_type,
    measured_date: d.measured_date,
    value: d.value,
    unit: d.unit,
    notes: d.notes,
  });

  if (error) return { ok: false, message: mapError(error) };

  revalidateHealth();
  return { ok: true, message: "Measurement logged" };
}

export async function deleteBodyMeasurementAction(
  measurementId: string,
): Promise<HealthActionResult> {
  const { supabase, user } = await requireUser();
  if (!user) return { ok: false, message: "Your session expired. Sign in again." };

  const { error } = await supabase
    .from("body_measurements")
    .delete()
    .eq("id", measurementId)
    .eq("user_id", user.id);

  if (error) return { ok: false, message: mapError(error) };

  revalidateHealth();
  return { ok: true, message: "Measurement deleted" };
}

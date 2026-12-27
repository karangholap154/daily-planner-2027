import "server-only";
import { createClient } from "@/lib/supabase/server";
import { getAuthenticatedUser } from "@/lib/dal/auth";
import type {
  BodyMeasurementRow,
  HealthRecordRow,
} from "@/lib/supabase/database.types";

export interface HealthPageData {
  records: HealthRecordRow[];
  measurements: BodyMeasurementRow[];
  loadError: string | null;
}

export async function getHealthData(): Promise<HealthPageData> {
  const user = await getAuthenticatedUser();
  const supabase = await createClient();

  const [recordsRes, measRes] = await Promise.all([
    supabase
      .from("health_records")
      .select(
        "id, user_id, record_type, record_date, value, unit, activity_label, notes, created_at, updated_at",
      )
      .eq("user_id", user.id)
      .order("record_date", { ascending: false })
      .order("created_at", { ascending: false }),
    supabase
      .from("body_measurements")
      .select(
        "id, user_id, measurement_type, measured_date, value, unit, notes, created_at, updated_at",
      )
      .eq("user_id", user.id)
      .order("measured_date", { ascending: false })
      .order("created_at", { ascending: false }),
  ]);

  const error = recordsRes.error ?? measRes.error;
  if (error) {
    return {
      records: [],
      measurements: [],
      loadError:
        error.code === "PGRST205" || error.code === "42P01"
          ? "Phase 8 tables have not been created yet. Run supabase/migrations/20261227000008_phase8_health.sql in your Supabase SQL Editor."
          : "We could not load your health records right now. Try again.",
    };
  }

  return {
    records: (recordsRes.data ?? []).map((r) => ({
      ...r,
      value: r.value === null ? null : Number(r.value),
    })),
    measurements: (measRes.data ?? []).map((m) => ({
      ...m,
      value: Number(m.value),
    })),
    loadError: null,
  };
}

"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { TechProficiency } from "@/lib/supabase/database.types";
import {
  learningTopicTitleSchema,
  technologyFormSchema,
  type TechnologyFormInput,
} from "@/lib/validation/learning";

export interface LearningActionResult {
  ok: boolean;
  message: string;
  id?: string;
}

function mapError(error: { code?: string; message?: string }): string {
  if (error.code === "PGRST205" || error.code === "42P01") {
    return "Run supabase/migrations/20261227000007_phase7_learning.sql in your Supabase SQL Editor first.";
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

function revalidateLearning() {
  revalidatePath("/learning");
  revalidatePath("/goals");
  revalidatePath("/dashboard");
}

export async function createTechnologyAction(
  raw: TechnologyFormInput,
): Promise<LearningActionResult> {
  const parsed = technologyFormSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Check technology fields.",
    };
  }

  const { supabase, user } = await requireUser();
  if (!user) return { ok: false, message: "Your session expired. Sign in again." };

  const d = parsed.data;
  const { data, error } = await supabase
    .from("technologies")
    .insert({
      user_id: user.id,
      name: d.name,
      category: d.category,
      proficiency: d.proficiency,
      status: d.status,
      notes: d.notes,
    })
    .select("id")
    .single();

  if (error || !data) {
    return {
      ok: false,
      message: mapError(error ?? { message: "Could not add technology." }),
    };
  }

  revalidateLearning();
  return { ok: true, id: data.id, message: "Technology added" };
}

export async function updateTechnologyAction(
  techId: string,
  raw: TechnologyFormInput,
): Promise<LearningActionResult> {
  const parsed = technologyFormSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Check technology fields.",
    };
  }

  const { supabase, user } = await requireUser();
  if (!user) return { ok: false, message: "Your session expired. Sign in again." };

  const d = parsed.data;
  const { error } = await supabase
    .from("technologies")
    .update({
      name: d.name,
      category: d.category,
      proficiency: d.proficiency,
      status: d.status,
      notes: d.notes,
    })
    .eq("id", techId)
    .eq("user_id", user.id);

  if (error) return { ok: false, message: mapError(error) };

  revalidateLearning();
  return { ok: true, id: techId, message: "Technology updated" };
}

export async function updateTechnologyProficiencyAction(
  techId: string,
  proficiency: TechProficiency,
): Promise<LearningActionResult> {
  const { supabase, user } = await requireUser();
  if (!user) return { ok: false, message: "Your session expired. Sign in again." };

  const { error } = await supabase
    .from("technologies")
    .update({ proficiency })
    .eq("id", techId)
    .eq("user_id", user.id);

  if (error) return { ok: false, message: mapError(error) };

  revalidateLearning();
  return { ok: true, message: "Proficiency updated" };
}

export async function deleteTechnologyAction(
  techId: string,
): Promise<LearningActionResult> {
  const { supabase, user } = await requireUser();
  if (!user) return { ok: false, message: "Your session expired. Sign in again." };

  const { error } = await supabase
    .from("technologies")
    .delete()
    .eq("id", techId)
    .eq("user_id", user.id);

  if (error) return { ok: false, message: mapError(error) };

  revalidateLearning();
  return { ok: true, message: "Technology deleted" };
}

export async function createLearningTopicAction(
  technologyId: string,
  rawTitle: string,
  sortOrder: number,
): Promise<LearningActionResult> {
  const parsed = learningTopicTitleSchema.safeParse(rawTitle);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Enter a topic name.",
    };
  }

  const { supabase, user } = await requireUser();
  if (!user) return { ok: false, message: "Your session expired. Sign in again." };

  const { data, error } = await supabase
    .from("learning_topics")
    .insert({
      user_id: user.id,
      technology_id: technologyId,
      title: parsed.data,
      sort_order: sortOrder,
    })
    .select("id")
    .single();

  if (error || !data) {
    return {
      ok: false,
      message: mapError(error ?? { message: "Could not add topic." }),
    };
  }

  revalidateLearning();
  return { ok: true, id: data.id, message: "Topic added" };
}

export async function toggleLearningTopicAction(
  topicId: string,
  technologyId: string,
  isCompleted: boolean,
): Promise<LearningActionResult> {
  const { supabase, user } = await requireUser();
  if (!user) return { ok: false, message: "Your session expired. Sign in again." };

  const nowIso = new Date().toISOString();
  const { error } = await supabase
    .from("learning_topics")
    .update({
      is_completed: isCompleted,
      completed_at: isCompleted ? nowIso : null,
    })
    .eq("id", topicId)
    .eq("user_id", user.id);

  if (error) return { ok: false, message: mapError(error) };

  await supabase.from("learning_topic_logs").insert({
    user_id: user.id,
    topic_id: topicId,
    technology_id: technologyId,
    status: isCompleted ? "completed" : "reopened",
    logged_at: nowIso,
  });

  revalidateLearning();
  return {
    ok: true,
    id: topicId,
    message: isCompleted ? "Topic completed" : "Topic reopened",
  };
}

export async function deleteLearningTopicAction(
  topicId: string,
): Promise<LearningActionResult> {
  const { supabase, user } = await requireUser();
  if (!user) return { ok: false, message: "Your session expired. Sign in again." };

  const { error } = await supabase
    .from("learning_topics")
    .delete()
    .eq("id", topicId)
    .eq("user_id", user.id);

  if (error) return { ok: false, message: mapError(error) };

  revalidateLearning();
  return { ok: true, message: "Topic removed" };
}

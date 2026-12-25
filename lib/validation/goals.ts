import { z } from "zod";

const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;

const optionalDateSchema = z
  .string()
  .trim()
  .transform((v) => (v === "" ? null : v))
  .refine((v) => v === null || isoDateRegex.test(v), {
    message: "Use a valid date (YYYY-MM-DD).",
  });

export const GOAL_CATEGORIES = [
  "Career",
  "Financial independence",
  "Fitness and health",
  "Learning",
  "Personal projects",
  "Personal development",
  "Other",
] as const;

export const goalFormSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "Enter a goal title.")
      .max(200, "Keep the title under 200 characters."),
    description: z.string().trim().max(4000).default(""),
    category: z.string().trim().min(1).max(60).default("Personal development"),
    start_date: optionalDateSchema.default(null),
    target_date: optionalDateSchema.default(null),
    status: z
      .enum(["not_started", "in_progress", "completed", "paused", "abandoned"])
      .default("in_progress"),
    progress_mode: z.enum(["manual", "milestones"]).default("milestones"),
    manual_progress: z.coerce.number().int().min(0).max(100).default(0),
  })
  .refine(
    (d) => !d.start_date || !d.target_date || d.target_date >= d.start_date,
    {
      message: "Target date must be on or after the start date.",
      path: ["target_date"],
    },
  );

export type GoalFormInput = z.input<typeof goalFormSchema>;

export const milestoneFormSchema = z.object({
  goal_id: z.string().uuid(),
  title: z
    .string()
    .trim()
    .min(1, "Enter a milestone title.")
    .max(200, "Keep the title under 200 characters."),
  target_date: optionalDateSchema.default(null),
});

export const goalLinkSchema = z.object({
  goal_id: z.string().uuid(),
  entity_type: z.enum(["task", "habit", "learning_technology"]),
  entity_id: z.string().uuid(),
});

import { z } from "zod";

const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;
const timeRegex = /^\d{2}:\d{2}(:\d{2})?$/;

const optionalDateSchema = z
  .string()
  .trim()
  .transform((v) => (v === "" ? null : v))
  .refine((v) => v === null || isoDateRegex.test(v), {
    message: "Use a valid date (YYYY-MM-DD).",
  });

const optionalTimeSchema = z
  .string()
  .trim()
  .transform((v) => (v === "" ? null : v.slice(0, 5)))
  .refine((v) => v === null || timeRegex.test(v), {
    message: "Use 24-hour time (HH:MM).",
  });

export const TASK_CATEGORIES = [
  "Personal",
  "Work",
  "Career",
  "Finance",
  "Learning",
  "Health",
  "Admin",
] as const;

export const recurrenceSchema = z
  .object({
    frequency: z.enum(["daily", "weekly", "monthly"]),
    interval_count: z.coerce
      .number()
      .int()
      .min(1, "Repeat interval must be at least 1.")
      .max(365, "Repeat interval cannot exceed 365."),
    weekdays: z
      .array(z.number().int().min(1).max(7))
      .nullable()
      .optional(),
    start_date: z.string().regex(isoDateRegex, "Choose a start date."),
    end_date: optionalDateSchema.optional(),
  })
  .refine(
    (data) =>
      !data.end_date || data.end_date >= data.start_date,
    {
      message: "End date must be on or after the start date.",
      path: ["end_date"],
    },
  );

export const taskFormSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "Enter a task title.")
      .max(200, "Keep the title under 200 characters."),
    description: z.string().trim().max(4000).default(""),
    category: z
      .string()
      .trim()
      .min(1, "Choose a category.")
      .max(60)
      .default("Personal"),
    priority: z.enum(["low", "medium", "high", "urgent"]).default("medium"),
    status: z
      .enum(["not_started", "in_progress", "completed", "cancelled"])
      .default("not_started"),
    start_date: optionalDateSchema.default(null),
    due_date: optionalDateSchema.default(null),
    start_time: optionalTimeSchema.default(null),
    end_time: optionalTimeSchema.default(null),
    recurrence: recurrenceSchema.nullable().optional(),
  })
  .refine(
    (data) =>
      !data.start_date || !data.due_date || data.due_date >= data.start_date,
    {
      message: "Due date must be on or after the start date.",
      path: ["due_date"],
    },
  )
  .refine(
    (data) =>
      (data.start_time === null && data.end_time === null) ||
      (data.start_time !== null && data.end_time !== null),
    {
      message: "Provide both start and end times, or leave both blank.",
      path: ["end_time"],
    },
  )
  .refine(
    (data) =>
      data.start_time === null ||
      data.end_time === null ||
      data.end_time > data.start_time,
    {
      message: "End time must be after the start time.",
      path: ["end_time"],
    },
  );

export type TaskFormInput = z.input<typeof taskFormSchema>;
export type TaskFormData = z.output<typeof taskFormSchema>;

export const subtaskTitleSchema = z
  .string()
  .trim()
  .min(1, "Enter a subtask title.")
  .max(200, "Keep the subtask under 200 characters.");

export const occurrenceUpdateSchema = z.object({
  task_id: z.string().uuid(),
  occurrence_date: z.string().regex(isoDateRegex),
  status: z.enum(["not_started", "in_progress", "completed", "cancelled"]),
  override_title: z
    .string()
    .trim()
    .max(200)
    .nullable()
    .optional(),
  override_notes: z.string().trim().max(2000).nullable().optional(),
});

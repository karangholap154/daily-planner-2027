import { z } from "zod";

const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;

const optionalDateSchema = z
  .string()
  .trim()
  .transform((v) => (v === "" ? null : v))
  .refine((v) => v === null || isoDateRegex.test(v), {
    message: "Use a valid date (YYYY-MM-DD).",
  });

export const HABIT_CATEGORIES = [
  "Health",
  "Learning",
  "Routine",
  "Finance",
  "Career",
  "Personal",
] as const;

export const habitFormSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Enter a habit name.")
      .max(160, "Keep the habit name under 160 characters."),
    description: z.string().trim().max(2000).default(""),
    category: z.string().trim().min(1).max(60).default("Personal"),
    frequency: z.enum(["daily", "weekdays"]).default("daily"),
    weekdays: z
      .array(z.number().int().min(1).max(7))
      .nullable()
      .optional(),
    start_date: z.string().regex(isoDateRegex, "Choose a start date."),
    end_date: optionalDateSchema.default(null),
  })
  .refine(
    (d) =>
      d.frequency === "daily" ||
      (Array.isArray(d.weekdays) && d.weekdays.length > 0),
    {
      message: "Select at least one weekday.",
      path: ["weekdays"],
    },
  )
  .refine((d) => !d.end_date || d.end_date >= d.start_date, {
    message: "End date must be on or after the start date.",
    path: ["end_date"],
  });

export type HabitFormInput = z.input<typeof habitFormSchema>;

export const habitLogSchema = z.object({
  habit_id: z.string().uuid(),
  log_date: z.string().regex(isoDateRegex),
  status: z.enum(["completed", "skipped"]).nullable(),
});

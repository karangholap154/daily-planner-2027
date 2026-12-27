import { z } from "zod";

const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;

export const SUGGESTED_MEASUREMENT_TYPES = [
  "Waist",
  "Chest",
  "Hips",
  "Shoulders",
  "Neck",
  "Arms",
  "Thighs",
] as const;

export const weightRecordSchema = z.object({
  record_date: z.string().regex(isoDateRegex, "Choose a valid date."),
  value: z.coerce
    .number()
    .finite("Enter a valid weight.")
    .positive("Weight must be greater than zero.")
    .max(500, "Check the weight value."),
  unit: z.enum(["kg", "lb"]).default("kg"),
  notes: z.string().trim().max(1000).default(""),
});

export type WeightRecordInput = z.input<typeof weightRecordSchema>;

export const stepsRecordSchema = z.object({
  record_date: z.string().regex(isoDateRegex, "Choose a valid date."),
  value: z.coerce
    .number()
    .int("Steps must be a whole number.")
    .positive("Steps must be greater than zero.")
    .max(200_000, "Check the step count."),
  notes: z.string().trim().max(1000).default(""),
});

export type StepsRecordInput = z.input<typeof stepsRecordSchema>;

export const activityRecordSchema = z.object({
  record_date: z.string().regex(isoDateRegex, "Choose a valid date."),
  activity_label: z
    .string()
    .trim()
    .min(1, "Enter an activity description.")
    .max(120, "Keep the activity under 120 characters."),
  duration_minutes: z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .transform((v) => {
      if (v === null || v === undefined || v === "") return null;
      const n = Number(v);
      return Number.isFinite(n) ? n : NaN;
    })
    .refine((v) => v === null || (Number.isFinite(v) && v > 0 && v <= 1440), {
      message: "Duration must be between 1 and 1440 minutes.",
    })
    .default(null),
  notes: z.string().trim().max(1000).default(""),
});

export type ActivityRecordInput = z.input<typeof activityRecordSchema>;

export const bodyMeasurementSchema = z.object({
  measurement_type: z
    .string()
    .trim()
    .min(1, "Enter a measurement type.")
    .max(80, "Keep the type under 80 characters."),
  measured_date: z.string().regex(isoDateRegex, "Choose a valid date."),
  value: z.coerce
    .number()
    .finite("Enter a valid value.")
    .positive("Measurement must be greater than zero.")
    .max(1000, "Check the measurement value."),
  unit: z.enum(["cm", "in"]).default("cm"),
  notes: z.string().trim().max(1000).default(""),
});

export type BodyMeasurementInput = z.input<typeof bodyMeasurementSchema>;

import { z } from "zod";

const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;
const timeRegex = /^\d{2}:\d{2}(:\d{2})?$/;

const optionalTimeSchema = z
  .string()
  .trim()
  .transform((v) => (v === "" ? null : v.slice(0, 5)))
  .refine((v) => v === null || timeRegex.test(v), {
    message: "Use 24-hour time (HH:MM).",
  });

export const calendarEventSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "Enter an event title.")
      .max(200, "Keep the title under 200 characters."),
    description: z.string().trim().max(4000).default(""),
    start_date: z.string().regex(isoDateRegex, "Choose a start date."),
    end_date: z.string().regex(isoDateRegex, "Choose an end date."),
    is_all_day: z.boolean().default(false),
    start_time: optionalTimeSchema.default(null),
    end_time: optionalTimeSchema.default(null),
  })
  .refine((d) => d.end_date >= d.start_date, {
    message: "End date must be on or after the start date.",
    path: ["end_date"],
  })
  .refine(
    (d) =>
      d.is_all_day || (d.start_time !== null && d.end_time !== null),
    {
      message: "Set start and end times, or mark the event as all day.",
      path: ["start_time"],
    },
  )
  .refine(
    (d) =>
      d.is_all_day ||
      d.end_date > d.start_date ||
      (d.start_time !== null &&
        d.end_time !== null &&
        d.end_time > d.start_time),
    {
      message: "End time must be after the start time.",
      path: ["end_time"],
    },
  );

export type CalendarEventInput = z.input<typeof calendarEventSchema>;

export const timeBlockSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "Enter a block title.")
      .max(200, "Keep the title under 200 characters."),
    block_date: z.string().regex(isoDateRegex, "Choose a date."),
    start_time: z
      .string()
      .trim()
      .transform((v) => v.slice(0, 5))
      .refine((v) => timeRegex.test(v), "Choose a valid start time."),
    end_time: z
      .string()
      .trim()
      .transform((v) => v.slice(0, 5))
      .refine((v) => timeRegex.test(v), "Choose a valid end time."),
    task_id: z
      .string()
      .trim()
      .transform((v) => (v === "" ? null : v))
      .refine(
        (v) =>
          v === null ||
          /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v),
        { message: "Select a valid linked task." },
      )
      .default(null),
    notes: z.string().trim().max(2000).default(""),
  })
  .refine((d) => d.end_time > d.start_time, {
    message: "End time must be after the start time.",
    path: ["end_time"],
  });

export type TimeBlockInput = z.input<typeof timeBlockSchema>;

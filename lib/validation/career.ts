import { z } from "zod";

const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;

const optionalDateSchema = z
  .string()
  .trim()
  .transform((v) => (v === "" ? null : v))
  .refine((v) => v === null || isoDateRegex.test(v), {
    message: "Use a valid date (YYYY-MM-DD).",
  });

const optionalMoneySchema = z
  .union([z.string(), z.number(), z.null(), z.undefined()])
  .transform((v) => {
    if (v === null || v === undefined || v === "") return null;
    const n = Number(v);
    return Number.isFinite(n) ? n : NaN;
  })
  .refine((v) => v === null || (Number.isFinite(v) && v >= 0), {
    message: "Enter a valid non-negative amount.",
  });

export const EMPLOYMENT_TYPES = [
  "Full-time",
  "Part-time",
  "Contract",
  "Freelance",
  "Internship",
] as const;

export const employmentFormSchema = z
  .object({
    company: z
      .string()
      .trim()
      .min(1, "Enter a company name.")
      .max(160, "Keep company name under 160 characters."),
    job_title: z
      .string()
      .trim()
      .min(1, "Enter a job title.")
      .max(160, "Keep job title under 160 characters."),
    employment_type: z.string().trim().min(1).max(60).default("Full-time"),
    start_date: z.string().regex(isoDateRegex, "Choose a start date."),
    end_date: optionalDateSchema.default(null),
    is_current: z.boolean().default(false),
    location_mode: z.string().trim().max(120).default(""),
    notes: z.string().trim().max(4000).default(""),
  })
  .refine((d) => !d.end_date || d.end_date >= d.start_date, {
    message: "End date must be on or after the start date.",
    path: ["end_date"],
  });

export type EmploymentFormInput = z.input<typeof employmentFormSchema>;

export const appraisalFormSchema = z.object({
  employment_id: z.string().uuid("Select an employment record."),
  effective_date: z.string().regex(isoDateRegex, "Choose an effective date."),
  previous_compensation: optionalMoneySchema.default(null),
  new_compensation: z.coerce
    .number()
    .finite("Enter a valid compensation amount.")
    .min(0, "Compensation cannot be negative.")
    .max(999_999_999_999),
  monthly_take_home: optionalMoneySchema.default(null),
  notes: z.string().trim().max(4000).default(""),
});

export type AppraisalFormInput = z.input<typeof appraisalFormSchema>;

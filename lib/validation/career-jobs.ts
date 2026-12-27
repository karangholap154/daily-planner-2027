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

const optionalUrlSchema = z
  .string()
  .trim()
  .max(500, "Keep the URL under 500 characters.")
  .refine(
    (v) => {
      if (v === "") return true;
      try {
        const parsed = new URL(v);
        return parsed.protocol === "https:" || parsed.protocol === "http:";
      } catch {
        return false;
      }
    },
    { message: "Use a valid http:// or https:// job URL." },
  )
  .default("");

export const JOB_STATUS_OPTIONS = [
  { value: "interested", label: "Interested" },
  { value: "preparing", label: "Preparing" },
  { value: "applied", label: "Applied" },
  { value: "assessment", label: "Assessment" },
  { value: "interview", label: "Interview" },
  { value: "offer", label: "Offer" },
  { value: "rejected", label: "Rejected" },
  { value: "withdrawn", label: "Withdrawn" },
] as const;

export const jobApplicationSchema = z.object({
  company: z
    .string()
    .trim()
    .min(1, "Enter a company name.")
    .max(160, "Keep company name under 160 characters."),
  role_title: z
    .string()
    .trim()
    .min(1, "Enter a role title.")
    .max(160, "Keep role title under 160 characters."),
  job_url: optionalUrlSchema,
  date_applied: optionalDateSchema.default(null),
  status: z
    .enum([
      "interested",
      "preparing",
      "applied",
      "assessment",
      "interview",
      "offer",
      "rejected",
      "withdrawn",
    ])
    .default("interested"),
  expected_compensation: optionalMoneySchema.default(null),
  location_mode: z.string().trim().max(120).default(""),
  next_follow_up_date: optionalDateSchema.default(null),
  notes: z.string().trim().max(4000).default(""),
});

export type JobApplicationInput = z.input<typeof jobApplicationSchema>;

export const interviewFormSchema = z.object({
  application_id: z.string().uuid(),
  round_name: z
    .string()
    .trim()
    .min(1, "Enter the interview round or type.")
    .max(120, "Keep the round name under 120 characters."),
  scheduled_at: z
    .string()
    .trim()
    .transform((v) => (v === "" ? null : v))
    .nullable()
    .default(null),
  status: z.enum(["scheduled", "completed", "cancelled"]).default("scheduled"),
  outcome: z
    .enum(["pending", "passed", "rejected", "on_hold"])
    .default("pending"),
  topics_notes: z.string().trim().max(4000).default(""),
  feedback: z.string().trim().max(4000).default(""),
});

export type InterviewFormInput = z.input<typeof interviewFormSchema>;

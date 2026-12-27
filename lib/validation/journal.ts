import { z } from "zod";

const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;

export const MOOD_OPTIONS = [
  { value: "great", label: "Great" },
  { value: "good", label: "Good" },
  { value: "okay", label: "Okay" },
  { value: "low", label: "Low" },
  { value: "rough", label: "Rough" },
] as const;

export const journalEntrySchema = z
  .object({
    entry_date: z.string().regex(isoDateRegex, "Choose a valid date."),
    mood: z
      .enum(["great", "good", "okay", "low", "rough"])
      .nullable()
      .default(null),
    reflection_text: z.string().trim().max(12000).default(""),
    accomplishments: z.string().trim().max(4000).default(""),
    improvement: z.string().trim().max(4000).default(""),
    gratitude: z.string().trim().max(4000).default(""),
  })
  .refine(
    (d) =>
      d.mood !== null ||
      d.reflection_text.length > 0 ||
      d.accomplishments.length > 0 ||
      d.improvement.length > 0 ||
      d.gratitude.length > 0,
    {
      message: "Select a mood or write at least one reflection note before saving.",
    },
  );

export type JournalEntryInput = z.input<typeof journalEntrySchema>;

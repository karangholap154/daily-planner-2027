import { z } from "zod";

export const TECH_CATEGORIES = [
  "Programming",
  "Backend",
  "Frontend",
  "Databases",
  "Cloud & DevOps",
  "System Design",
  "Data & AI",
  "Other",
] as const;

export const PROFICIENCY_OPTIONS = [
  { value: "beginner", label: "Beginner" },
  { value: "intermediate", label: "Intermediate" },
  { value: "advanced", label: "Advanced" },
  { value: "expert", label: "Expert" },
] as const;

export const technologyFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Enter a technology or skill name.")
    .max(120, "Keep the name under 120 characters."),
  category: z.string().trim().min(1).max(60).default("Programming"),
  proficiency: z
    .enum(["beginner", "intermediate", "advanced", "expert"])
    .default("beginner"),
  status: z.enum(["active", "paused", "completed"]).default("active"),
  notes: z.string().trim().max(4000).default(""),
});

export type TechnologyFormInput = z.input<typeof technologyFormSchema>;

export const learningTopicTitleSchema = z
  .string()
  .trim()
  .min(1, "Enter a topic name.")
  .max(200, "Keep the topic under 200 characters.");

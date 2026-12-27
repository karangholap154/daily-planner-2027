import { z } from "zod";

export const fiAssumptionsSchema = z
  .object({
    current_age: z.coerce
      .number()
      .int()
      .min(18, "Current age must be at least 18.")
      .max(90, "Current age must be 90 or less."),
    target_fi_age: z.coerce
      .number()
      .int()
      .min(19, "Target FI age must be at least 19.")
      .max(100, "Target FI age must be 100 or less."),
    monthly_expenses: z.coerce
      .number()
      .finite()
      .min(0, "Monthly expenses cannot be negative.")
      .max(99_999_999_999),
    annual_inflation_pct: z.coerce
      .number()
      .finite()
      .min(0, "Inflation must be between 0% and 30%.")
      .max(30, "Inflation must be between 0% and 30%."),
    current_corpus: z.coerce
      .number()
      .finite()
      .min(0, "Current corpus cannot be negative.")
      .max(999_999_999_999),
    monthly_contribution: z.coerce
      .number()
      .finite()
      .min(0, "Monthly contribution cannot be negative.")
      .max(99_999_999_999),
    annual_return_pct: z.coerce
      .number()
      .finite()
      .min(0, "Expected return must be between 0% and 30%.")
      .max(30, "Expected return must be between 0% and 30%."),
    withdrawal_rate_pct: z.coerce
      .number()
      .finite()
      .min(1, "Withdrawal rate must be between 1% and 15%.")
      .max(15, "Withdrawal rate must be between 1% and 15%."),
  })
  .refine((d) => d.target_fi_age > d.current_age, {
    message: "Target FI age must be greater than current age.",
    path: ["target_fi_age"],
  });

export type FiAssumptionsInput = z.infer<typeof fiAssumptionsSchema>;

export const fiSnapshotLabelSchema = z
  .string()
  .trim()
  .min(1, "Enter a label for this snapshot.")
  .max(120, "Keep the label under 120 characters.");

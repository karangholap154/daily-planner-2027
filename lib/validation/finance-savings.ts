import { z } from "zod";

const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;

const optionalDateSchema = z
  .string()
  .trim()
  .transform((v) => (v === "" ? null : v))
  .refine((v) => v === null || isoDateRegex.test(v), {
    message: "Use a valid date (YYYY-MM-DD).",
  });

export const emergencyFundSchema = z.object({
  target_amount: z.coerce
    .number()
    .finite("Enter a valid target amount.")
    .min(0, "Target amount cannot be negative.")
    .max(999_999_999_999, "Amount is too large."),
  opening_balance: z.coerce
    .number()
    .finite("Enter a valid opening balance.")
    .min(0, "Opening balance cannot be negative.")
    .max(999_999_999_999, "Amount is too large."),
  notes: z.string().trim().max(2000).default(""),
});

export type EmergencyFundInput = z.input<typeof emergencyFundSchema>;

export const savingsGoalSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Enter a savings goal name.")
    .max(160, "Keep the name under 160 characters."),
  target_amount: z.coerce
    .number()
    .finite("Enter a valid target amount.")
    .positive("Target amount must be greater than zero.")
    .max(999_999_999_999, "Amount is too large."),
  opening_balance: z.coerce
    .number()
    .finite("Enter a valid opening balance.")
    .min(0, "Opening balance cannot be negative.")
    .max(999_999_999_999, "Amount is too large.")
    .default(0),
  target_date: optionalDateSchema.default(null),
  notes: z.string().trim().max(2000).default(""),
  status: z.enum(["active", "completed", "paused"]).default("active"),
});

export type SavingsGoalInput = z.input<typeof savingsGoalSchema>;

export const savingsContributionSchema = z
  .object({
    target_type: z.enum(["savings_goal", "emergency_fund"]),
    savings_goal_id: z
      .string()
      .trim()
      .transform((v) => (v === "" ? null : v))
      .nullable()
      .default(null),
    direction: z.enum(["deposit", "withdrawal"]).default("deposit"),
    amount: z.coerce
      .number()
      .finite("Enter a valid amount.")
      .positive("Amount must be greater than zero.")
      .max(999_999_999_999, "Amount is too large."),
    contribution_date: z.string().regex(isoDateRegex, "Choose a valid date."),
    notes: z.string().trim().max(1000).default(""),
  })
  .refine(
    (d) =>
      (d.target_type === "savings_goal" && Boolean(d.savings_goal_id)) ||
      (d.target_type === "emergency_fund" && d.savings_goal_id === null),
    {
      message: "Choose a valid savings goal target.",
      path: ["savings_goal_id"],
    },
  );

export type SavingsContributionInput = z.input<typeof savingsContributionSchema>;

export const financialSnapshotSchema = z.object({
  snapshot_date: z.string().regex(isoDateRegex, "Choose a valid date."),
  cash_savings: z.coerce
    .number()
    .finite("Enter a valid cash savings amount.")
    .min(0, "Cash savings cannot be negative.")
    .max(999_999_999_999, "Amount is too large."),
  investments: z.coerce
    .number()
    .finite("Enter a valid investments amount.")
    .min(0, "Investments cannot be negative.")
    .max(999_999_999_999, "Amount is too large."),
  notes: z.string().trim().max(2000).default(""),
});

export type FinancialSnapshotInput = z.input<typeof financialSnapshotSchema>;

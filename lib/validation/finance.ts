import { z } from "zod";

const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;
const monthStartRegex = /^\d{4}-\d{2}-01$/;

export const DEFAULT_EXPENSE_CATEGORIES = [
  "Food",
  "Transport",
  "Shopping",
  "Bills",
  "Health",
  "Education",
  "Entertainment",
  "Personal",
  "Other",
] as const;

export const incomeFormSchema = z.object({
  amount: z.coerce
    .number()
    .finite("Enter a valid amount.")
    .positive("Amount must be greater than zero.")
    .max(999_999_999_999, "Amount is too large."),
  received_date: z.string().regex(isoDateRegex, "Choose a valid date."),
  source: z
    .string()
    .trim()
    .min(1, "Enter an income source.")
    .max(120, "Keep the source under 120 characters."),
  notes: z.string().trim().max(2000).default(""),
  is_recurring: z.boolean().default(false),
});

export type IncomeFormInput = z.input<typeof incomeFormSchema>;

export const expenseCategorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Enter a category name.")
    .max(60, "Keep the category name under 60 characters."),
});

export const expenseFormSchema = z.object({
  amount: z.coerce
    .number()
    .finite("Enter a valid amount.")
    .positive("Amount must be greater than zero.")
    .max(999_999_999_999, "Amount is too large."),
  expense_date: z.string().regex(isoDateRegex, "Choose a valid date."),
  category_id: z.string().uuid("Choose a category."),
  description: z
    .string()
    .trim()
    .min(1, "Enter a description.")
    .max(200, "Keep the description under 200 characters."),
  notes: z.string().trim().max(2000).default(""),
});

export type ExpenseFormInput = z.input<typeof expenseFormSchema>;

export const budgetUpsertSchema = z.object({
  month_start: z
    .string()
    .regex(monthStartRegex, "Month must start on the 1st day (YYYY-MM-01)."),
  category_id: z
    .string()
    .trim()
    .transform((v) => (v === "" ? null : v))
    .refine(
      (v) =>
        v === null ||
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v),
      { message: "Select a valid category." },
    )
    .default(null),
  amount: z.coerce
    .number()
    .finite("Enter a valid budget amount.")
    .min(0, "Budget cannot be negative.")
    .max(999_999_999_999, "Amount is too large."),
});

export type BudgetUpsertInput = z.input<typeof budgetUpsertSchema>;

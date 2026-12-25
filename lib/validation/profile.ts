import { z } from "zod";

export const profileUpdateSchema = z.object({
  display_name: z
    .string()
    .trim()
    .min(1, "Enter a display name.")
    .max(80, "Keep your display name under 80 characters."),
  timezone: z
    .string()
    .trim()
    .min(1, "Choose a timezone.")
    .refine(
      (tz) => {
        try {
          Intl.DateTimeFormat(undefined, { timeZone: tz });
          return true;
        } catch {
          return false;
        }
      },
      { message: "Enter a valid IANA timezone, such as Asia/Kolkata." },
    ),
  week_start: z.enum(["monday", "sunday"], {
    message: "Choose Monday or Sunday as your week start.",
  }),
  currency: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{3}$/, "Use a 3-letter currency code such as INR."),
  date_format: z.enum(["DD MMM YYYY", "YYYY-MM-DD", "MM/DD/YYYY"], {
    message: "Choose a supported date format.",
  }),
  theme_preference: z.enum(["light", "dark", "system"], {
    message: "Choose Light, Dark, or System.",
  }),
});

export type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>;

export const signInSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(1, "Enter your password."),
});

export type SignInInput = z.infer<typeof signInSchema>;

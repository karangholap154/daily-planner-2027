"use client";

import { useState, type FormEvent } from "react";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import { Button, FormField, Input, Select } from "@/components/daymark";
import {
  COMMON_CURRENCIES,
  COMMON_TIMEZONES,
  type DateFormatOption,
  type ThemePreference,
  type WeekStart,
} from "@/lib/constants";
import { updateProfileAction } from "@/lib/actions/profile";
import type { ProfileUpdateInput } from "@/lib/validation/profile";

export function ProfileForm({
  initialValues,
  migrationWarning,
}: {
  initialValues: ProfileUpdateInput;
  migrationWarning: string | null;
}) {
  const { setTheme } = useTheme();
  const [values, setValues] = useState<ProfileUpdateInput>(initialValues);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(migrationWarning);
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<keyof ProfileUpdateInput, string>>
  >({});

  const timezoneOptions = COMMON_TIMEZONES.includes(
    values.timezone as (typeof COMMON_TIMEZONES)[number],
  )
    ? COMMON_TIMEZONES
    : [values.timezone, ...COMMON_TIMEZONES];

  const currencyOptions = COMMON_CURRENCIES.some(
    (c) => c.code === values.currency,
  )
    ? COMMON_CURRENCIES
    : [{ code: values.currency, label: values.currency }, ...COMMON_CURRENCIES];

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setFieldErrors({});

    try {
      const result = await updateProfileAction(values);

      if (!result.ok) {
        setError(result.message);
        if (result.fieldErrors) {
          setFieldErrors(result.fieldErrors);
        }
        return;
      }

      setTheme(values.theme_preference);
      toast.success(result.message);
    } catch {
      setError("Could not save preferences right now. Try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
      {error && (
        <div
          role="alert"
          className="rounded-[12px] border border-destructive bg-card px-3.5 py-2.5 text-[13px] leading-[1.45] text-destructive"
        >
          {error}
        </div>
      )}

      <FormField
        id="display_name"
        label="Display name"
        help="Used in your daily dashboard greeting."
        error={fieldErrors.display_name}
      >
        <Input
          id="display_name"
          name="display_name"
          type="text"
          autoComplete="name"
          required
          value={values.display_name}
          onChange={(event) =>
            setValues((prev) => ({ ...prev, display_name: event.target.value }))
          }
          aria-invalid={Boolean(fieldErrors.display_name)}
        />
      </FormField>

      <div className="grid grid-cols-1 gap-4 min-[640px]:grid-cols-2">
        <FormField
          id="currency"
          label="Currency"
          help="Default is INR (₹)."
          error={fieldErrors.currency}
        >
          <Select
            id="currency"
            name="currency"
            value={values.currency}
            onChange={(event) =>
              setValues((prev) => ({ ...prev, currency: event.target.value }))
            }
          >
            {currencyOptions.map((item) => (
              <option key={item.code} value={item.code}>
                {item.label}
              </option>
            ))}
          </Select>
        </FormField>

        <FormField
          id="week_start"
          label="Week starts on"
          help="Used by calendars and weekly reviews."
          error={fieldErrors.week_start}
        >
          <Select
            id="week_start"
            name="week_start"
            value={values.week_start}
            onChange={(event) =>
              setValues((prev) => ({
                ...prev,
                week_start: event.target.value as WeekStart,
              }))
            }
          >
            <option value="monday">Monday</option>
            <option value="sunday">Sunday</option>
          </Select>
        </FormField>
      </div>

      <div className="grid grid-cols-1 gap-4 min-[640px]:grid-cols-2">
        <FormField
          id="timezone"
          label="Timezone"
          error={fieldErrors.timezone}
        >
          <Select
            id="timezone"
            name="timezone"
            value={values.timezone}
            onChange={(event) =>
              setValues((prev) => ({ ...prev, timezone: event.target.value }))
            }
          >
            {timezoneOptions.map((tz) => (
              <option key={tz} value={tz}>
                {tz}
              </option>
            ))}
          </Select>
        </FormField>

        <FormField
          id="date_format"
          label="Date format"
          error={fieldErrors.date_format}
        >
          <Select
            id="date_format"
            name="date_format"
            value={values.date_format}
            onChange={(event) =>
              setValues((prev) => ({
                ...prev,
                date_format: event.target.value as DateFormatOption,
              }))
            }
          >
            <option value="DD MMM YYYY">25 Dec 2026</option>
            <option value="YYYY-MM-DD">2026-12-25</option>
            <option value="MM/DD/YYYY">12/25/2026</option>
          </Select>
        </FormField>
      </div>

      <FormField
        id="theme_preference"
        label="Appearance"
        help="Applies immediately across light, dark, or system preference."
        error={fieldErrors.theme_preference}
      >
        <Select
          id="theme_preference"
          name="theme_preference"
          value={values.theme_preference}
          onChange={(event) =>
            setValues((prev) => ({
              ...prev,
              theme_preference: event.target.value as ThemePreference,
            }))
          }
        >
          <option value="system">System</option>
          <option value="light">Light</option>
          <option value="dark">Dark</option>
        </Select>
      </FormField>

      <div className="pt-1">
        <Button type="submit" disabled={saving}>
          {saving ? "Saving..." : "Save preferences"}
        </Button>
      </div>
    </form>
  );
}

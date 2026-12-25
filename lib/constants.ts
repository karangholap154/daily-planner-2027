export const DEFAULT_LOCALE = "en-IN";
export const DEFAULT_CURRENCY = "INR";
export const DEFAULT_TIMEZONE = "Asia/Kolkata";
export const DEFAULT_WEEK_START = "monday" as const;
export const DEFAULT_DATE_FORMAT = "DD MMM YYYY" as const;

export type WeekStart = "monday" | "sunday";
export type ThemePreference = "light" | "dark" | "system";
export type DateFormatOption = "DD MMM YYYY" | "YYYY-MM-DD" | "MM/DD/YYYY";

export interface NavItem {
  label: string;
  href: string;
  icon:
    | "layout-dashboard"
    | "calendar-days"
    | "check-square"
    | "repeat"
    | "target"
    | "wallet"
    | "briefcase"
    | "book-open"
    | "activity"
    | "notebook-pen"
    | "chart-column"
    | "settings";
  mobileLabel?: string;
}

export const PRIMARY_NAV_ITEMS: readonly NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: "layout-dashboard", mobileLabel: "Today" },
  { label: "Calendar", href: "/calendar", icon: "calendar-days" },
  { label: "Tasks", href: "/tasks", icon: "check-square" },
  { label: "Habits", href: "/habits", icon: "repeat" },
  { label: "Goals", href: "/goals", icon: "target" },
  { label: "Finance", href: "/finance", icon: "wallet" },
  { label: "Career", href: "/career", icon: "briefcase" },
  { label: "Learning", href: "/learning", icon: "book-open" },
  { label: "Health", href: "/health", icon: "activity" },
  { label: "Journal", href: "/journal", icon: "notebook-pen" },
  { label: "Weekly review", href: "/weekly-review", icon: "chart-column" },
] as const;

export const SETTINGS_NAV_ITEM: NavItem = {
  label: "Settings",
  href: "/settings",
  icon: "settings",
};

export const MOBILE_MORE_ITEMS: readonly NavItem[] = [
  ...PRIMARY_NAV_ITEMS.filter(
    (item) => !["/dashboard", "/calendar", "/tasks"].includes(item.href),
  ),
  SETTINGS_NAV_ITEM,
];

export const COMMON_CURRENCIES = [
  { code: "INR", label: "INR (₹)" },
  { code: "USD", label: "USD ($)" },
  { code: "EUR", label: "EUR (€)" },
  { code: "GBP", label: "GBP (£)" },
] as const;

export const COMMON_TIMEZONES = [
  "Asia/Kolkata",
  "UTC",
  "America/New_York",
  "America/Los_Angeles",
  "Europe/London",
  "Europe/Berlin",
  "Asia/Singapore",
  "Asia/Tokyo",
  "Australia/Sydney",
] as const;

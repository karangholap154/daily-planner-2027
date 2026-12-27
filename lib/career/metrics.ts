import type {
  AppraisalRow,
  EmploymentRow,
} from "@/lib/supabase/database.types";
import { parseIsoDateUtc } from "@/lib/planning/rules";

export function calculateCompensationChangePct(
  previous: number | null,
  next: number,
): number | null {
  if (previous === null || previous <= 0) return null;
  return Math.round(((next - previous) / previous) * 1000) / 10;
}

export function formatTenureLabel(
  startIso: string,
  endIso: string | null,
  todayIso: string,
): string {
  const start = parseIsoDateUtc(startIso);
  const end = parseIsoDateUtc(endIso ?? todayIso);

  let months =
    (end.getUTCFullYear() - start.getUTCFullYear()) * 12 +
    (end.getUTCMonth() - start.getUTCMonth());
  if (end.getUTCDate() < start.getUTCDate()) months -= 1;
  months = Math.max(0, months);

  const years = Math.floor(months / 12);
  const remMonths = months % 12;

  if (years === 0 && remMonths === 0) return "< 1 mo";
  if (years === 0) return `${remMonths} mo`;
  if (remMonths === 0) return `${years} yr`;
  return `${years} yr ${remMonths} mo`;
}

export function buildSalaryProgressionSeries(
  appraisals: Pick<AppraisalRow, "effective_date" | "new_compensation" | "employment_id">[],
  employments: Pick<EmploymentRow, "id" | "company">[],
): Array<{ date: string; label: string; compensation: number; company: string }> {
  const companyMap = new Map(employments.map((e) => [e.id, e.company]));
  return [...appraisals]
    .sort((a, b) => a.effective_date.localeCompare(b.effective_date))
    .map((row) => ({
      date: row.effective_date,
      label: new Intl.DateTimeFormat("en-GB", {
        timeZone: "UTC",
        month: "short",
        year: "2-digit",
      }).format(parseIsoDateUtc(row.effective_date)),
      compensation: Number(row.new_compensation),
      company: companyMap.get(row.employment_id) ?? "Role",
    }));
}

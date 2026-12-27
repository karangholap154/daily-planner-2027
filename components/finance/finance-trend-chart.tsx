"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { MonthlyTrendPoint } from "@/lib/finance/savings";
import { formatMoney } from "@/lib/utils";

export function FinanceTrendChart({
  data,
  currency,
}: {
  data: MonthlyTrendPoint[];
  currency: string;
}) {
  const hasAnyValue = data.some((d) => d.income > 0 || d.expenses > 0);
  const rangeLabel =
    data.length > 0
      ? `${data[0].label} to ${data[data.length - 1].label}`
      : "Last 6 months";

  if (!hasAnyValue) {
    return (
      <p className="py-4 text-[14px] text-muted-foreground">
        No historical income or expenses recorded across {rangeLabel} yet.
      </p>
    );
  }

  const latest = data[data.length - 1];
  const srSummary = `Monthly income and expenses from ${rangeLabel}. Latest month ${latest.label}: income ${formatMoney(latest.income, currency)}, expenses ${formatMoney(latest.expenses, currency)}.`;

  return (
    <div className="flex flex-col gap-3">
      <p className="sr-only">{srSummary}</p>

      <div className="flex flex-wrap items-center gap-4 text-[12.5px] text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <span
            className="inline-block h-2.5 w-2.5 rounded-full"
            style={{ backgroundColor: "var(--chart-1)" }}
            aria-hidden="true"
          />
          Income ({currency})
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="inline-block h-2.5 w-2.5 rounded-full"
            style={{ backgroundColor: "var(--chart-3)" }}
            aria-hidden="true"
          />
          Expenses ({currency})
        </span>
        <span className="ml-auto text-[12px]">{rangeLabel}</span>
      </div>

      <div className="h-[240px] w-full min-w-0">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={data}
            margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
          >
            <CartesianGrid
              stroke="var(--border)"
              strokeDasharray="3 3"
              vertical={false}
            />
            <XAxis
              dataKey="label"
              stroke="var(--muted-foreground)"
              tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              stroke="var(--muted-foreground)"
              tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
              tickLine={false}
              axisLine={false}
              width={64}
              tickFormatter={(value: number) =>
                value >= 1000 ? `${Math.round(value / 1000)}k` : String(value)
              }
            />
            <Tooltip
              formatter={(value, name) => [
                formatMoney(Number(value ?? 0), currency),
                name === "income" ? "Income" : "Expenses",
              ]}
              contentStyle={{
                backgroundColor: "var(--card)",
                border: "1px solid var(--border)",
                borderRadius: "12px",
                color: "var(--foreground)",
                fontSize: "13px",
              }}
            />
            <Area
              type="monotone"
              dataKey="income"
              name="income"
              stroke="var(--chart-1)"
              strokeWidth={2}
              fill="var(--chart-1)"
              fillOpacity={0.12}
            />
            <Area
              type="monotone"
              dataKey="expenses"
              name="expenses"
              stroke="var(--chart-3)"
              strokeWidth={2}
              fill="var(--chart-3)"
              fillOpacity={0.12}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

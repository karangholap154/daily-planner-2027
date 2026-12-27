"use client";

import { useMemo, useState, useTransition } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  Button,
  EmptyState,
  Input,
  Metric,
  PageHeader,
  Panel,
  Row,
  Select,
  Tag,
} from "@/components/daymark";
import { HeaderUtilities } from "@/components/shell/header-utilities";
import {
  createActivityRecordAction,
  createBodyMeasurementAction,
  createStepsRecordAction,
  createWeightRecordAction,
  deleteBodyMeasurementAction,
  deleteHealthRecordAction,
} from "@/lib/actions/health";
import {
  buildHealthChartSeries,
  getLatestMeasurementByType,
  type HealthRange,
} from "@/lib/health/metrics";
import { formatShortIsoDate } from "@/lib/planning/rules";
import type {
  BodyMeasurementRow,
  HealthRecordRow,
} from "@/lib/supabase/database.types";
import { SUGGESTED_MEASUREMENT_TYPES } from "@/lib/validation/health";
import { cn } from "@/lib/utils";

type HealthTab = "overview" | "weight" | "activity" | "measurements";

export function HealthWorkspace({
  records,
  measurements,
  todayIso,
  loadError,
}: {
  records: HealthRecordRow[];
  measurements: BodyMeasurementRow[];
  todayIso: string;
  loadError: string | null;
}) {
  const [tab, setTab] = useState<HealthTab>("overview");
  const [range, setRange] = useState<HealthRange>("30d");
  const [isPending, startTransition] = useTransition();

  // Weight form
  const [wDate, setWDate] = useState(todayIso);
  const [wVal, setWVal] = useState("");
  const [wUnit, setWUnit] = useState<"kg" | "lb">("kg");
  const [wNotes, setWNotes] = useState("");

  // Steps form
  const [sDate, setSDate] = useState(todayIso);
  const [sVal, setSVal] = useState("");

  // Activity form
  const [aDate, setADate] = useState(todayIso);
  const [aLabel, setALabel] = useState("");
  const [aMin, setAMin] = useState("");

  // Body measurement form
  const [mType, setMType] = useState("Waist");
  const [mDate, setMDate] = useState(todayIso);
  const [mVal, setMVal] = useState("");
  const [mUnit, setMUnit] = useState<"cm" | "in">("cm");

  const weightRecords = useMemo(
    () => records.filter((r) => r.record_type === "weight"),
    [records],
  );
  const stepsRecords = useMemo(
    () => records.filter((r) => r.record_type === "steps"),
    [records],
  );
  const activityRecords = useMemo(
    () => records.filter((r) => r.record_type === "activity"),
    [records],
  );

  const weightSeries = useMemo(
    () => buildHealthChartSeries(weightRecords, range, todayIso),
    [weightRecords, range, todayIso],
  );
  const stepsSeries = useMemo(
    () => buildHealthChartSeries(stepsRecords, range, todayIso),
    [stepsRecords, range, todayIso],
  );
  const latestMeasurements = useMemo(
    () => getLatestMeasurementByType(measurements),
    [measurements],
  );

  const latestWeight = weightRecords[0] ?? null;
  const prevWeight = weightRecords[1] ?? null;
  const latestSteps = stepsRecords[0] ?? null;

  const weightDelta =
    latestWeight?.value !== null &&
    latestWeight?.value !== undefined &&
    prevWeight?.value !== null &&
    prevWeight?.value !== undefined &&
    latestWeight.unit === prevWeight.unit
      ? Math.round((latestWeight.value - prevWeight.value) * 100) / 100
      : null;

  const tabs: Array<{ key: HealthTab; label: string }> = [
    { key: "overview", label: "Overview" },
    { key: "weight", label: `Weight (${weightRecords.length})` },
    {
      key: "activity",
      label: `Steps & activity (${stepsRecords.length + activityRecords.length})`,
    },
    { key: "measurements", label: `Measurements (${measurements.length})` },
  ];

  return (
    <>
      <PageHeader
        compact
        title="Health"
        subtitle="Weight, steps, simple activity entries, and dated body measurements"
        utilities={<HeaderUtilities showQuickAdd={false} />}
      />

      {loadError && (
        <div
          role="alert"
          className="rounded-[16px] border border-destructive bg-card px-[22px] py-3.5 text-[13.5px] text-destructive"
        >
          {loadError}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" aria-label="Health views" className="flex flex-wrap gap-1.5">
          {tabs.map((item) => (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={tab === item.key}
              onClick={() => setTab(item.key)}
              className={cn(
                "h-10 rounded-[12px] px-3.5 text-[13.5px] font-semibold cursor-pointer",
                tab === item.key
                  ? "bg-primary text-primary-foreground"
                  : "border border-input bg-card text-foreground hover:bg-background",
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        {(tab === "overview" || tab === "weight" || tab === "activity") && (
          <div className="inline-flex rounded-[12px] bg-card p-1">
            {(["7d", "30d", "90d", "all"] as HealthRange[]).map((r) => (
              <button
                key={r}
                type="button"
                aria-pressed={range === r}
                onClick={() => setRange(r)}
                className={cn(
                  "h-8 rounded-[8px] px-2.5 text-[12.5px] font-semibold uppercase cursor-pointer",
                  range === r
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {r}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* OVERVIEW */}
      {tab === "overview" && (
        <>
          <div className="grid grid-cols-1 gap-[14px] min-[640px]:grid-cols-3 min-[900px]:gap-[18px]">
            <Panel title="Latest weight" meta={latestWeight ? formatShortIsoDate(latestWeight.record_date) : "None"}>
              {latestWeight && latestWeight.value !== null ? (
                <Metric
                  value={`${latestWeight.value} ${latestWeight.unit}`}
                  context="Neutral trend (no target set)"
                  change={
                    weightDelta !== null
                      ? `${weightDelta >= 0 ? "+" : ""}${weightDelta} ${latestWeight.unit} vs prior entry`
                      : undefined
                  }
                  tone="neutral"
                />
              ) : (
                <p className="text-[14px] text-muted-foreground">No weight logged yet.</p>
              )}
            </Panel>

            <Panel title="Latest steps" meta={latestSteps ? formatShortIsoDate(latestSteps.record_date) : "None"}>
              {latestSteps && latestSteps.value !== null ? (
                <Metric
                  value={latestSteps.value.toLocaleString("en-IN")}
                  context="Steps recorded"
                />
              ) : (
                <p className="text-[14px] text-muted-foreground">No steps logged yet.</p>
              )}
            </Panel>

            <Panel title="Measurements" meta={`${latestMeasurements.length} types`}>
              {latestMeasurements.length === 0 ? (
                <p className="text-[14px] text-muted-foreground">No body measurements yet.</p>
              ) : (
                <div className="flex flex-col">
                  {latestMeasurements.slice(0, 3).map((m, idx) => (
                    <Row
                      key={m.id}
                      first={idx === 0}
                      title={m.measurement_type}
                      trailing={
                        <span className="font-semibold text-foreground tabular-nums">
                          {m.value} {m.unit}
                        </span>
                      }
                    />
                  ))}
                </div>
              )}
            </Panel>
          </div>

          <div className="grid grid-cols-1 gap-[14px] min-[900px]:grid-cols-2 min-[900px]:gap-[18px]">
            <Panel title="Weight history" meta={range.toUpperCase()}>
              {weightSeries.length < 2 ? (
                <p className="py-4 text-[14px] text-muted-foreground">
                  Add at least two weight entries in this range to display the chart.
                </p>
              ) : (
                <div className="h-[220px] w-full min-w-0">
                  <p className="sr-only">Weight history chart across {weightSeries.length} records in {weightSeries[0].unit}.</p>
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={weightSeries} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                      <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="label" tick={{ fill: "var(--muted-foreground)", fontSize: 12 }} tickLine={false} axisLine={false} />
                      <YAxis domain={["auto", "auto"]} width={48} tick={{ fill: "var(--muted-foreground)", fontSize: 12 }} tickLine={false} axisLine={false} />
                      <Tooltip
                        formatter={(v) => [`${v} ${weightSeries[0].unit}`, "Weight"]}
                        contentStyle={{
                          backgroundColor: "var(--card)",
                          border: "1px solid var(--border)",
                          borderRadius: "12px",
                          color: "var(--foreground)",
                          fontSize: "13px",
                        }}
                      />
                      <Area type="monotone" dataKey="value" stroke="var(--chart-1)" strokeWidth={2} fill="var(--chart-1)" fillOpacity={0.12} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Panel>

            <Panel title="Daily steps" meta={range.toUpperCase()}>
              {stepsSeries.length < 2 ? (
                <p className="py-4 text-[14px] text-muted-foreground">
                  Add at least two step entries in this range to display the chart.
                </p>
              ) : (
                <div className="h-[220px] w-full min-w-0">
                  <p className="sr-only">Daily steps chart across {stepsSeries.length} records.</p>
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={stepsSeries} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                      <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="label" tick={{ fill: "var(--muted-foreground)", fontSize: 12 }} tickLine={false} axisLine={false} />
                      <YAxis width={52} tick={{ fill: "var(--muted-foreground)", fontSize: 12 }} tickLine={false} axisLine={false} />
                      <Tooltip
                        formatter={(v) => [Number(v ?? 0).toLocaleString("en-IN"), "Steps"]}
                        contentStyle={{
                          backgroundColor: "var(--card)",
                          border: "1px solid var(--border)",
                          borderRadius: "12px",
                          color: "var(--foreground)",
                          fontSize: "13px",
                        }}
                      />
                      <Area type="monotone" dataKey="value" stroke="var(--chart-2)" strokeWidth={2} fill="var(--chart-2)" fillOpacity={0.12} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Panel>
          </div>
        </>
      )}

      {/* WEIGHT */}
      {tab === "weight" && (
        <Panel title="Log weight" meta={`${weightRecords.length} entries`}>
          <div className="grid grid-cols-1 gap-2.5 rounded-[14px] bg-background p-3.5 min-[760px]:grid-cols-[1fr_1fr_90px_1.4fr_auto]">
            <Input type="date" aria-label="Weight date" value={wDate} onChange={(e) => setWDate(e.target.value)} className="h-10" />
            <Input type="number" step="0.1" min="1" placeholder="Weight" aria-label="Weight value" value={wVal} onChange={(e) => setWVal(e.target.value)} className="h-10" />
            <Select aria-label="Weight unit" value={wUnit} onChange={(e) => setWUnit(e.target.value as "kg" | "lb")} className="h-10">
              <option value="kg">kg</option>
              <option value="lb">lb</option>
            </Select>
            <Input placeholder="Notes (optional)" aria-label="Weight notes" value={wNotes} onChange={(e) => setWNotes(e.target.value)} className="h-10" />
            <Button
              size="sm"
              disabled={isPending || !wVal}
              onClick={() => {
                startTransition(async () => {
                  const res = await createWeightRecordAction({
                    record_date: wDate,
                    value: Number(wVal),
                    unit: wUnit,
                    notes: wNotes,
                  });
                  if (!res.ok) toast.error(res.message);
                  else {
                    setWVal("");
                    setWNotes("");
                    toast.success(res.message);
                  }
                });
              }}
            >
              Log weight
            </Button>
          </div>

          {weightRecords.length === 0 ? (
            <EmptyState message="No weight records yet. Entries preserve full history." />
          ) : (
            <div className="flex flex-col">
              {weightRecords.map((row, idx) => (
                <Row
                  key={row.id}
                  first={idx === 0}
                  title={`${row.value} ${row.unit}`}
                  note={`${formatShortIsoDate(row.record_date)}${row.notes ? ` · ${row.notes}` : ""}`}
                  trailing={
                    <button
                      type="button"
                      aria-label="Delete weight entry"
                      onClick={() => {
                        startTransition(async () => {
                          const res = await deleteHealthRecordAction(row.id);
                          if (!res.ok) toast.error(res.message);
                          else toast.success(res.message);
                        });
                      }}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-muted-foreground hover:text-destructive cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
                    </button>
                  }
                />
              ))}
            </div>
          )}
        </Panel>
      )}

      {/* STEPS & ACTIVITY */}
      {tab === "activity" && (
        <div className="flex flex-col gap-[18px]">
          <Panel title="Log daily steps" meta={`${stepsRecords.length} entries`}>
            <div className="grid grid-cols-1 gap-2.5 rounded-[14px] bg-background p-3.5 min-[600px]:grid-cols-[1fr_1fr_auto]">
              <Input type="date" aria-label="Steps date" value={sDate} onChange={(e) => setSDate(e.target.value)} className="h-10" />
              <Input type="number" min="1" step="1" placeholder="Steps count" aria-label="Steps count" value={sVal} onChange={(e) => setSVal(e.target.value)} className="h-10" />
              <Button
                size="sm"
                disabled={isPending || !sVal}
                onClick={() => {
                  startTransition(async () => {
                    const res = await createStepsRecordAction({
                      record_date: sDate,
                      value: Number(sVal),
                      notes: "",
                    });
                    if (!res.ok) toast.error(res.message);
                    else {
                      setSVal("");
                      toast.success(res.message);
                    }
                  });
                }}
              >
                Log steps
              </Button>
            </div>

            {stepsRecords.length > 0 && (
              <div className="flex flex-col">
                {stepsRecords.map((row, idx) => (
                  <Row
                    key={row.id}
                    first={idx === 0}
                    title={`${Number(row.value ?? 0).toLocaleString("en-IN")} steps`}
                    note={formatShortIsoDate(row.record_date)}
                    trailing={
                      <button
                        type="button"
                        aria-label="Delete steps entry"
                        onClick={() => {
                          startTransition(async () => {
                            const res = await deleteHealthRecordAction(row.id);
                            if (!res.ok) toast.error(res.message);
                            else toast.success(res.message);
                          });
                        }}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-muted-foreground hover:text-destructive cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
                      </button>
                    }
                  />
                ))}
              </div>
            )}
          </Panel>

          <Panel title="Simple activity log" meta={`${activityRecords.length} entries`}>
            <div className="grid grid-cols-1 gap-2.5 rounded-[14px] bg-background p-3.5 min-[720px]:grid-cols-[1fr_1.4fr_1fr_auto]">
              <Input type="date" aria-label="Activity date" value={aDate} onChange={(e) => setADate(e.target.value)} className="h-10" />
              <Input placeholder="Activity (e.g. Evening run)" aria-label="Activity label" value={aLabel} onChange={(e) => setALabel(e.target.value)} className="h-10" />
              <Input type="number" min="1" placeholder="Minutes (opt.)" aria-label="Duration minutes" value={aMin} onChange={(e) => setAMin(e.target.value)} className="h-10" />
              <Button
                size="sm"
                disabled={isPending || !aLabel.trim()}
                onClick={() => {
                  startTransition(async () => {
                    const res = await createActivityRecordAction({
                      record_date: aDate,
                      activity_label: aLabel.trim(),
                      duration_minutes: aMin,
                      notes: "",
                    });
                    if (!res.ok) toast.error(res.message);
                    else {
                      setALabel("");
                      setAMin("");
                      toast.success(res.message);
                    }
                  });
                }}
              >
                Log activity
              </Button>
            </div>

            {activityRecords.length > 0 && (
              <div className="flex flex-col">
                {activityRecords.map((row, idx) => (
                  <Row
                    key={row.id}
                    first={idx === 0}
                    title={row.activity_label}
                    note={`${formatShortIsoDate(row.record_date)}${row.value ? ` · ${row.value} min` : ""}`}
                    trailing={
                      <button
                        type="button"
                        aria-label="Delete activity entry"
                        onClick={() => {
                          startTransition(async () => {
                            const res = await deleteHealthRecordAction(row.id);
                            if (!res.ok) toast.error(res.message);
                            else toast.success(res.message);
                          });
                        }}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-muted-foreground hover:text-destructive cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
                      </button>
                    }
                  />
                ))}
              </div>
            )}
          </Panel>
        </div>
      )}

      {/* BODY MEASUREMENTS */}
      {tab === "measurements" && (
        <Panel title="Body measurements" meta={`${measurements.length} entries`}>
          <div className="grid grid-cols-1 gap-2.5 rounded-[14px] bg-background p-3.5 min-[760px]:grid-cols-[1.1fr_1fr_1fr_90px_auto]">
            <Input
              list="measurement-types"
              placeholder="Type (e.g. Waist)"
              aria-label="Measurement type"
              value={mType}
              onChange={(e) => setMType(e.target.value)}
              className="h-10"
            />
            <datalist id="measurement-types">
              {SUGGESTED_MEASUREMENT_TYPES.map((t) => (
                <option key={t} value={t} />
              ))}
            </datalist>
            <Input type="date" aria-label="Measurement date" value={mDate} onChange={(e) => setMDate(e.target.value)} className="h-10" />
            <Input type="number" step="0.1" min="0.1" placeholder="Value" aria-label="Measurement value" value={mVal} onChange={(e) => setMVal(e.target.value)} className="h-10" />
            <Select aria-label="Measurement unit" value={mUnit} onChange={(e) => setMUnit(e.target.value as "cm" | "in")} className="h-10">
              <option value="cm">cm</option>
              <option value="in">in</option>
            </Select>
            <Button
              size="sm"
              disabled={isPending || !mType.trim() || !mVal}
              onClick={() => {
                startTransition(async () => {
                  const res = await createBodyMeasurementAction({
                    measurement_type: mType.trim(),
                    measured_date: mDate,
                    value: Number(mVal),
                    unit: mUnit,
                    notes: "",
                  });
                  if (!res.ok) toast.error(res.message);
                  else {
                    setMVal("");
                    toast.success(res.message);
                  }
                });
              }}
            >
              Log
            </Button>
          </div>

          {measurements.length === 0 ? (
            <EmptyState message="No body measurements recorded yet. History is preserved whenever you add new entries." />
          ) : (
            <div className="flex flex-col">
              {measurements.map((row, idx) => (
                <Row
                  key={row.id}
                  first={idx === 0}
                  title={`${row.measurement_type}: ${row.value} ${row.unit}`}
                  note={formatShortIsoDate(row.measured_date)}
                  trailing={
                    <div className="flex items-center gap-2">
                      <Tag>{row.measurement_type}</Tag>
                      <button
                        type="button"
                        aria-label="Delete measurement"
                        onClick={() => {
                          startTransition(async () => {
                            const res = await deleteBodyMeasurementAction(row.id);
                            if (!res.ok) toast.error(res.message);
                            else toast.success(res.message);
                          });
                        }}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-muted-foreground hover:text-destructive cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
                      </button>
                    </div>
                  }
                />
              ))}
            </div>
          )}
        </Panel>
      )}
    </>
  );
}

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
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  Button,
  EmptyState,
  Metric,
  PageHeader,
  Panel,
  Row,
  Tag,
} from "@/components/daymark";
import { HeaderUtilities } from "@/components/shell/header-utilities";
import { ConfirmDeleteDialog } from "@/components/tasks/confirm-delete-dialog";
import {
  createAppraisalAction,
  createEmploymentAction,
  deleteAppraisalAction,
  deleteEmploymentAction,
  updateEmploymentAction,
} from "@/lib/actions/career";
import {
  buildSalaryProgressionSeries,
  calculateCompensationChangePct,
  formatTenureLabel,
} from "@/lib/career/metrics";
import { formatShortIsoDate } from "@/lib/planning/rules";
import type {
  AppraisalRow,
  EmploymentRow,
  JobApplicationWithInterviews,
} from "@/lib/supabase/database.types";
import { cn, formatMoney } from "@/lib/utils";
import { ApplicationsSection } from "./applications-section";
import { AppraisalFormDialog } from "./appraisal-form-dialog";
import { EmploymentFormDialog } from "./employment-form-dialog";

type CareerTab = "overview" | "employment" | "appraisals" | "applications";

export function CareerWorkspace({
  employments,
  appraisals,
  applications,
  todayIso,
  currency,
  loadError,
}: {
  employments: EmploymentRow[];
  appraisals: AppraisalRow[];
  applications: JobApplicationWithInterviews[];
  todayIso: string;
  currency: string;
  loadError: string | null;
}) {
  const [tab, setTab] = useState<CareerTab>("overview");
  const [empDialogOpen, setEmpDialogOpen] = useState(false);
  const [editingEmp, setEditingEmp] = useState<EmploymentRow | null>(null);
  const [appraisalDialogOpen, setAppraisalDialogOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{
    kind: "employment" | "appraisal";
    id: string;
    label: string;
  } | null>(null);
  const [, startTransition] = useTransition();

  const empMap = useMemo(
    () => new Map(employments.map((e) => [e.id, e])),
    [employments],
  );
  const currentRole = employments.find((e) => e.is_current) ?? null;
  const latestAppraisal = appraisals[0] ?? null;
  const latestChangePct = latestAppraisal
    ? calculateCompensationChangePct(
        latestAppraisal.previous_compensation,
        latestAppraisal.new_compensation,
      )
    : null;

  const progressionSeries = useMemo(
    () => buildSalaryProgressionSeries(appraisals, employments),
    [appraisals, employments],
  );

  const activeApplications = useMemo(
    () =>
      applications.filter(
        (a) => a.status !== "rejected" && a.status !== "withdrawn",
      ),
    [applications],
  );

  const upcomingInterviews = useMemo(() => {
    return applications
      .flatMap((app) =>
        app.interviews
          .filter((i) => i.status === "scheduled")
          .map((i) => ({ app, interview: i })),
      )
      .sort((a, b) =>
        (a.interview.scheduled_at ?? "9999").localeCompare(
          b.interview.scheduled_at ?? "9999",
        ),
      )
      .slice(0, 5);
  }, [applications]);

  const tabs: Array<{ key: CareerTab; label: string }> = [
    { key: "overview", label: "Overview" },
    { key: "employment", label: `Employment (${employments.length})` },
    { key: "appraisals", label: `Appraisals (${appraisals.length})` },
    { key: "applications", label: `Applications (${activeApplications.length})` },
  ];

  return (
    <>
      <PageHeader
        compact
        title="Career"
        subtitle="Employment history, append-only appraisals, job applications, and interview rounds"
        utilities={<HeaderUtilities showQuickAdd={false} />}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary-hero"
              onClick={() => {
                if (employments.length === 0) {
                  toast.error("Add an employment record first.");
                  setEditingEmp(null);
                  setEmpDialogOpen(true);
                  return;
                }
                setAppraisalDialogOpen(true);
              }}
            >
              <Plus className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              <span>Add appraisal</span>
            </Button>
            <Button
              variant="primary-hero"
              onClick={() => {
                setEditingEmp(null);
                setEmpDialogOpen(true);
              }}
            >
              <Plus className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              <span>Add role</span>
            </Button>
          </div>
        }
      />

      {loadError && (
        <div
          role="alert"
          className="rounded-[16px] border border-destructive bg-card px-[22px] py-3.5 text-[13.5px] text-destructive"
        >
          {loadError}
        </div>
      )}

      <div
        role="tablist"
        aria-label="Career views"
        className="flex flex-wrap gap-2"
      >
        {tabs.map((item) => {
          const active = tab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(item.key)}
              className={cn(
                "h-10 rounded-[12px] px-3.5 text-[13.5px] font-semibold cursor-pointer",
                active
                  ? "bg-primary text-primary-foreground"
                  : "border border-input bg-card text-foreground hover:bg-background",
              )}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {tab === "overview" && (
        <>
          <div className="grid grid-cols-1 gap-[14px] min-[640px]:grid-cols-2 min-[900px]:gap-[18px]">
            <Panel title="Current employment" meta={currentRole ? "Active" : "None"}>
              {currentRole ? (
                <div className="flex flex-col gap-1">
                  <div className="font-display text-[22px] leading-[1.2] font-bold text-foreground">
                    {currentRole.job_title}
                  </div>
                  <div className="text-[14px] text-muted-foreground">
                    {currentRole.company} · {currentRole.employment_type}
                    {currentRole.location_mode
                      ? ` · ${currentRole.location_mode}`
                      : ""}
                  </div>
                  <div className="mt-1 text-[13px] text-muted-foreground tabular-nums">
                    Since {formatShortIsoDate(currentRole.start_date)} (
                    {formatTenureLabel(currentRole.start_date, null, todayIso)})
                  </div>
                </div>
              ) : (
                <EmptyState
                  message="No current role marked yet."
                  action={
                    <Button
                      variant="secondary"
                      onClick={() => {
                        setEditingEmp(null);
                        setEmpDialogOpen(true);
                      }}
                    >
                      Add role
                    </Button>
                  }
                />
              )}
            </Panel>

            <Panel
              title="Latest appraisal"
              meta={
                latestAppraisal
                  ? formatShortIsoDate(latestAppraisal.effective_date)
                  : "None"
              }
            >
              {latestAppraisal ? (
                <Metric
                  value={formatMoney(latestAppraisal.new_compensation, currency)}
                  context={
                    latestAppraisal.monthly_take_home !== null
                      ? `Take-home: ${formatMoney(latestAppraisal.monthly_take_home, currency)} / mo`
                      : empMap.get(latestAppraisal.employment_id)?.company ??
                        "Recorded compensation"
                  }
                  change={
                    latestChangePct !== null
                      ? `${latestChangePct >= 0 ? "+" : ""}${latestChangePct}% change`
                      : undefined
                  }
                  tone={
                    latestChangePct === null
                      ? "neutral"
                      : latestChangePct > 0
                        ? "good"
                        : latestChangePct < 0
                          ? "bad"
                          : "neutral"
                  }
                />
              ) : (
                <EmptyState
                  message="No appraisals recorded yet. Past salaries are preserved whenever you add a new record."
                  action={
                    employments.length > 0 ? (
                      <Button
                        variant="secondary"
                        onClick={() => setAppraisalDialogOpen(true)}
                      >
                        Add appraisal
                      </Button>
                    ) : undefined
                  }
                />
              )}
            </Panel>
          </div>

          <Panel title="Salary progression" meta={`${progressionSeries.length} records`}>
            {progressionSeries.length < 2 ? (
              <p className="py-2 text-[14px] text-muted-foreground">
                Add at least two appraisal records to view your salary progression curve over time.
              </p>
            ) : (
              <div className="flex flex-col gap-2">
                <p className="sr-only">
                  Compensation progression across {progressionSeries.length} appraisal records in {currency}.
                </p>
                <div className="h-[230px] w-full min-w-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={progressionSeries}
                      margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
                    >
                      <CartesianGrid
                        stroke="var(--border)"
                        strokeDasharray="3 3"
                        vertical={false}
                      />
                      <XAxis
                        dataKey="label"
                        tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                        tickLine={false}
                        axisLine={false}
                      />
                      <YAxis
                        width={68}
                        tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                        tickLine={false}
                        axisLine={false}
                        tickFormatter={(v: number) =>
                          v >= 100000
                            ? `${(v / 100000).toFixed(1)}L`
                            : v >= 1000
                              ? `${Math.round(v / 1000)}k`
                              : String(v)
                        }
                      />
                      <Tooltip
                        formatter={(value) => [
                          formatMoney(Number(value ?? 0), currency),
                          "Compensation",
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
                        dataKey="compensation"
                        stroke="var(--chart-1)"
                        strokeWidth={2}
                        fill="var(--chart-1)"
                        fillOpacity={0.12}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}
          </Panel>

          <div className="grid grid-cols-1 gap-[14px] min-[900px]:grid-cols-2 min-[900px]:gap-[18px]">
            <Panel
              title="Active applications"
              meta={`${activeApplications.length} active`}
              action={
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setTab("applications")}
                >
                  Open
                </Button>
              }
            >
              {activeApplications.length === 0 ? (
                <EmptyState
                  message="No active job applications tracked right now."
                  action={
                    <Button
                      variant="secondary"
                      onClick={() => setTab("applications")}
                    >
                      Track application
                    </Button>
                  }
                />
              ) : (
                <div className="flex flex-col">
                  {activeApplications.slice(0, 4).map((app, idx) => (
                    <Row
                      key={app.id}
                      first={idx === 0}
                      title={`${app.role_title} · ${app.company}`}
                      note={
                        app.next_follow_up_date
                          ? `Follow-up ${formatShortIsoDate(app.next_follow_up_date)}`
                          : app.date_applied
                            ? `Applied ${formatShortIsoDate(app.date_applied)}`
                            : undefined
                      }
                      trailing={<Tag>{app.status}</Tag>}
                    />
                  ))}
                </div>
              )}
            </Panel>

            <Panel
              title="Upcoming interviews"
              meta={`${upcomingInterviews.length} scheduled`}
            >
              {upcomingInterviews.length === 0 ? (
                <p className="py-2 text-[14px] text-muted-foreground">
                  No upcoming interview rounds scheduled.
                </p>
              ) : (
                <div className="flex flex-col">
                  {upcomingInterviews.map(({ app, interview }, idx) => (
                    <Row
                      key={interview.id}
                      first={idx === 0}
                      title={`${interview.round_name} · ${app.company}`}
                      note={
                        interview.scheduled_at
                          ? new Date(interview.scheduled_at).toLocaleString("en-IN", {
                              day: "numeric",
                              month: "short",
                              hour: "2-digit",
                              minute: "2-digit",
                              hour12: false,
                            })
                          : "Date TBD"
                      }
                      trailing={<Tag variant="ok">Scheduled</Tag>}
                    />
                  ))}
                </div>
              )}
            </Panel>
          </div>
        </>
      )}

      {tab === "employment" && (
        <Panel title="Employment timeline" meta={`${employments.length} roles`}>
          {employments.length === 0 ? (
            <EmptyState
              message="No employment records yet. Add your current or previous roles to build your career timeline."
              action={
                <Button
                  variant="secondary"
                  onClick={() => {
                    setEditingEmp(null);
                    setEmpDialogOpen(true);
                  }}
                >
                  Add role
                </Button>
              }
            />
          ) : (
            <div className="flex flex-col">
              {employments.map((emp, idx) => (
                <Row
                  key={emp.id}
                  first={idx === 0}
                  title={
                    <span className="font-semibold text-foreground">
                      {emp.job_title} · {emp.company}
                    </span>
                  }
                  note={`${formatShortIsoDate(emp.start_date)} – ${
                    emp.is_current
                      ? "Present"
                      : emp.end_date
                        ? formatShortIsoDate(emp.end_date)
                        : "—"
                  } (${formatTenureLabel(
                    emp.start_date,
                    emp.is_current ? null : emp.end_date,
                    todayIso,
                  )}) · ${emp.employment_type}${
                    emp.location_mode ? ` · ${emp.location_mode}` : ""
                  }`}
                  trailing={
                    <div className="flex items-center gap-1">
                      {emp.is_current && <Tag variant="ok">Current</Tag>}
                      <button
                        type="button"
                        aria-label={`Edit "${emp.company}"`}
                        onClick={() => {
                          setEditingEmp(emp);
                          setEmpDialogOpen(true);
                        }}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-[8px] text-muted-foreground hover:bg-background hover:text-foreground cursor-pointer"
                      >
                        <Pencil className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete "${emp.company}"`}
                        onClick={() =>
                          setDeleteTarget({
                            kind: "employment",
                            id: emp.id,
                            label: `${emp.job_title} at ${emp.company}`,
                          })
                        }
                        className="inline-flex h-9 w-9 items-center justify-center rounded-[8px] text-muted-foreground hover:bg-background hover:text-destructive cursor-pointer"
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

      {tab === "appraisals" && (
        <Panel title="Appraisal & salary history" meta="Append-only">
          {appraisals.length === 0 ? (
            <EmptyState
              message="No appraisal records yet. Add a dated record whenever compensation changes."
              action={
                employments.length > 0 ? (
                  <Button
                    variant="secondary"
                    onClick={() => setAppraisalDialogOpen(true)}
                  >
                    Add appraisal
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <div className="flex flex-col">
              {appraisals.map((row, idx) => {
                const emp = empMap.get(row.employment_id);
                const pct = calculateCompensationChangePct(
                  row.previous_compensation,
                  row.new_compensation,
                );
                return (
                  <Row
                    key={row.id}
                    first={idx === 0}
                    title={
                      <span className="font-semibold tabular-nums">
                        {formatMoney(row.new_compensation, currency)}
                      </span>
                    }
                    note={`${formatShortIsoDate(row.effective_date)} · ${
                      emp ? `${emp.company} (${emp.job_title})` : "Role"
                    }${
                      row.previous_compensation !== null
                        ? ` · Prev ${formatMoney(row.previous_compensation, currency)}`
                        : ""
                    }${
                      row.monthly_take_home !== null
                        ? ` · Take-home ${formatMoney(row.monthly_take_home, currency)}/mo`
                        : ""
                    }${row.notes ? ` · ${row.notes}` : ""}`}
                    trailing={
                      <div className="flex items-center gap-2">
                        {pct !== null && (
                          <Tag variant={pct > 0 ? "ok" : pct < 0 ? "overdue" : "default"}>
                            {pct >= 0 ? "+" : ""}
                            {pct}%
                          </Tag>
                        )}
                        <button
                          type="button"
                          aria-label={`Delete appraisal from ${row.effective_date}`}
                          onClick={() =>
                            setDeleteTarget({
                              kind: "appraisal",
                              id: row.id,
                              label: `appraisal effective ${row.effective_date}`,
                            })
                          }
                          className="inline-flex h-9 w-9 items-center justify-center rounded-[8px] text-muted-foreground hover:bg-background hover:text-destructive cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
                        </button>
                      </div>
                    }
                  />
                );
              })}
            </div>
          )}
        </Panel>
      )}

      {tab === "applications" && (
        <ApplicationsSection
          applications={applications}
          todayIso={todayIso}
          currency={currency}
        />
      )}

      <EmploymentFormDialog
        open={empDialogOpen}
        mode={editingEmp ? "edit" : "create"}
        todayIso={todayIso}
        initialRecord={editingEmp}
        onClose={() => setEmpDialogOpen(false)}
        onSubmit={async (payload) => {
          const res = editingEmp
            ? await updateEmploymentAction(editingEmp.id, payload)
            : await createEmploymentAction(payload);
          if (res.ok) toast.success(res.message);
          return { ok: res.ok, message: res.message };
        }}
      />

      <AppraisalFormDialog
        open={appraisalDialogOpen}
        employments={employments}
        todayIso={todayIso}
        currency={currency}
        onClose={() => setAppraisalDialogOpen(false)}
        onSubmit={async (payload) => {
          const res = await createAppraisalAction(payload);
          if (res.ok) toast.success(res.message);
          return { ok: res.ok, message: res.message };
        }}
      />

      <ConfirmDeleteDialog
        open={Boolean(deleteTarget)}
        title="Delete this record?"
        description={
          deleteTarget
            ? deleteTarget.kind === "employment"
              ? `"${deleteTarget.label}" and any linked appraisals will be permanently removed.`
              : `The ${deleteTarget.label} will be permanently removed.`
            : ""
        }
        confirmLabel="Delete"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return;
          const target = deleteTarget;
          startTransition(async () => {
            const res =
              target.kind === "employment"
                ? await deleteEmploymentAction(target.id)
                : await deleteAppraisalAction(target.id);
            if (!res.ok) toast.error(res.message);
            else toast.success(res.message);
          });
        }}
      />
    </>
  );
}

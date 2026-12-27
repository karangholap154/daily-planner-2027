"use client";

import { useMemo, useState, useTransition } from "react";
import {
  ChevronDown,
  ChevronRight,
  ExternalLink,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import {
  Button,
  EmptyState,
  Input,
  Panel,
  Select,
  Tag,
} from "@/components/daymark";
import { ConfirmDeleteDialog } from "@/components/tasks/confirm-delete-dialog";
import {
  createInterviewAction,
  createJobApplicationAction,
  deleteInterviewAction,
  deleteJobApplicationAction,
  updateInterviewOutcomeAction,
  updateJobApplicationAction,
} from "@/lib/actions/career-jobs";
import { formatShortIsoDate } from "@/lib/planning/rules";
import type {
  InterviewOutcome,
  InterviewStatus,
  JobApplicationStatus,
  JobApplicationWithInterviews,
} from "@/lib/supabase/database.types";
import { cn, formatMoney } from "@/lib/utils";
import { ApplicationFormDialog } from "./application-form-dialog";

type AppFilter = "active" | "all" | "closed";

const STATUS_LABELS: Record<JobApplicationStatus, string> = {
  interested: "Interested",
  preparing: "Preparing",
  applied: "Applied",
  assessment: "Assessment",
  interview: "Interview",
  offer: "Offer",
  rejected: "Rejected",
  withdrawn: "Withdrawn",
};

const CLOSED_STATUSES = new Set<JobApplicationStatus>([
  "rejected",
  "withdrawn",
]);

export function ApplicationsSection({
  applications,
  todayIso,
  currency,
}: {
  applications: JobApplicationWithInterviews[];
  todayIso: string;
  currency: string;
}) {
  const [filter, setFilter] = useState<AppFilter>("active");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingApp, setEditingApp] =
    useState<JobApplicationWithInterviews | null>(null);
  const [deleteTarget, setDeleteTarget] =
    useState<JobApplicationWithInterviews | null>(null);

  const [roundDraft, setRoundDraft] = useState<Record<string, string>>({});
  const [schedDraft, setSchedDraft] = useState<Record<string, string>>({});
  const [topicDraft, setTopicDraft] = useState<Record<string, string>>({});

  const [isPending, startTransition] = useTransition();

  const visibleApps = useMemo(() => {
    return applications.filter((app) => {
      if (filter === "active") return !CLOSED_STATUSES.has(app.status);
      if (filter === "closed") return CLOSED_STATUSES.has(app.status);
      return true;
    });
  }, [applications, filter]);

  return (
    <div className="flex flex-col gap-[18px]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" aria-label="Filter applications" className="flex gap-2">
          {(["active", "all", "closed"] as AppFilter[]).map((key) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={filter === key}
              onClick={() => setFilter(key)}
              className={cn(
                "h-10 rounded-[12px] px-3.5 text-[13.5px] font-semibold capitalize cursor-pointer",
                filter === key
                  ? "bg-primary text-primary-foreground"
                  : "border border-input bg-card text-foreground hover:bg-background",
              )}
            >
              {key}
            </button>
          ))}
        </div>

        <Button
          onClick={() => {
            setEditingApp(null);
            setDialogOpen(true);
          }}
        >
          <Plus className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
          <span>Add application</span>
        </Button>
      </div>

      <Panel
        title="Job applications"
        meta={`${visibleApps.length} ${visibleApps.length === 1 ? "application" : "applications"}`}
      >
        {visibleApps.length === 0 ? (
          <EmptyState
            message="No job applications in this view yet."
            action={
              <Button
                variant="secondary"
                onClick={() => {
                  setEditingApp(null);
                  setDialogOpen(true);
                }}
              >
                Add application
              </Button>
            }
          />
        ) : (
          <div className="flex flex-col">
            {visibleApps.map((app, idx) => {
              const isExpanded = expandedId === app.id;
              return (
                <div
                  key={app.id}
                  className={cn("py-3", idx > 0 && "border-t border-border")}
                >
                  <div className="flex flex-col gap-2 min-[720px]:flex-row min-[720px]:items-center min-[720px]:justify-between">
                    <div className="min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedId(isExpanded ? null : app.id)
                        }
                        aria-expanded={isExpanded}
                        className="flex items-center gap-1.5 text-left cursor-pointer"
                      >
                        {isExpanded ? (
                          <ChevronDown
                            className="h-4 w-4 shrink-0 text-muted-foreground"
                            strokeWidth={1.8}
                            aria-hidden="true"
                          />
                        ) : (
                          <ChevronRight
                            className="h-4 w-4 shrink-0 text-muted-foreground"
                            strokeWidth={1.8}
                            aria-hidden="true"
                          />
                        )}
                        <span className="text-[15px] font-semibold text-foreground">
                          {app.role_title} · {app.company}
                        </span>
                      </button>

                      <div className="mt-1 flex flex-wrap items-center gap-2 text-[12.5px] text-muted-foreground">
                        {app.date_applied && (
                          <span>
                            Applied {formatShortIsoDate(app.date_applied)}
                          </span>
                        )}
                        {app.next_follow_up_date && (
                          <span>
                            Follow-up {formatShortIsoDate(app.next_follow_up_date)}
                          </span>
                        )}
                        {app.expected_compensation !== null && (
                          <span className="tabular-nums">
                            Exp {formatMoney(app.expected_compensation, currency)}
                          </span>
                        )}
                        {app.location_mode && <span>{app.location_mode}</span>}
                        {app.interviews.length > 0 && (
                          <span>
                            {app.interviews.length}{" "}
                            {app.interviews.length === 1 ? "round" : "rounds"}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <Tag
                        variant={
                          app.status === "offer"
                            ? "ok"
                            : app.status === "rejected"
                              ? "overdue"
                              : "default"
                        }
                      >
                        {STATUS_LABELS[app.status]}
                      </Tag>
                      {app.job_url && (
                        <a
                          href={app.job_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Open job posting for ${app.company}`}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-[8px] text-muted-foreground hover:bg-background hover:text-primary"
                        >
                          <ExternalLink className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
                        </a>
                      )}
                      <button
                        type="button"
                        aria-label={`Edit "${app.company}" application`}
                        onClick={() => {
                          setEditingApp(app);
                          setDialogOpen(true);
                        }}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-[8px] text-muted-foreground hover:bg-background hover:text-foreground cursor-pointer"
                      >
                        <Pencil className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete "${app.company}" application`}
                        onClick={() => setDeleteTarget(app)}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-[8px] text-muted-foreground hover:bg-background hover:text-destructive cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="mt-3 flex flex-col gap-3 rounded-[14px] bg-background p-3.5">
                      {app.notes && (
                        <p className="max-w-[68ch] text-[13.5px] leading-[1.45] text-foreground">
                          {app.notes}
                        </p>
                      )}

                      <div className="text-[12.5px] font-semibold text-foreground">
                        Interview rounds
                      </div>

                      {app.interviews.map((round) => (
                        <div
                          key={round.id}
                          className="flex flex-col gap-2 rounded-[10px] bg-card px-3 py-2.5 min-[640px]:flex-row min-[640px]:items-center min-[640px]:justify-between"
                        >
                          <div className="min-w-0">
                            <div className="text-[13.5px] font-semibold text-foreground">
                              {round.round_name}
                            </div>
                            <div className="text-[12.5px] text-muted-foreground">
                              {round.scheduled_at
                                ? new Date(round.scheduled_at).toLocaleString("en-IN", {
                                    day: "numeric",
                                    month: "short",
                                    hour: "2-digit",
                                    minute: "2-digit",
                                    hour12: false,
                                  })
                                : "Date TBD"}
                              {round.topics_notes ? ` · ${round.topics_notes}` : ""}
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            <Select
                              aria-label="Interview status"
                              value={round.status}
                              disabled={isPending}
                              onChange={(e) => {
                                const nextStatus = e.target.value as InterviewStatus;
                                startTransition(async () => {
                                  const res = await updateInterviewOutcomeAction(
                                    round.id,
                                    nextStatus,
                                    round.outcome,
                                  );
                                  if (!res.ok) toast.error(res.message);
                                });
                              }}
                              className="h-9 w-[124px] text-[12.5px]"
                            >
                              <option value="scheduled">Scheduled</option>
                              <option value="completed">Completed</option>
                              <option value="cancelled">Cancelled</option>
                            </Select>
                            <Select
                              aria-label="Interview outcome"
                              value={round.outcome}
                              disabled={isPending}
                              onChange={(e) => {
                                const nextOutcome = e.target.value as InterviewOutcome;
                                startTransition(async () => {
                                  const res = await updateInterviewOutcomeAction(
                                    round.id,
                                    round.status,
                                    nextOutcome,
                                  );
                                  if (!res.ok) toast.error(res.message);
                                });
                              }}
                              className="h-9 w-[112px] text-[12.5px]"
                            >
                              <option value="pending">Pending</option>
                              <option value="passed">Passed</option>
                              <option value="on_hold">On hold</option>
                              <option value="rejected">Rejected</option>
                            </Select>
                            <button
                              type="button"
                              aria-label={`Remove interview "${round.round_name}"`}
                              onClick={() => {
                                startTransition(async () => {
                                  const res = await deleteInterviewAction(round.id);
                                  if (!res.ok) toast.error(res.message);
                                });
                              }}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-muted-foreground hover:text-destructive cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      ))}

                      <div className="grid grid-cols-1 gap-2 min-[720px]:grid-cols-[1.1fr_1fr_1.2fr_auto]">
                        <Input
                          placeholder="Round (e.g. Technical 1)"
                          aria-label="Interview round name"
                          value={roundDraft[app.id] ?? ""}
                          onChange={(e) =>
                            setRoundDraft((prev) => ({
                              ...prev,
                              [app.id]: e.target.value,
                            }))
                          }
                          className="h-9"
                        />
                        <Input
                          type="datetime-local"
                          aria-label="Interview date and time"
                          value={schedDraft[app.id] ?? ""}
                          onChange={(e) =>
                            setSchedDraft((prev) => ({
                              ...prev,
                              [app.id]: e.target.value,
                            }))
                          }
                          className="h-9"
                        />
                        <Input
                          placeholder="Topics / notes (optional)"
                          aria-label="Interview topics or notes"
                          value={topicDraft[app.id] ?? ""}
                          onChange={(e) =>
                            setTopicDraft((prev) => ({
                              ...prev,
                              [app.id]: e.target.value,
                            }))
                          }
                          className="h-9"
                        />
                        <Button
                          variant="secondary"
                          size="sm"
                          disabled={isPending || !(roundDraft[app.id] ?? "").trim()}
                          onClick={() => {
                            const name = (roundDraft[app.id] ?? "").trim();
                            if (!name) return;
                            startTransition(async () => {
                              const res = await createInterviewAction({
                                application_id: app.id,
                                round_name: name,
                                scheduled_at: schedDraft[app.id] ?? "",
                                status: "scheduled",
                                outcome: "pending",
                                topics_notes: topicDraft[app.id] ?? "",
                                feedback: "",
                              });
                              if (!res.ok) toast.error(res.message);
                              else {
                                setRoundDraft((prev) => ({ ...prev, [app.id]: "" }));
                                setSchedDraft((prev) => ({ ...prev, [app.id]: "" }));
                                setTopicDraft((prev) => ({ ...prev, [app.id]: "" }));
                                toast.success(res.message);
                              }
                            });
                          }}
                        >
                          Add round
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </Panel>

      <ApplicationFormDialog
        open={dialogOpen}
        mode={editingApp ? "edit" : "create"}
        todayIso={todayIso}
        currency={currency}
        initialRecord={editingApp}
        onClose={() => setDialogOpen(false)}
        onSubmit={async (payload) => {
          const res = editingApp
            ? await updateJobApplicationAction(editingApp.id, payload)
            : await createJobApplicationAction(payload);
          if (res.ok) toast.success(res.message);
          return { ok: res.ok, message: res.message };
        }}
      />

      <ConfirmDeleteDialog
        open={Boolean(deleteTarget)}
        title="Delete this application?"
        description={
          deleteTarget
            ? `"${deleteTarget.role_title} at ${deleteTarget.company}" and its interview rounds will be removed.`
            : ""
        }
        confirmLabel="Delete application"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return;
          const target = deleteTarget;
          startTransition(async () => {
            const res = await deleteJobApplicationAction(target.id);
            if (!res.ok) toast.error(res.message);
            else toast.success(res.message);
          });
        }}
      />
    </div>
  );
}

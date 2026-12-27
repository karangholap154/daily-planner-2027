"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import {
  ChevronDown,
  ChevronRight,
  Link2,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  Button,
  EmptyState,
  Input,
  PageHeader,
  Panel,
  ProgressBar,
  Select,
  Tag,
} from "@/components/daymark";
import { HeaderUtilities } from "@/components/shell/header-utilities";
import { ConfirmDeleteDialog } from "@/components/tasks/confirm-delete-dialog";
import {
  addGoalLinkAction,
  createGoalAction,
  createMilestoneAction,
  deleteGoalAction,
  deleteMilestoneAction,
  removeGoalLinkAction,
  toggleMilestoneAction,
  updateGoalAction,
} from "@/lib/actions/goals";
import type { LinkableItem } from "@/lib/dal/goals";
import { calculateGoalProgress } from "@/lib/goals/progress";
import { formatShortIsoDate } from "@/lib/planning/rules";
import type {
  GoalLinkEntityType,
  GoalStatus,
  GoalWithRelations,
} from "@/lib/supabase/database.types";
import { cn } from "@/lib/utils";
import { GoalFormDialog } from "./goal-form-dialog";

type FilterKey = "active" | "completed" | "paused" | "abandoned";

const STATUS_LABELS: Record<GoalStatus, string> = {
  not_started: "Not started",
  in_progress: "In progress",
  completed: "Completed",
  paused: "Paused",
  abandoned: "Abandoned",
};

export function GoalsWorkspace({
  goals,
  tasks,
  habits,
  technologies,
  loadError,
}: {
  goals: GoalWithRelations[];
  tasks: LinkableItem[];
  habits: LinkableItem[];
  technologies: LinkableItem[];
  loadError: string | null;
}) {
  const [filter, setFilter] = useState<FilterKey>("active");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [milestoneDrafts, setMilestoneDrafts] = useState<Record<string, string>>({});
  const [linkDraftType, setLinkDraftType] = useState<Record<string, GoalLinkEntityType>>({});
  const [linkDraftEntity, setLinkDraftEntity] = useState<Record<string, string>>({});

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<GoalWithRelations | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<GoalWithRelations | null>(null);
  const [isPending, startTransition] = useTransition();

  const taskMap = useMemo(() => new Map(tasks.map((t) => [t.id, t])), [tasks]);
  const habitMap = useMemo(() => new Map(habits.map((h) => [h.id, h])), [habits]);
  const techMap = useMemo(
    () => new Map(technologies.map((t) => [t.id, t])),
    [technologies],
  );

  const counts = useMemo(() => {
    let active = 0;
    let completed = 0;
    let paused = 0;
    let abandoned = 0;

    for (const g of goals) {
      if (g.status === "completed") completed += 1;
      else if (g.status === "paused") paused += 1;
      else if (g.status === "abandoned") abandoned += 1;
      else active += 1;
    }

    return { active, completed, paused, abandoned };
  }, [goals]);

  const visibleGoals = useMemo(() => {
    return goals.filter((g) => {
      if (filter === "active") {
        return g.status === "not_started" || g.status === "in_progress";
      }
      return g.status === filter;
    });
  }, [goals, filter]);

  const tabs: Array<{ key: FilterKey; label: string; count: number }> = [
    { key: "active", label: "Active", count: counts.active },
    { key: "completed", label: "Completed", count: counts.completed },
    { key: "paused", label: "Paused", count: counts.paused },
    { key: "abandoned", label: "Abandoned", count: counts.abandoned },
  ];

  return (
    <>
      <PageHeader
        compact
        title="Goals"
        subtitle={`${counts.active} active · ${counts.completed} completed · Explicit links only`}
        utilities={<HeaderUtilities showQuickAdd={false} />}
        actions={
          <Button
            variant="primary-hero"
            onClick={() => {
              setEditingGoal(null);
              setDialogOpen(true);
            }}
          >
            <Plus className="h-[18px] w-[18px]" strokeWidth={2} aria-hidden="true" />
            <span>Add goal</span>
          </Button>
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

      <div role="tablist" aria-label="Filter goals" className="flex flex-wrap gap-2">
        {tabs.map((tab) => {
          const active = filter === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setFilter(tab.key)}
              className={cn(
                "inline-flex h-10 items-center gap-2 rounded-[12px] px-3.5 text-[13.5px] font-semibold cursor-pointer",
                active
                  ? "bg-primary text-primary-foreground"
                  : "border border-input bg-card text-foreground hover:bg-background",
              )}
            >
              <span>{tab.label}</span>
              <span
                className={cn(
                  "text-[12px] tabular-nums",
                  active ? "opacity-90" : "text-muted-foreground",
                )}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      <Panel
        title={tabs.find((t) => t.key === filter)?.label ?? "Goals"}
        meta={`${visibleGoals.length} ${visibleGoals.length === 1 ? "goal" : "goals"}`}
      >
        {visibleGoals.length === 0 ? (
          <EmptyState
            message={
              filter === "active"
                ? "No active goals yet. Create a goal and break it into milestones or link relevant tasks and habits."
                : `No ${filter} goals recorded.`
            }
            action={
              filter === "active" ? (
                <Button
                  variant="secondary"
                  onClick={() => {
                    setEditingGoal(null);
                    setDialogOpen(true);
                  }}
                >
                  Add goal
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className="flex flex-col">
            {visibleGoals.map((goal, idx) => {
              const progress = calculateGoalProgress(goal);
              const isExpanded = expandedId === goal.id;
              const draftType = linkDraftType[goal.id] ?? "task";
              const linkCandidates =
                draftType === "task"
                  ? tasks
                  : draftType === "habit"
                    ? habits
                    : technologies;
              const draftEntityId =
                linkDraftEntity[goal.id] ?? linkCandidates[0]?.id ?? "";

              return (
                <div
                  key={goal.id}
                  className={cn(
                    "flex flex-col gap-3 py-3",
                    idx > 0 && "border-t border-border",
                  )}
                >
                  <div className="flex flex-col gap-2 min-[720px]:flex-row min-[720px]:items-start min-[720px]:justify-between">
                    <div className="min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedId(isExpanded ? null : goal.id)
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
                          {goal.title}
                        </span>
                      </button>

                      <div className="mt-1 flex flex-wrap items-center gap-2 text-[12.5px] text-muted-foreground">
                        <Tag>{goal.category}</Tag>
                        <Tag variant={goal.status === "completed" ? "ok" : "default"}>
                          {STATUS_LABELS[goal.status]}
                        </Tag>
                        {goal.target_date && (
                          <span className="tabular-nums">
                            Target {formatShortIsoDate(goal.target_date)}
                          </span>
                        )}
                        {goal.links.length > 0 && (
                          <span className="inline-flex items-center gap-1">
                            <Link2 className="h-3 w-3" strokeWidth={2} aria-hidden="true" />
                            {goal.links.length} linked
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1 self-end min-[720px]:self-start">
                      <button
                        type="button"
                        aria-label={`Edit "${goal.title}"`}
                        onClick={() => {
                          setEditingGoal(goal);
                          setDialogOpen(true);
                        }}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-[8px] text-muted-foreground hover:bg-background hover:text-foreground cursor-pointer"
                      >
                        <Pencil className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete "${goal.title}"`}
                        onClick={() => setDeleteTarget(goal)}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-[8px] text-muted-foreground hover:bg-background hover:text-destructive cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  <ProgressBar
                    label={progress.basisLabel}
                    valueLabel={`${progress.percent}%`}
                    percent={progress.percent}
                    color={goal.status === "completed" ? "success" : "primary"}
                  />

                  {isExpanded && (
                    <div className="flex flex-col gap-4 rounded-[14px] bg-background p-3.5">
                      {goal.description && (
                        <p className="max-w-[68ch] text-[13.5px] leading-[1.45] text-foreground">
                          {goal.description}
                        </p>
                      )}

                      {/* Milestones */}
                      <div className="flex flex-col gap-2">
                        <span className="text-[12.5px] font-semibold text-foreground">
                          Milestones
                        </span>

                        {goal.milestones.map((m) => (
                          <div
                            key={m.id}
                            className="flex min-h-[38px] items-center justify-between gap-2 rounded-[10px] bg-card px-3 py-1.5"
                          >
                            <label className="flex min-w-0 flex-1 items-center gap-2.5 text-[13.5px] cursor-pointer">
                              <input
                                type="checkbox"
                                checked={m.is_completed}
                                disabled={isPending}
                                onChange={(e) => {
                                  const checked = e.target.checked;
                                  startTransition(async () => {
                                    const res = await toggleMilestoneAction(
                                      m.id,
                                      checked,
                                    );
                                    if (!res.ok) toast.error(res.message);
                                  });
                                }}
                                className="h-4 w-4 rounded-[4px]"
                              />
                              <span
                                className={cn(
                                  "truncate",
                                  m.is_completed
                                    ? "text-muted-foreground line-through"
                                    : "text-foreground",
                                )}
                              >
                                {m.title}
                              </span>
                            </label>
                            <button
                              type="button"
                              aria-label={`Remove milestone "${m.title}"`}
                              onClick={() => {
                                startTransition(async () => {
                                  const res = await deleteMilestoneAction(m.id);
                                  if (!res.ok) toast.error(res.message);
                                });
                              }}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-muted-foreground hover:text-destructive cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden="true" />
                            </button>
                          </div>
                        ))}

                        <div className="flex gap-2">
                          <Input
                            type="text"
                            placeholder="Add a milestone..."
                            aria-label={`Add milestone for ${goal.title}`}
                            value={milestoneDrafts[goal.id] ?? ""}
                            onChange={(e) =>
                              setMilestoneDrafts((prev) => ({
                                ...prev,
                                [goal.id]: e.target.value,
                              }))
                            }
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                const title = (
                                  milestoneDrafts[goal.id] ?? ""
                                ).trim();
                                if (!title) return;
                                startTransition(async () => {
                                  const res = await createMilestoneAction({
                                    goal_id: goal.id,
                                    title,
                                    sort_order: goal.milestones.length,
                                  });
                                  if (!res.ok) toast.error(res.message);
                                  else {
                                    setMilestoneDrafts((prev) => ({
                                      ...prev,
                                      [goal.id]: "",
                                    }));
                                    toast.success(res.message);
                                  }
                                });
                              }
                            }}
                            className="h-10"
                          />
                          <Button
                            variant="secondary"
                            size="sm"
                            disabled={isPending}
                            onClick={() => {
                              const title = (
                                milestoneDrafts[goal.id] ?? ""
                              ).trim();
                              if (!title) return;
                              startTransition(async () => {
                                const res = await createMilestoneAction({
                                  goal_id: goal.id,
                                  title,
                                  sort_order: goal.milestones.length,
                                });
                                if (!res.ok) toast.error(res.message);
                                else {
                                  setMilestoneDrafts((prev) => ({
                                    ...prev,
                                    [goal.id]: "",
                                  }));
                                  toast.success(res.message);
                                }
                              });
                            }}
                          >
                            Add
                          </Button>
                        </div>
                      </div>

                      {/* Explicit links */}
                      <div className="flex flex-col gap-2 border-t border-border pt-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[12.5px] font-semibold text-foreground">
                            Linked tasks & habits
                          </span>
                          <span className="text-[12px] text-muted-foreground">
                            Only records you explicitly link appear here.
                          </span>
                        </div>

                        {goal.links.length > 0 && (
                          <div className="flex flex-wrap gap-2">
                            {goal.links.map((link) => {
                              const item =
                                link.entity_type === "task"
                                  ? taskMap.get(link.entity_id)
                                  : link.entity_type === "habit"
                                    ? habitMap.get(link.entity_id)
                                    : techMap.get(link.entity_id);
                              const href =
                                link.entity_type === "task"
                                  ? "/tasks"
                                  : link.entity_type === "habit"
                                    ? "/habits"
                                    : "/learning";
                              return (
                                <span
                                  key={link.id}
                                  className="inline-flex items-center gap-1.5 rounded-[8px] bg-card px-2.5 py-1.5 text-[12.5px] text-foreground"
                                >
                                  <span className="text-[11px] font-semibold text-muted-foreground capitalize">
                                    {link.entity_type === "learning_technology"
                                      ? "Tech"
                                      : link.entity_type}
                                  </span>
                                  <Link href={href} className="hover:underline">
                                    {item?.label ?? "Deleted record"}
                                  </Link>
                                  <button
                                    type="button"
                                    aria-label="Remove link"
                                    onClick={() => {
                                      startTransition(async () => {
                                        const res = await removeGoalLinkAction(
                                          link.id,
                                        );
                                        if (!res.ok) toast.error(res.message);
                                      });
                                    }}
                                    className="text-muted-foreground hover:text-destructive cursor-pointer"
                                  >
                                    <X className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                                  </button>
                                </span>
                              );
                            })}
                          </div>
                        )}

                        <div className="grid grid-cols-1 gap-2 min-[600px]:grid-cols-[130px_minmax(0,1fr)_auto]">
                          <Select
                            aria-label="Record type to link"
                            value={draftType}
                            onChange={(e) => {
                              const nextType = e.target
                                .value as GoalLinkEntityType;
                              setLinkDraftType((prev) => ({
                                ...prev,
                                [goal.id]: nextType,
                              }));
                              setLinkDraftEntity((prev) => ({
                                ...prev,
                                [goal.id]: "",
                              }));
                            }}
                            className="h-10"
                          >
                            <option value="task">Task</option>
                            <option value="habit">Habit</option>
                            <option value="learning_technology">Technology</option>
                          </Select>

                          <Select
                            aria-label="Record to link"
                            value={draftEntityId}
                            onChange={(e) =>
                              setLinkDraftEntity((prev) => ({
                                ...prev,
                                [goal.id]: e.target.value,
                              }))
                            }
                            className="h-10"
                          >
                            {linkCandidates.length === 0 ? (
                              <option value="">
                                No {draftType}s yet
                              </option>
                            ) : (
                              linkCandidates.map((item) => (
                                <option key={item.id} value={item.id}>
                                  {item.label} ({item.subtitle})
                                </option>
                              ))
                            )}
                          </Select>

                          <Button
                            variant="secondary"
                            size="sm"
                            disabled={isPending || !draftEntityId}
                            onClick={() => {
                              if (!draftEntityId) return;
                              startTransition(async () => {
                                const res = await addGoalLinkAction({
                                  goal_id: goal.id,
                                  entity_type: draftType,
                                  entity_id: draftEntityId,
                                });
                                if (!res.ok) toast.error(res.message);
                                else toast.success(res.message);
                              });
                            }}
                          >
                            Link
                          </Button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </Panel>

      <GoalFormDialog
        open={dialogOpen}
        mode={editingGoal ? "edit" : "create"}
        initialGoal={editingGoal}
        onClose={() => setDialogOpen(false)}
        onSubmit={async (payload) => {
          const res = editingGoal
            ? await updateGoalAction(editingGoal.id, payload)
            : await createGoalAction(payload);
          if (res.ok) toast.success(res.message);
          return { ok: res.ok, message: res.message };
        }}
      />

      <ConfirmDeleteDialog
        open={Boolean(deleteTarget)}
        title="Delete this goal?"
        description={
          deleteTarget
            ? `"${deleteTarget.title}" and its milestones and links will be removed. Consider setting status to Abandoned or Paused to keep history.`
            : ""
        }
        confirmLabel="Delete goal"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return;
          const target = deleteTarget;
          startTransition(async () => {
            const res = await deleteGoalAction(target.id);
            if (!res.ok) toast.error(res.message);
            else toast.success(res.message);
          });
        }}
      />
    </>
  );
}

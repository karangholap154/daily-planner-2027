"use client";

import { useMemo, useState, useTransition } from "react";
import {
  ChevronDown,
  ChevronRight,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import {
  Button,
  EmptyState,
  Input,
  Metric,
  PageHeader,
  Panel,
  ProgressBar,
  Row,
  Select,
  Tag,
} from "@/components/daymark";
import { HeaderUtilities } from "@/components/shell/header-utilities";
import { ConfirmDeleteDialog } from "@/components/tasks/confirm-delete-dialog";
import {
  createLearningTopicAction,
  createTechnologyAction,
  deleteLearningTopicAction,
  deleteTechnologyAction,
  toggleLearningTopicAction,
  updateTechnologyAction,
  updateTechnologyProficiencyAction,
} from "@/lib/actions/learning";
import {
  calculateTechnologyProgress,
  getRecentCompletedTopics,
} from "@/lib/learning/progress";
import type {
  TechProficiency,
  TechnologyWithTopics,
} from "@/lib/supabase/database.types";
import { PROFICIENCY_OPTIONS } from "@/lib/validation/learning";
import { cn } from "@/lib/utils";
import { TechnologyFormDialog } from "./technology-form-dialog";

export function LearningWorkspace({
  technologies,
  loadError,
}: {
  technologies: TechnologyWithTopics[];
  loadError: string | null;
}) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [topicDrafts, setTopicDrafts] = useState<Record<string, string>>({});
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingTech, setEditingTech] = useState<TechnologyWithTopics | null>(
    null,
  );
  const [deleteTarget, setDeleteTarget] =
    useState<TechnologyWithTopics | null>(null);
  const [isPending, startTransition] = useTransition();

  const totals = useMemo(() => {
    let completed = 0;
    let total = 0;
    for (const tech of technologies) {
      for (const topic of tech.topics) {
        total += 1;
        if (topic.is_completed) completed += 1;
      }
    }
    return {
      completed,
      remaining: total - completed,
      total,
      activeTechs: technologies.filter((t) => t.status === "active").length,
    };
  }, [technologies]);

  const recentCompleted = useMemo(
    () => getRecentCompletedTopics(technologies, 5),
    [technologies],
  );

  return (
    <>
      <PageHeader
        compact
        title="Learning"
        subtitle="Technologies, proficiency levels, and topic checklists · No mandatory daily study targets"
        utilities={<HeaderUtilities showQuickAdd={false} />}
        actions={
          <Button
            variant="primary-hero"
            onClick={() => {
              setEditingTech(null);
              setDialogOpen(true);
            }}
          >
            <Plus className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            <span>Add technology</span>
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

      <div className="grid grid-cols-1 gap-[14px] min-[640px]:grid-cols-3 min-[900px]:gap-[18px]">
        <Panel title="Active technologies" meta="In progress">
          <Metric
            value={String(totals.activeTechs)}
            context={`${technologies.length} total tracked`}
          />
        </Panel>

        <Panel title="Topics completed" meta="Across all skills">
          <Metric
            value={String(totals.completed)}
            context={`${totals.remaining} remaining of ${totals.total}`}
          />
        </Panel>

        <Panel title="Recent completions" meta="Latest 5">
          {recentCompleted.length === 0 ? (
            <p className="text-[13.5px] text-muted-foreground">
              Complete a learning topic to see it here.
            </p>
          ) : (
            <div className="flex flex-col">
              {recentCompleted.slice(0, 3).map((item, idx) => (
                <Row
                  key={item.topicId}
                  first={idx === 0}
                  title={item.topicTitle}
                  note={item.technologyName}
                  trailing={<Tag variant="ok">Done</Tag>}
                />
              ))}
            </div>
          )}
        </Panel>
      </div>

      <Panel
        title="Technologies & topics"
        meta={`${technologies.length} ${technologies.length === 1 ? "technology" : "technologies"}`}
      >
        {technologies.length === 0 ? (
          <EmptyState
            message="No technologies added yet. Add a skill or language and list the topics you want to cover at your own pace."
            action={
              <Button
                variant="secondary"
                onClick={() => {
                  setEditingTech(null);
                  setDialogOpen(true);
                }}
              >
                Add technology
              </Button>
            }
          />
        ) : (
          <div className="flex flex-col">
            {technologies.map((tech, idx) => {
              const p = calculateTechnologyProgress(tech.topics);
              const isExpanded = expandedId === tech.id;

              return (
                <div
                  key={tech.id}
                  className={cn(
                    "flex flex-col gap-3 py-3",
                    idx > 0 && "border-t border-border",
                  )}
                >
                  <div className="flex flex-col gap-2 min-[720px]:flex-row min-[720px]:items-center min-[720px]:justify-between">
                    <div className="min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedId(isExpanded ? null : tech.id)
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
                          {tech.name}
                        </span>
                      </button>

                      <div className="mt-1 flex flex-wrap items-center gap-2 text-[12.5px] text-muted-foreground">
                        <Tag>{tech.category}</Tag>
                        <Tag
                          variant={tech.status === "completed" ? "ok" : "default"}
                        >
                          {tech.status}
                        </Tag>
                        <span className="tabular-nums">
                          {p.completed} completed · {p.remaining} remaining
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-end min-[720px]:self-center">
                      <Select
                        aria-label={`Proficiency for ${tech.name}`}
                        value={tech.proficiency}
                        disabled={isPending}
                        onChange={(e) => {
                          const next = e.target.value as TechProficiency;
                          startTransition(async () => {
                            const res = await updateTechnologyProficiencyAction(
                              tech.id,
                              next,
                            );
                            if (!res.ok) toast.error(res.message);
                            else toast.success(res.message);
                          });
                        }}
                        className="h-9 w-[136px] text-[12.5px]"
                      >
                        {PROFICIENCY_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </Select>
                      <button
                        type="button"
                        aria-label={`Edit "${tech.name}"`}
                        onClick={() => {
                          setEditingTech(tech);
                          setDialogOpen(true);
                        }}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-[8px] text-muted-foreground hover:bg-background hover:text-foreground cursor-pointer"
                      >
                        <Pencil className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete "${tech.name}"`}
                        onClick={() => setDeleteTarget(tech)}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-[8px] text-muted-foreground hover:bg-background hover:text-destructive cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  <ProgressBar
                    label={`${p.completed}/${p.total} topics`}
                    valueLabel={`${p.percent}%`}
                    percent={p.percent}
                    color={p.percent === 100 && p.total > 0 ? "success" : "primary"}
                  />

                  {isExpanded && (
                    <div className="flex flex-col gap-2.5 rounded-[14px] bg-background p-3.5">
                      {tech.notes && (
                        <p className="max-w-[68ch] text-[13.5px] leading-[1.45] text-foreground">
                          {tech.notes}
                        </p>
                      )}

                      {tech.topics.map((topic) => (
                        <div
                          key={topic.id}
                          className="flex min-h-[38px] items-center justify-between gap-2 rounded-[10px] bg-card px-3 py-1.5"
                        >
                          <label className="flex min-w-0 flex-1 items-center gap-2.5 text-[13.5px] cursor-pointer">
                            <input
                              type="checkbox"
                              checked={topic.is_completed}
                              disabled={isPending}
                              onChange={(e) => {
                                const checked = e.target.checked;
                                startTransition(async () => {
                                  const res = await toggleLearningTopicAction(
                                    topic.id,
                                    tech.id,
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
                                topic.is_completed
                                  ? "text-muted-foreground line-through"
                                  : "text-foreground",
                              )}
                            >
                              {topic.title}
                            </span>
                          </label>
                          <button
                            type="button"
                            aria-label={`Remove topic "${topic.title}"`}
                            onClick={() => {
                              startTransition(async () => {
                                const res = await deleteLearningTopicAction(
                                  topic.id,
                                );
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
                          placeholder="Add a learning topic..."
                          aria-label={`Add topic for ${tech.name}`}
                          value={topicDrafts[tech.id] ?? ""}
                          onChange={(e) =>
                            setTopicDrafts((prev) => ({
                              ...prev,
                              [tech.id]: e.target.value,
                            }))
                          }
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              const title = (topicDrafts[tech.id] ?? "").trim();
                              if (!title) return;
                              startTransition(async () => {
                                const res = await createLearningTopicAction(
                                  tech.id,
                                  title,
                                  tech.topics.length,
                                );
                                if (!res.ok) toast.error(res.message);
                                else {
                                  setTopicDrafts((prev) => ({
                                    ...prev,
                                    [tech.id]: "",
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
                            const title = (topicDrafts[tech.id] ?? "").trim();
                            if (!title) return;
                            startTransition(async () => {
                              const res = await createLearningTopicAction(
                                tech.id,
                                title,
                                tech.topics.length,
                              );
                              if (!res.ok) toast.error(res.message);
                              else {
                                setTopicDrafts((prev) => ({
                                  ...prev,
                                  [tech.id]: "",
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
                  )}
                </div>
              );
            })}
          </div>
        )}
      </Panel>

      <TechnologyFormDialog
        open={dialogOpen}
        mode={editingTech ? "edit" : "create"}
        initialRecord={editingTech}
        onClose={() => setDialogOpen(false)}
        onSubmit={async (payload) => {
          const res = editingTech
            ? await updateTechnologyAction(editingTech.id, payload)
            : await createTechnologyAction(payload);
          if (res.ok) toast.success(res.message);
          return { ok: res.ok, message: res.message };
        }}
      />

      <ConfirmDeleteDialog
        open={Boolean(deleteTarget)}
        title="Delete this technology?"
        description={
          deleteTarget
            ? `"${deleteTarget.name}" and its topics and completion logs will be permanently deleted.`
            : ""
        }
        confirmLabel="Delete technology"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return;
          const target = deleteTarget;
          startTransition(async () => {
            const res = await deleteTechnologyAction(target.id);
            if (!res.ok) toast.error(res.message);
            else toast.success(res.message);
          });
        }}
      />
    </>
  );
}

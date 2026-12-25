"use client";

import { useTransition } from "react";
import Link from "next/link";
import { Check } from "lucide-react";
import { toast } from "sonner";
import {
  EmptyState,
  Panel,
  Row,
  Tag,
  buttonVariants,
} from "@/components/daymark";
import { setTaskStatusAction } from "@/lib/actions/tasks";
import { formatShortIsoDate, getDaysOverdue } from "@/lib/planning/rules";
import type { TaskStatus, TaskWithRelations } from "@/lib/supabase/database.types";
import { cn } from "@/lib/utils";

export function TodayTasksPanel({
  overdueTasks,
  todayTasks,
  todayIso,
}: {
  overdueTasks: TaskWithRelations[];
  todayTasks: TaskWithRelations[];
  todayIso: string;
}) {
  const [isPending, startTransition] = useTransition();
  const combined = [...overdueTasks, ...todayTasks];

  function handleToggle(task: TaskWithRelations) {
    const prevStatus = task.status;
    const nextStatus: TaskStatus =
      prevStatus === "completed" ? "not_started" : "completed";

    startTransition(async () => {
      const res = await setTaskStatusAction(task.id, nextStatus);
      if (!res.ok) {
        toast.error(res.message);
        return;
      }
      toast.success(res.message, {
        action: {
          label: "Undo",
          onClick: () => {
            startTransition(async () => {
              await setTaskStatusAction(task.id, prevStatus);
            });
          },
        },
      });
    });
  }

  return (
    <Panel
      title="Today’s tasks"
      meta={`${todayTasks.filter((t) => t.status !== "completed").length} due · ${overdueTasks.length} overdue`}
      action={
        <Link
          href="/tasks"
          className="text-[13px] font-semibold text-primary hover:underline"
        >
          View all
        </Link>
      }
    >
      {combined.length === 0 ? (
        <EmptyState
          message="No tasks scheduled for today and nothing overdue. Add a task only when you need one."
          action={
            <Link
              href="/tasks"
              className={buttonVariants({ variant: "secondary" })}
            >
              Add task
            </Link>
          }
        />
      ) : (
        <div className="flex flex-col">
          {combined.map((task, idx) => {
            const isDone = task.status === "completed";
            const overdueDays = getDaysOverdue(
              task.due_date,
              task.status,
              todayIso,
            );

            return (
              <Row
                key={task.id}
                first={idx === 0}
                leading={
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={isDone}
                    aria-label={`Mark "${task.title}" ${
                      isDone ? "incomplete" : "complete"
                    }`}
                    disabled={isPending}
                    onClick={() => handleToggle(task)}
                    className={cn(
                      "inline-flex h-5 w-5 items-center justify-center rounded-[6px] border transition-colors cursor-pointer",
                      isDone
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-input bg-card hover:bg-background",
                    )}
                  >
                    {isDone && (
                      <Check
                        className="h-3.5 w-3.5"
                        strokeWidth={2.5}
                        aria-hidden="true"
                      />
                    )}
                  </button>
                }
                title={
                  <Link
                    href="/tasks"
                    className={cn(
                      "hover:underline",
                      isDone
                        ? "text-muted-foreground line-through"
                        : "text-foreground",
                    )}
                  >
                    {task.title}
                  </Link>
                }
                note={
                  task.due_date
                    ? `${task.category} · ${formatShortIsoDate(task.due_date)}`
                    : task.category
                }
                trailing={
                  overdueDays > 0 ? (
                    <Tag variant="overdue">
                      {overdueDays === 1
                        ? "1 day late"
                        : `${overdueDays} days late`}
                    </Tag>
                  ) : isDone ? (
                    <Tag variant="ok">Done</Tag>
                  ) : task.priority !== "medium" ? (
                    <Tag>{task.priority}</Tag>
                  ) : undefined
                }
              />
            );
          })}
        </div>
      )}
    </Panel>
  );
}

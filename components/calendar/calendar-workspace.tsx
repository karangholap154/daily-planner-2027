"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Pencil,
  Plus,
  Repeat,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import {
  Button,
  DayLine,
  EmptyState,
  PageHeader,
  Panel,
  Row,
  Tag,
  buttonVariants,
} from "@/components/daymark";
import { HeaderUtilities } from "@/components/shell/header-utilities";
import { ConfirmDeleteDialog } from "@/components/tasks/confirm-delete-dialog";
import {
  createEventAction,
  createTimeBlockAction,
  deleteEventAction,
  deleteTimeBlockAction,
  updateEventAction,
  updateTimeBlockAction,
} from "@/lib/actions/calendar";
import type { WeekStart } from "@/lib/constants";
import {
  buildDayLineItems,
  formatDayHeading,
  formatMonthHeading,
  getItemsForDate,
  getMonthGridIso,
  getWeekdayHeaders,
  shiftMonthIso,
} from "@/lib/planning/calendar";
import {
  addDaysIso,
  formatShortIsoDate,
  formatShortTime,
  getWeekRangeIso,
  parseIsoDateUtc,
} from "@/lib/planning/rules";
import type {
  CalendarEventRow,
  TaskWithRelations,
  TimeBlockRow,
} from "@/lib/supabase/database.types";
import { cn } from "@/lib/utils";
import { EventFormDialog } from "./event-form-dialog";
import { TimeBlockFormDialog } from "./time-block-form-dialog";

type CalendarView = "day" | "week" | "month";

export function CalendarWorkspace({
  events,
  timeBlocks,
  tasks,
  todayIso,
  timezone,
  weekStart,
  loadError,
}: {
  events: CalendarEventRow[];
  timeBlocks: TimeBlockRow[];
  tasks: TaskWithRelations[];
  todayIso: string;
  timezone: string;
  weekStart: WeekStart;
  loadError: string | null;
}) {
  const [view, setView] = useState<CalendarView>("month");
  const [selectedDate, setSelectedDate] = useState(todayIso);

  const [eventDialogOpen, setEventDialogOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CalendarEventRow | null>(null);

  const [blockDialogOpen, setBlockDialogOpen] = useState(false);
  const [editingBlock, setEditingBlock] = useState<TimeBlockRow | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<{
    kind: "event" | "block";
    id: string;
    title: string;
  } | null>(null);

  const [, startTransition] = useTransition();

  const weekdayHeaders = useMemo(
    () => getWeekdayHeaders(weekStart),
    [weekStart],
  );

  const selectedDateDt = parseIsoDateUtc(selectedDate);
  const activeMonthKey = selectedDate.slice(0, 7);

  const monthGrid = useMemo(
    () =>
      getMonthGridIso(
        selectedDateDt.getUTCFullYear(),
        selectedDateDt.getUTCMonth(),
        weekStart,
      ),
    [selectedDateDt, weekStart],
  );

  const weekRange = useMemo(
    () => getWeekRangeIso(selectedDate, weekStart),
    [selectedDate, weekStart],
  );

  const weekDays = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDaysIso(weekRange.start, i)),
    [weekRange.start],
  );

  const selectedBundle = useMemo(
    () => getItemsForDate(selectedDate, todayIso, events, timeBlocks, tasks),
    [selectedDate, todayIso, events, timeBlocks, tasks],
  );

  const selectedDayLineItems = useMemo(
    () => buildDayLineItems(timeBlocks, events, selectedDate),
    [timeBlocks, events, selectedDate],
  );

  const heading =
    view === "day"
      ? formatDayHeading(selectedDate)
      : view === "week"
        ? `${formatShortIsoDate(weekRange.start)} – ${formatShortIsoDate(weekRange.end)}`
        : formatMonthHeading(selectedDate);

  function shiftPeriod(delta: -1 | 1) {
    if (view === "day") setSelectedDate(addDaysIso(selectedDate, delta));
    else if (view === "week") setSelectedDate(addDaysIso(selectedDate, delta * 7));
    else setSelectedDate(shiftMonthIso(selectedDate, delta));
  }

  function handleConfirmDelete() {
    if (!deleteTarget) return;
    const target = deleteTarget;
    startTransition(async () => {
      const res =
        target.kind === "event"
          ? await deleteEventAction(target.id)
          : await deleteTimeBlockAction(target.id);
      if (!res.ok) toast.error(res.message);
      else toast.success(res.message);
    });
  }

  return (
    <>
      <PageHeader
        compact
        title="Calendar"
        subtitle={`${heading} · Week starts ${weekStart === "monday" ? "Monday" : "Sunday"}`}
        utilities={<HeaderUtilities showQuickAdd={false} />}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary-hero"
              onClick={() => {
                setEditingEvent(null);
                setEventDialogOpen(true);
              }}
            >
              <Plus className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              <span>Add event</span>
            </Button>
            <Button
              variant="primary-hero"
              onClick={() => {
                setEditingBlock(null);
                setBlockDialogOpen(true);
              }}
            >
              <Clock className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              <span>Add block</span>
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

      {/* View switcher + navigation bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => shiftPeriod(-1)}
            aria-label={`Previous ${view}`}
            className="inline-flex h-10 w-10 items-center justify-center rounded-[12px] border border-input bg-card text-foreground hover:bg-background cursor-pointer"
          >
            <ChevronLeft className="h-[18px] w-[18px]" strokeWidth={1.8} aria-hidden="true" />
          </button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setSelectedDate(todayIso)}
          >
            Today
          </Button>
          <button
            type="button"
            onClick={() => shiftPeriod(1)}
            aria-label={`Next ${view}`}
            className="inline-flex h-10 w-10 items-center justify-center rounded-[12px] border border-input bg-card text-foreground hover:bg-background cursor-pointer"
          >
            <ChevronRight className="h-[18px] w-[18px]" strokeWidth={1.8} aria-hidden="true" />
          </button>
        </div>

        <div
          role="tablist"
          aria-label="Calendar view"
          className="inline-flex rounded-[12px] bg-card p-1"
        >
          {(["day", "week", "month"] as CalendarView[]).map((key) => {
            const active = view === key;
            return (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setView(key)}
                className={cn(
                  "h-9 rounded-[9px] px-3.5 text-[13.5px] font-semibold capitalize cursor-pointer transition-colors",
                  active
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {key}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main calendar view */}
      {view === "month" && (
        <Panel title={formatMonthHeading(selectedDate)} meta="Select a date">
          <div className="grid grid-cols-7 gap-1 text-center text-[12px] font-semibold text-muted-foreground">
            {weekdayHeaders.map((day) => (
              <div key={day} className="py-1">
                {day}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {monthGrid.cells.map((iso) => {
              const bundle = getItemsForDate(
                iso,
                todayIso,
                events,
                timeBlocks,
                tasks,
              );
              const totalCount =
                bundle.events.length +
                bundle.timeBlocks.length +
                bundle.tasks.length;
              const inCurrentMonth = iso.startsWith(activeMonthKey);
              const isSelected = iso === selectedDate;
              const isToday = iso === todayIso;
              const hasOverdue = bundle.tasks.some((t) => t.isOverdue);

              return (
                <button
                  key={iso}
                  type="button"
                  onClick={() => setSelectedDate(iso)}
                  aria-pressed={isSelected}
                  className={cn(
                    "flex min-h-[76px] flex-col items-start gap-1 rounded-[12px] p-1.5 text-left transition-colors cursor-pointer min-[720px]:min-h-[96px] min-[720px]:p-2",
                    isSelected
                      ? "bg-primary/12 ring-2 ring-primary"
                      : "bg-background/60 hover:bg-background",
                    !inCurrentMonth && "opacity-45",
                  )}
                >
                  <div className="flex w-full items-center justify-between gap-1">
                    <span
                      className={cn(
                        "inline-flex h-6 min-w-6 items-center justify-center rounded-full px-1 text-[12px] font-semibold tabular-nums",
                        isToday
                          ? "bg-primary text-primary-foreground"
                          : "text-foreground",
                      )}
                    >
                      {Number(iso.slice(8, 10))}
                    </span>
                    {hasOverdue && (
                      <span
                        className="h-2 w-2 rounded-full bg-destructive"
                        title="Has overdue task"
                      />
                    )}
                  </div>

                  {/* Compact pills on desktop */}
                  <div className="hidden w-full flex-col gap-0.5 min-[720px]:flex">
                    {bundle.events.slice(0, 1).map((ev) => (
                      <span
                        key={ev.id}
                        className="truncate rounded-[4px] bg-primary/15 px-1.5 py-0.5 text-[11px] font-medium text-foreground"
                      >
                        {ev.title}
                      </span>
                    ))}
                    {bundle.timeBlocks.slice(0, 1).map((block) => (
                      <span
                        key={block.id}
                        className="truncate rounded-[4px] bg-card px-1.5 py-0.5 text-[11px] text-muted-foreground"
                      >
                        {formatShortTime(block.start_time)} {block.title}
                      </span>
                    ))}
                    {bundle.tasks.slice(0, 2).map((task) => (
                      <span
                        key={task.key}
                        className={cn(
                          "truncate rounded-[4px] px-1.5 py-0.5 text-[11px]",
                          task.status === "completed"
                            ? "text-muted-foreground line-through"
                            : task.isOverdue
                              ? "text-destructive font-semibold"
                              : "text-foreground",
                        )}
                      >
                        {task.title}
                      </span>
                    ))}
                    {totalCount > 3 && (
                      <span className="px-1 text-[11px] text-muted-foreground">
                        +{totalCount - 3} more
                      </span>
                    )}
                  </div>

                  {/* Compact dot count on mobile */}
                  {totalCount > 0 && (
                    <span className="mt-auto text-[11px] font-medium text-muted-foreground tabular-nums min-[720px]:hidden">
                      {totalCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </Panel>
      )}

      {view === "week" && (
        <Panel title="Week view" meta={heading}>
          <div className="grid grid-cols-1 gap-2 min-[900px]:grid-cols-7">
            {weekDays.map((iso) => {
              const bundle = getItemsForDate(
                iso,
                todayIso,
                events,
                timeBlocks,
                tasks,
              );
              const isSelected = iso === selectedDate;
              const isToday = iso === todayIso;
              return (
                <div
                  key={iso}
                  className={cn(
                    "flex flex-col gap-2 rounded-[14px] p-2.5",
                    isSelected
                      ? "bg-primary/10 ring-2 ring-primary"
                      : "bg-background",
                  )}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedDate(iso)}
                    className="flex items-center justify-between text-left cursor-pointer"
                  >
                    <span className="text-[12.5px] font-semibold text-foreground">
                      {formatShortIsoDate(iso)}
                    </span>
                    {isToday && <Tag variant="ok">Today</Tag>}
                  </button>

                  {bundle.events.length === 0 &&
                  bundle.timeBlocks.length === 0 &&
                  bundle.tasks.length === 0 ? (
                    <p className="text-[12px] text-muted-foreground">Open</p>
                  ) : (
                    <div className="flex flex-col gap-1.5">
                      {bundle.events.map((ev) => (
                        <div
                          key={ev.id}
                          className="rounded-[8px] bg-primary/15 px-2 py-1.5 text-[12px] font-medium text-foreground"
                        >
                          <div className="truncate">{ev.title}</div>
                          <div className="text-[11px] text-muted-foreground tabular-nums">
                            {ev.is_all_day
                              ? "All day"
                              : `${formatShortTime(ev.start_time)}–${formatShortTime(ev.end_time)}`}
                          </div>
                        </div>
                      ))}
                      {bundle.timeBlocks.map((block) => (
                        <div
                          key={block.id}
                          className="rounded-[8px] bg-card px-2 py-1.5 text-[12px] text-foreground"
                        >
                          <div className="truncate font-medium">
                            {block.title}
                          </div>
                          <div className="text-[11px] text-muted-foreground tabular-nums">
                            {formatShortTime(block.start_time)}–
                            {formatShortTime(block.end_time)}
                          </div>
                        </div>
                      ))}
                      {bundle.tasks.map((task) => (
                        <Link
                          key={task.key}
                          href="/tasks"
                          className={cn(
                            "rounded-[8px] bg-card px-2 py-1.5 text-[12px] hover:opacity-85",
                            task.status === "completed"
                              ? "text-muted-foreground line-through"
                              : task.isOverdue
                                ? "text-destructive font-semibold"
                                : "text-foreground",
                          )}
                        >
                          <div className="truncate">{task.title}</div>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </Panel>
      )}

      {view === "day" && (
        <div className="hero-surface rounded-[20px] bg-hero p-[22px] text-hero-foreground">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="font-display text-[18px] font-bold">
              {formatDayHeading(selectedDate)}
            </h2>
            <span className="text-[12.5px] text-hero-muted">
              {selectedDayLineItems.length} timed{" "}
              {selectedDayLineItems.length === 1 ? "item" : "items"}
            </span>
          </div>
          <DayLine items={selectedDayLineItems} timezone={timezone} />
        </div>
      )}

      {/* Selected date detail sheet */}
      <Panel
        title={formatDayHeading(selectedDate)}
        meta={`${
          selectedBundle.events.length +
          selectedBundle.timeBlocks.length +
          selectedBundle.tasks.length
        } scheduled`}
      >
        {selectedBundle.events.length === 0 &&
        selectedBundle.timeBlocks.length === 0 &&
        selectedBundle.tasks.length === 0 ? (
          <EmptyState
            message="Nothing scheduled for this date yet. Add an event or time block to plan your day."
            action={
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="secondary"
                  onClick={() => {
                    setEditingEvent(null);
                    setEventDialogOpen(true);
                  }}
                >
                  Add event
                </Button>
                <Button
                  onClick={() => {
                    setEditingBlock(null);
                    setBlockDialogOpen(true);
                  }}
                >
                  Add time block
                </Button>
              </div>
            }
          />
        ) : (
          <div className="flex flex-col">
            {selectedBundle.events.map((ev, idx) => (
              <Row
                key={ev.id}
                first={idx === 0}
                title={ev.title}
                note={
                  ev.is_all_day
                    ? "All day event"
                    : `${formatShortTime(ev.start_time)}–${formatShortTime(ev.end_time)}`
                }
                trailing={
                  <div className="flex items-center gap-1">
                    <Tag>Event</Tag>
                    <button
                      type="button"
                      aria-label={`Edit event "${ev.title}"`}
                      onClick={() => {
                        setEditingEvent(ev);
                        setEventDialogOpen(true);
                      }}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-[8px] text-muted-foreground hover:bg-background hover:text-foreground cursor-pointer"
                    >
                      <Pencil className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete event "${ev.title}"`}
                      onClick={() =>
                        setDeleteTarget({
                          kind: "event",
                          id: ev.id,
                          title: ev.title,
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

            {selectedBundle.timeBlocks.map((block, idx) => (
              <Row
                key={block.id}
                first={selectedBundle.events.length === 0 && idx === 0}
                title={block.title}
                note={`${formatShortTime(block.start_time)}–${formatShortTime(block.end_time)}${
                  block.notes ? ` · ${block.notes}` : ""
                }`}
                trailing={
                  <div className="flex items-center gap-1">
                    <Tag>Block</Tag>
                    <button
                      type="button"
                      aria-label={`Edit block "${block.title}"`}
                      onClick={() => {
                        setEditingBlock(block);
                        setBlockDialogOpen(true);
                      }}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-[8px] text-muted-foreground hover:bg-background hover:text-foreground cursor-pointer"
                    >
                      <Pencil className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete block "${block.title}"`}
                      onClick={() =>
                        setDeleteTarget({
                          kind: "block",
                          id: block.id,
                          title: block.title,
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

            {selectedBundle.tasks.map((task, idx) => (
              <Row
                key={task.key}
                first={
                  selectedBundle.events.length === 0 &&
                  selectedBundle.timeBlocks.length === 0 &&
                  idx === 0
                }
                title={
                  <Link
                    href="/tasks"
                    className={cn(
                      "hover:underline",
                      task.status === "completed" || task.status === "cancelled"
                        ? "text-muted-foreground line-through"
                        : "text-foreground",
                    )}
                  >
                    {task.title}
                  </Link>
                }
                note={
                  <span className="inline-flex flex-wrap items-center gap-2">
                    <span>
                      {task.timeLabel ?? (task.isMultiDay ? "Multi-day task" : "Task")}
                    </span>
                    {task.isRecurring && (
                      <span className="inline-flex items-center gap-1">
                        <Repeat className="h-3 w-3" strokeWidth={2} aria-hidden="true" />
                        Recurring
                      </span>
                    )}
                  </span>
                }
                trailing={
                  <div className="flex items-center gap-2">
                    {task.isOverdue && <Tag variant="overdue">Overdue</Tag>}
                    {task.status === "completed" && (
                      <Tag variant="ok">Done</Tag>
                    )}
                    <Link
                      href="/tasks"
                      className={buttonVariants({
                        variant: "secondary",
                        size: "sm",
                      })}
                    >
                      Open
                    </Link>
                  </div>
                }
              />
            ))}
          </div>
        )}
      </Panel>

      <EventFormDialog
        open={eventDialogOpen}
        mode={editingEvent ? "edit" : "create"}
        defaultDate={selectedDate}
        initialEvent={editingEvent}
        onClose={() => setEventDialogOpen(false)}
        onSubmit={async (payload) => {
          const res = editingEvent
            ? await updateEventAction(editingEvent.id, payload)
            : await createEventAction(payload);
          if (res.ok) toast.success(res.message);
          return { ok: res.ok, message: res.message };
        }}
      />

      <TimeBlockFormDialog
        open={blockDialogOpen}
        mode={editingBlock ? "edit" : "create"}
        defaultDate={selectedDate}
        initialBlock={editingBlock}
        tasks={tasks}
        onClose={() => setBlockDialogOpen(false)}
        onSubmit={async (payload) => {
          const res = editingBlock
            ? await updateTimeBlockAction(editingBlock.id, payload)
            : await createTimeBlockAction(payload);
          if (res.ok) toast.success(res.message);
          return { ok: res.ok, message: res.message };
        }}
      />

      <ConfirmDeleteDialog
        open={Boolean(deleteTarget)}
        title={
          deleteTarget?.kind === "event"
            ? "Delete this event?"
            : "Delete this time block?"
        }
        description={
          deleteTarget ? `"${deleteTarget.title}" will be permanently removed.` : ""
        }
        confirmLabel={
          deleteTarget?.kind === "event" ? "Delete event" : "Delete block"
        }
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </>
  );
}

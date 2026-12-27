"use client";

import { useMemo, useState, useTransition } from "react";
import { ChevronLeft, ChevronRight, Lock, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  Button,
  EmptyState,
  FormField,
  PageHeader,
  Panel,
  Row,
  Tag,
} from "@/components/daymark";
import { HeaderUtilities } from "@/components/shell/header-utilities";
import { ConfirmDeleteDialog } from "@/components/tasks/confirm-delete-dialog";
import {
  deleteJournalEntryAction,
  saveJournalEntryAction,
} from "@/lib/actions/journal";
import type { WeekStart } from "@/lib/constants";
import { MOOD_LABELS } from "@/lib/journal/mood";
import {
  formatDayHeading,
  formatMonthHeading,
  getMonthGridIso,
  getWeekdayHeaders,
  shiftMonthIso,
} from "@/lib/planning/calendar";
import { formatShortIsoDate, parseIsoDateUtc } from "@/lib/planning/rules";
import type {
  JournalEntryRow,
  JournalMood,
} from "@/lib/supabase/database.types";
import { MOOD_OPTIONS } from "@/lib/validation/journal";
import { cn } from "@/lib/utils";

type JournalTab = "calendar" | "entries";

function EntryEditor({
  entryDate,
  existing,
  onDeleteRequest,
}: {
  entryDate: string;
  existing: JournalEntryRow | null;
  onDeleteRequest: (entry: JournalEntryRow) => void;
}) {
  const [mood, setMood] = useState<JournalMood | null>(existing?.mood ?? null);
  const [reflectionText, setReflectionText] = useState(
    existing?.reflection_text ?? "",
  );
  const [accomplishments, setAccomplishments] = useState(
    existing?.accomplishments ?? "",
  );
  const [improvement, setImprovement] = useState(existing?.improvement ?? "");
  const [gratitude, setGratitude] = useState(existing?.gratitude ?? "");
  const [isPending, startTransition] = useTransition();

  function handleSave() {
    startTransition(async () => {
      const res = await saveJournalEntryAction({
        entry_date: entryDate,
        mood,
        reflection_text: reflectionText,
        accomplishments,
        improvement,
        gratitude,
      });
      if (!res.ok) toast.error(res.message);
      else toast.success(res.message);
    });
  }

  return (
    <Panel
      title={formatDayHeading(entryDate)}
      meta={existing ? "Saved entry" : "New entry"}
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <span className="text-[13.5px] font-medium text-foreground">
            Mood (optional)
          </span>
          <div className="flex flex-wrap gap-2">
            {MOOD_OPTIONS.map((opt) => {
              const selected = mood === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setMood(selected ? null : opt.value)}
                  className={cn(
                    "h-10 rounded-[10px] px-3.5 text-[13.5px] font-semibold cursor-pointer",
                    selected
                      ? "bg-primary text-primary-foreground"
                      : "border border-input bg-card text-foreground hover:bg-background",
                  )}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <FormField id="j-reflection" label="How was my day?" help="Optional">
          <textarea
            id="j-reflection"
            rows={4}
            value={reflectionText}
            onChange={(e) => setReflectionText(e.target.value)}
            placeholder="Write freely. This stays strictly private inside Journal."
            className="w-full rounded-[12px] border border-input bg-card px-3.5 py-2.5 text-[14px] leading-[1.55] text-foreground placeholder:text-muted-foreground"
          />
        </FormField>

        <FormField
          id="j-accomplish"
          label="What did I accomplish?"
          help="Optional"
        >
          <textarea
            id="j-accomplish"
            rows={2}
            value={accomplishments}
            onChange={(e) => setAccomplishments(e.target.value)}
            className="w-full rounded-[12px] border border-input bg-card px-3.5 py-2.5 text-[14px] leading-[1.5] text-foreground placeholder:text-muted-foreground"
          />
        </FormField>

        <FormField
          id="j-improve"
          label="What could I improve?"
          help="Optional"
        >
          <textarea
            id="j-improve"
            rows={2}
            value={improvement}
            onChange={(e) => setImprovement(e.target.value)}
            className="w-full rounded-[12px] border border-input bg-card px-3.5 py-2.5 text-[14px] leading-[1.5] text-foreground placeholder:text-muted-foreground"
          />
        </FormField>

        <FormField
          id="j-gratitude"
          label="What am I grateful for?"
          help="Optional"
        >
          <textarea
            id="j-gratitude"
            rows={2}
            value={gratitude}
            onChange={(e) => setGratitude(e.target.value)}
            className="w-full rounded-[12px] border border-input bg-card px-3.5 py-2.5 text-[14px] leading-[1.5] text-foreground placeholder:text-muted-foreground"
          />
        </FormField>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <Button disabled={isPending} onClick={handleSave}>
            {isPending ? "Saving..." : existing ? "Update entry" : "Save entry"}
          </Button>
          {existing && (
            <Button
              variant="destructive"
              disabled={isPending}
              onClick={() => onDeleteRequest(existing)}
            >
              Delete entry
            </Button>
          )}
        </div>
      </div>
    </Panel>
  );
}

export function JournalWorkspace({
  entries,
  todayIso,
  weekStart,
  loadError,
}: {
  entries: JournalEntryRow[];
  todayIso: string;
  weekStart: WeekStart;
  loadError: string | null;
}) {
  const [tab, setTab] = useState<JournalTab>("calendar");
  const [selectedDate, setSelectedDate] = useState(todayIso);
  const [deleteTarget, setDeleteTarget] = useState<JournalEntryRow | null>(null);
  const [, startTransition] = useTransition();

  const entryMap = useMemo(
    () => new Map(entries.map((e) => [e.entry_date, e])),
    [entries],
  );
  const activeEntry = entryMap.get(selectedDate) ?? null;

  const selectedDateDt = parseIsoDateUtc(selectedDate);
  const activeMonthKey = selectedDate.slice(0, 7);
  const weekdayHeaders = useMemo(
    () => getWeekdayHeaders(weekStart),
    [weekStart],
  );
  const monthGrid = useMemo(
    () =>
      getMonthGridIso(
        selectedDateDt.getUTCFullYear(),
        selectedDateDt.getUTCMonth(),
        weekStart,
      ),
    [selectedDateDt, weekStart],
  );

  return (
    <>
      <PageHeader
        compact
        title="Journal"
        subtitle="Private daily reflections and mood history · Never shown outside this module"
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
        <div role="tablist" aria-label="Journal views" className="flex gap-2">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "calendar"}
            onClick={() => setTab("calendar")}
            className={cn(
              "h-10 rounded-[12px] px-3.5 text-[13.5px] font-semibold cursor-pointer",
              tab === "calendar"
                ? "bg-primary text-primary-foreground"
                : "border border-input bg-card text-foreground hover:bg-background",
            )}
          >
            Journal calendar
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "entries"}
            onClick={() => setTab("entries")}
            className={cn(
              "h-10 rounded-[12px] px-3.5 text-[13.5px] font-semibold cursor-pointer",
              tab === "entries"
                ? "bg-primary text-primary-foreground"
                : "border border-input bg-card text-foreground hover:bg-background",
            )}
          >
            Entries ({entries.length})
          </button>
        </div>

        <span className="inline-flex items-center gap-1.5 text-[12.5px] text-muted-foreground">
          <Lock className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden="true" />
          Excluded from dashboard & default search
        </span>
      </div>

      {tab === "calendar" && (
        <div className="flex flex-col gap-[18px]">
          <Panel
            title={formatMonthHeading(selectedDate)}
            meta="Select a date to write or review"
            action={
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  aria-label="Previous month"
                  onClick={() => setSelectedDate(shiftMonthIso(selectedDate, -1))}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] border border-input bg-card text-foreground hover:bg-background cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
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
                  aria-label="Next month"
                  onClick={() => setSelectedDate(shiftMonthIso(selectedDate, 1))}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] border border-input bg-card text-foreground hover:bg-background cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
                </button>
              </div>
            }
          >
            <div className="grid grid-cols-7 gap-1 text-center text-[12px] font-semibold text-muted-foreground">
              {weekdayHeaders.map((day) => (
                <div key={day} className="py-1">
                  {day}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
              {monthGrid.cells.map((iso) => {
                const entry = entryMap.get(iso);
                const inMonth = iso.startsWith(activeMonthKey);
                const isSelected = iso === selectedDate;
                const isToday = iso === todayIso;

                return (
                  <button
                    key={iso}
                    type="button"
                    onClick={() => setSelectedDate(iso)}
                    aria-pressed={isSelected}
                    className={cn(
                      "flex min-h-[58px] flex-col items-start justify-between rounded-[12px] p-2 text-left transition-colors cursor-pointer",
                      isSelected
                        ? "bg-primary/12 ring-2 ring-primary"
                        : "bg-background/60 hover:bg-background",
                      !inMonth && "opacity-45",
                    )}
                  >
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

                    {entry && (
                      <span className="truncate text-[11px] font-semibold text-success">
                        {entry.mood ? MOOD_LABELS[entry.mood] : "Entry"}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </Panel>

          {/* Single-column private editor (design.md §5.3 Editor template) */}
          <div className="mx-auto w-full max-w-[680px]">
            <EntryEditor
              key={`${selectedDate}-${activeEntry?.updated_at ?? "new"}`}
              entryDate={selectedDate}
              existing={activeEntry}
              onDeleteRequest={(entry) => setDeleteTarget(entry)}
            />
          </div>
        </div>
      )}

      {tab === "entries" && (
        <Panel
          title="Historical entries"
          meta={`${entries.length} ${entries.length === 1 ? "entry" : "entries"}`}
        >
          {entries.length === 0 ? (
            <EmptyState
              message="No journal entries yet. Select a date in the calendar to start reflecting."
              action={
                <Button variant="secondary" onClick={() => setTab("calendar")}>
                  Open calendar
                </Button>
              }
            />
          ) : (
            <div className="flex flex-col">
              {entries.map((entry, idx) => (
                <Row
                  key={entry.id}
                  first={idx === 0}
                  title={
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedDate(entry.entry_date);
                        setTab("calendar");
                      }}
                      className="font-semibold text-foreground hover:underline cursor-pointer"
                    >
                      {formatShortIsoDate(entry.entry_date)}
                    </button>
                  }
                  note={
                    entry.reflection_text
                      ? entry.reflection_text.slice(0, 120) +
                        (entry.reflection_text.length > 120 ? "…" : "")
                      : entry.accomplishments || entry.gratitude || "Mood logged"
                  }
                  trailing={
                    <div className="flex items-center gap-2">
                      {entry.mood && <Tag variant="ok">{MOOD_LABELS[entry.mood]}</Tag>}
                      <button
                        type="button"
                        aria-label={`Delete entry from ${entry.entry_date}`}
                        onClick={() => setDeleteTarget(entry)}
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

      <ConfirmDeleteDialog
        open={Boolean(deleteTarget)}
        title="Delete this journal entry?"
        description={
          deleteTarget
            ? `Your private entry for ${formatShortIsoDate(deleteTarget.entry_date)} will be permanently deleted.`
            : ""
        }
        confirmLabel="Delete entry"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return;
          const target = deleteTarget;
          startTransition(async () => {
            const res = await deleteJournalEntryAction(target.id);
            if (!res.ok) toast.error(res.message);
            else toast.success(res.message);
          });
        }}
      />
    </>
  );
}

"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/daymark";
import { saveNotificationPreferencesAction } from "@/lib/actions/notifications";

interface PrefState {
  overdue_tasks_enabled: boolean;
  upcoming_deadlines_enabled: boolean;
  upcoming_events_enabled: boolean;
  habit_reminders_enabled: boolean;
  interview_followups_enabled: boolean;
}

const PREF_ITEMS: Array<{ key: keyof PrefState; label: string; help: string }> = [
  {
    key: "overdue_tasks_enabled",
    label: "Overdue tasks",
    help: "Alert when incomplete tasks pass their due date.",
  },
  {
    key: "upcoming_deadlines_enabled",
    label: "Upcoming deadlines",
    help: "Alert for tasks due within the next 2 days.",
  },
  {
    key: "upcoming_events_enabled",
    label: "Today’s events",
    help: "Alert for calendar events happening today.",
  },
  {
    key: "interview_followups_enabled",
    label: "Interview & application follow-ups",
    help: "Alert when a job application follow-up date arrives.",
  },
  {
    key: "habit_reminders_enabled",
    label: "Habit reminders",
    help: "Saved preference for scheduled habit alerts.",
  },
];

export function NotificationPrefsForm({
  initialPrefs,
}: {
  initialPrefs: PrefState;
}) {
  const [prefs, setPrefs] = useState<PrefState>(initialPrefs);
  const [isPending, startTransition] = useTransition();

  return (
    <div className="flex flex-col gap-3">
      {PREF_ITEMS.map((item, idx) => (
        <label
          key={item.key}
          className={`flex min-h-[44px] items-start justify-between gap-3 py-2 cursor-pointer ${
            idx > 0 ? "border-t border-border" : ""
          }`}
        >
          <div>
            <div className="text-[14px] font-medium text-foreground">
              {item.label}
            </div>
            <div className="text-[12.5px] text-muted-foreground">
              {item.help}
            </div>
          </div>
          <input
            type="checkbox"
            checked={prefs[item.key]}
            onChange={(e) =>
              setPrefs((prev) => ({ ...prev, [item.key]: e.target.checked }))
            }
            className="mt-1 h-5 w-5 shrink-0 rounded-[4px]"
          />
        </label>
      ))}

      <div className="pt-1">
        <Button
          variant="secondary"
          disabled={isPending}
          onClick={() => {
            startTransition(async () => {
              const res = await saveNotificationPreferencesAction(prefs);
              if (!res.ok) toast.error(res.message);
              else toast.success(res.message);
            });
          }}
        >
          {isPending ? "Saving..." : "Save notification settings"}
        </Button>
      </div>
    </div>
  );
}

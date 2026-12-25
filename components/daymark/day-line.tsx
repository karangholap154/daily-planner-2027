"use client";

import { useEffect, useMemo, useState } from "react";
import { getDayLinePercent, getMinutesInTimezone } from "@/lib/utils";

export interface DayLineItem {
  id: string;
  title: string;
  startMinutes: number;
  endMinutes: number;
  timeLabel: string;
}

const START_MIN = 360; // 06:00
const END_MIN = 1380; // 23:00
const HOUR_MARKS = [6, 9, 12, 15, 18, 21, 23];

function assignLanes(items: DayLineItem[]): Array<DayLineItem & { lane: 0 | 1 }> {
  const sorted = [...items].sort(
    (a, b) => a.startMinutes - b.startMinutes || a.endMinutes - b.endMinutes,
  );
  let lane0End = -1;
  let lane1End = -1;

  return sorted.map((item) => {
    if (item.startMinutes >= lane0End) {
      lane0End = item.endMinutes;
      return { ...item, lane: 0 as const };
    }
    if (item.startMinutes >= lane1End) {
      lane1End = item.endMinutes;
      return { ...item, lane: 1 as const };
    }
    lane0End = Math.max(lane0End, item.endMinutes);
    return { ...item, lane: 0 as const };
  });
}

export function DayLine({
  items,
  timezone,
}: {
  items: DayLineItem[];
  timezone: string;
}) {
  const [nowMinutes, setNowMinutes] = useState<number | null>(null);

  useEffect(() => {
    const update = () => setNowMinutes(getMinutesInTimezone(new Date(), timezone));
    update();
    const timer = window.setInterval(update, 60_000);
    return () => window.clearInterval(timer);
  }, [timezone]);

  const { earlierCount, laterCount, placed, hasSecondLane } = useMemo(() => {
    let earlier = 0;
    let later = 0;
    const visible: DayLineItem[] = [];

    for (const item of items) {
      if (item.endMinutes <= START_MIN) {
        earlier += 1;
      } else if (item.startMinutes >= END_MIN) {
        later += 1;
      } else {
        visible.push(item);
      }
    }

    const laned = assignLanes(visible);
    return {
      earlierCount: earlier,
      laterCount: later,
      placed: laned,
      hasSecondLane: laned.some((item) => item.lane === 1),
    };
  }, [items]);

  const nowPercent =
    nowMinutes !== null && nowMinutes >= START_MIN && nowMinutes <= END_MIN
      ? getDayLinePercent(nowMinutes)
      : null;

  const nowLabel =
    nowMinutes !== null
      ? `${String(Math.floor(nowMinutes / 60)).padStart(2, "0")}:${String(
          nowMinutes % 60,
        ).padStart(2, "0")}`
      : null;

  return (
    <div className="flex flex-col gap-3">
      {/* Desktop timeline (>= 900px) */}
      <div className="hidden min-[900px]:block">
        <div className="mb-2 flex items-center justify-between text-[12px] text-hero-muted">
          <span>
            {earlierCount > 0 ? `Earlier (${earlierCount})` : "06:00 – 23:00"}
          </span>
          <span className="tabular-nums">
            {nowLabel ? `Now ${nowLabel}` : "Live day line"}
          </span>
          <span>{laterCount > 0 ? `Later (${laterCount})` : "23:00"}</span>
        </div>

        <div className="relative rounded-[12px] bg-white/10 px-3 py-3">
          <div
            className="relative w-full"
            style={{ height: hasSecondLane ? 92 : 52 }}
          >
            {/* Hour tick lines */}
            {HOUR_MARKS.map((hour) => {
              const pct = getDayLinePercent(hour * 60);
              return (
                <div
                  key={hour}
                  className="pointer-events-none absolute top-0 bottom-0 border-l border-white/15"
                  style={{ left: `${pct}%` }}
                />
              );
            })}

            {/* Event blocks */}
            {placed.length === 0 ? (
              <div className="flex h-full items-center text-[13px] text-hero-muted">
                No time blocks scheduled yet today.
              </div>
            ) : (
              placed.map((item) => {
                const startPct = getDayLinePercent(item.startMinutes);
                const endPct = getDayLinePercent(item.endMinutes);
                const widthPct = Math.max(endPct - startPct, 10);

                return (
                  <div
                    key={item.id}
                    className="absolute flex h-[38px] min-w-[110px] items-center overflow-hidden rounded-[10px] bg-hero-event px-2.5 text-[12.5px] font-semibold text-hero-event-foreground"
                    style={{
                      left: `min(${startPct}%, calc(100% - 110px))`,
                      width: `${widthPct}%`,
                      top: item.lane === 0 ? 4 : 48,
                    }}
                    title={`${item.timeLabel} · ${item.title}`}
                  >
                    <span className="truncate">
                      {item.timeLabel} {item.title}
                    </span>
                  </div>
                );
              })
            )}

            {/* Live "Now" marker */}
            {nowPercent !== null && (
              <div
                aria-label={nowLabel ? `Current time ${nowLabel}` : "Current time"}
                className="pointer-events-none absolute -top-1 -bottom-1 w-[2px] rounded-full bg-now"
                style={{ left: `${nowPercent}%` }}
              >
                <span className="absolute -top-1.5 -left-[3px] h-2 w-2 rounded-full bg-now" />
              </div>
            )}
          </div>

          <div className="relative mt-2 h-4 text-[11px] text-hero-muted tabular-nums">
            {HOUR_MARKS.map((hour) => {
              const pct = getDayLinePercent(hour * 60);
              return (
                <span
                  key={hour}
                  className="absolute -translate-x-1/2 first:translate-x-0 last:-translate-x-full"
                  style={{ left: `${pct}%` }}
                >
                  {`${String(hour).padStart(2, "0")}:00`}
                </span>
              );
            })}
          </div>
        </div>
      </div>

      {/* Mobile agenda list (< 900px) */}
      <div className="flex flex-col gap-2 min-[900px]:hidden">
        {items.length === 0 ? (
          <p className="text-[13px] text-hero-muted">
            No time blocks scheduled yet today.
          </p>
        ) : (
          items.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-3 rounded-[10px] bg-hero-event px-3 py-2.5 text-[13px] text-hero-event-foreground"
            >
              <span className="truncate font-semibold">{item.title}</span>
              <span className="shrink-0 text-[12px] tabular-nums">
                {item.timeLabel}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

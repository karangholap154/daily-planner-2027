export interface ScoreBreakdownItem {
  label: string;
  weightLabel: string;
  valueLabel: string;
}

export function ScoreRing({
  score,
  label = "Weekly score",
  breakdown,
  note,
}: {
  score: number | null;
  label?: string;
  breakdown: ScoreBreakdownItem[];
  note?: string;
}) {
  const size = 96;
  const stroke = 9;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = score === null ? 0 : Math.max(0, Math.min(100, score));
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className="flex flex-col gap-4 min-[520px]:flex-row min-[520px]:items-center">
      <div className="relative h-24 w-24 shrink-0">
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="-rotate-90"
          role="img"
          aria-label={
            score === null
              ? `${label}: not enough data yet`
              : `${label}: ${Math.round(clamped)} out of 100`
          }
        >
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="var(--border)"
            strokeWidth={stroke}
          />
          {score !== null && (
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke="var(--primary)"
              strokeWidth={stroke}
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={offset}
            />
          )}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-display text-[26px] leading-none font-bold tracking-[-0.03em] text-foreground tabular-nums">
            {score === null ? "—" : Math.round(clamped)}
          </span>
          <span className="mt-0.5 text-[11px] text-muted-foreground">
            {score === null ? "No data" : "/ 100"}
          </span>
        </div>
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        {breakdown.map((item) => (
          <div
            key={item.label}
            className="flex items-baseline justify-between gap-3 text-[13px]"
          >
            <span className="text-foreground">
              {item.label}{" "}
              <span className="text-[12px] text-muted-foreground">
                ({item.weightLabel})
              </span>
            </span>
            <span className="text-[12.5px] font-medium text-muted-foreground tabular-nums">
              {item.valueLabel}
            </span>
          </div>
        ))}
        {note && (
          <p className="mt-1 text-[12.5px] leading-[1.45] text-muted-foreground">
            {note}
          </p>
        )}
      </div>
    </div>
  );
}

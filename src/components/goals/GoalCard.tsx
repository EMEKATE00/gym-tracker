import type { GoalStatus } from '../../lib/goals';

/** Title, current vs target and a progress bar. */
export default function GoalCard({
  status,
  compact = false,
}: {
  status: GoalStatus;
  compact?: boolean;
}) {
  const pct = Math.round(status.progress * 100);
  const late = status.daysLeft !== null && status.daysLeft < 0 && !status.done;
  return (
    <span className="block">
      <span className="flex items-baseline justify-between gap-3">
        <span
          className={`font-cond block min-w-0 truncate leading-tight font-bold ${compact ? 'text-base' : 'text-lg'}`}
        >
          {status.title}
        </span>
        <span className="label block shrink-0 text-neutral-400">{pct} %</span>
      </span>
      <span
        className="mt-1.5 block h-1.5 bg-line-strong"
        role="progressbar"
        aria-label={status.title}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
      >
        <span
          className="block h-full bg-accent"
          style={{ width: `${Math.max(pct, status.progress > 0 ? 2 : 0)}%` }}
        />
      </span>
      <span className="label mt-1.5 flex flex-wrap justify-between gap-x-3 text-neutral-500">
        <span className={status.done ? 'text-accent' : ''}>
          {status.done ? status.remainingText : `${status.currentText} · ${status.remainingText}`}
        </span>
        {status.daysLeft !== null && !status.done && (
          <span className={late ? 'text-red-300' : ''}>
            {late
              ? 'Fuera de plazo'
              : status.daysLeft === 0
                ? 'Hoy acaba'
                : `${status.daysLeft} días`}
          </span>
        )}
      </span>
    </span>
  );
}

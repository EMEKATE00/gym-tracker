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
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <p
          className={`font-cond min-w-0 truncate leading-tight font-bold ${compact ? 'text-base' : 'text-lg'}`}
        >
          {status.title}
        </p>
        <p className="label shrink-0 text-neutral-400">{pct} %</p>
      </div>
      <div
        className="mt-1.5 h-1.5 bg-line-strong"
        role="progressbar"
        aria-label={status.title}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
      >
        <div
          className="h-full bg-accent"
          style={{ width: `${Math.max(pct, status.progress > 0 ? 2 : 0)}%` }}
        />
      </div>
      <p className="label mt-1.5 flex flex-wrap justify-between gap-x-3 text-neutral-500">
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
      </p>
    </div>
  );
}

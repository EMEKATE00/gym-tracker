import type { Measure, WorkoutSet } from '../db/types';
import { formatSet } from '../lib/format';

export default function SetChips({
  sets,
  measure,
}: {
  sets: readonly WorkoutSet[];
  measure?: Measure;
}) {
  return (
    <span className="flex flex-wrap gap-1">
      {sets.map((s) => (
        <span
          key={s.id}
          className="rounded-xs border border-line-strong px-1.5 py-px font-mono text-xs text-neutral-300 tabular-nums"
        >
          {formatSet(s, measure)}
        </span>
      ))}
    </span>
  );
}

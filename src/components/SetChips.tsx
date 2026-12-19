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
    <span className="flex flex-wrap gap-1.5">
      {sets.map((s) => (
        <span key={s.id} className="rounded-md bg-surface-2 px-2 py-0.5 text-sm tabular-nums">
          {formatSet(s, measure)}
        </span>
      ))}
    </span>
  );
}

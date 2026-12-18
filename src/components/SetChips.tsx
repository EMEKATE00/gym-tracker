import type { WorkoutSet } from '../db/types';
import { formatSet } from '../lib/format';

export default function SetChips({ sets }: { sets: readonly WorkoutSet[] }) {
  return (
    <span className="flex flex-wrap gap-1.5">
      {sets.map((s) => (
        <span key={s.id} className="rounded-md bg-surface-2 px-2 py-0.5 text-sm tabular-nums">
          {formatSet(s)}
        </span>
      ))}
    </span>
  );
}

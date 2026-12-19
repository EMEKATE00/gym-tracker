import type { ExerciseTarget, Measure } from '../db/types';
import { formatClock, formatDistance } from './format';

/** "3 × 8–12", "3 × 10", "6 × 400 m", "3 × 30–45 s" */
export function formatTarget(
  t: Pick<ExerciseTarget, 'sets' | 'repsMin' | 'repsMax'>,
  measure: Measure = 'reps',
): string {
  const one = (n: number) =>
    measure === 'time' ? formatClock(n) : measure === 'distance' ? formatDistance(n) : String(n);
  let range: string;
  if (t.repsMin === t.repsMax) range = one(t.repsMin);
  else if (measure === 'reps') range = `${t.repsMin}–${t.repsMax}`;
  else {
    // "30–45 s" rather than "30 s–45 s" when both share the unit.
    const [a, b] = [one(t.repsMin), one(t.repsMax)];
    const unit = / (s|m|km|min)$/.exec(b)?.[0];
    range = unit && a.endsWith(unit) ? `${a.slice(0, -unit.length)}–${b}` : `${a}–${b}`;
  }
  return t.sets === 1 && measure !== 'reps' ? range : `${t.sets} × ${range}`;
}

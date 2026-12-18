import type { ExerciseTarget } from '../db/types';

/** "3 × 8–12" or "3 × 10" */
export function formatTarget(t: Pick<ExerciseTarget, 'sets' | 'repsMin' | 'repsMax'>): string {
  const reps = t.repsMin === t.repsMax ? `${t.repsMin}` : `${t.repsMin}–${t.repsMax}`;
  return `${t.sets} × ${reps}`;
}

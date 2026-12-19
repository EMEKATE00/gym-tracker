import type { Exercise, Workout, WorkoutSet } from '../db/types';
import { epley1RM, setVolume } from './calculations';

const HEADER = [
  'fecha',
  'entreno_id',
  'ejercicio',
  'grupo_muscular',
  'serie',
  'reps',
  'peso_kg',
  'rpe',
  'rm1_estimado_kg',
  'volumen_kg',
  'segundos',
  'metros',
];

export function csvCell(value: string | number | undefined): string {
  if (value === undefined) return '';
  const s = String(value);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

const round = (n: number) => Math.round(n * 100) / 100;

/** ISO local date "YYYY-MM-DD HH:mm" so spreadsheets sort it correctly. */
function isoLocal(ts: number): string {
  const d = new Date(ts);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

/** One row per set, ordered by workout date and set order. Comma-separated, dot decimals. */
export function setsToCsv(
  exercises: readonly Exercise[],
  workouts: readonly Workout[],
  sets: readonly WorkoutSet[],
): string {
  const exById = new Map(exercises.map((e) => [e.id, e]));
  const wById = new Map(workouts.map((w) => [w.id, w]));
  const rows = sets
    .filter((s) => wById.has(s.workoutId))
    .sort(
      (a, b) => wById.get(a.workoutId)!.date - wById.get(b.workoutId)!.date || a.order - b.order,
    );

  const setNumber = new Map<string, number>();
  const lines = rows.map((s) => {
    const key = `${s.workoutId}:${s.exerciseId}`;
    const n = (setNumber.get(key) ?? 0) + 1;
    setNumber.set(key, n);
    const ex = exById.get(s.exerciseId);
    return [
      isoLocal(wById.get(s.workoutId)!.date),
      s.workoutId,
      ex?.name ?? `#${s.exerciseId}`,
      ex?.muscleGroup ?? '',
      n,
      s.reps,
      s.weightKg,
      s.rpe,
      round(epley1RM(s.weightKg, s.reps)),
      round(setVolume(s)),
      s.seconds,
      s.meters,
    ]
      .map(csvCell)
      .join(',');
  });
  return [HEADER.join(','), ...lines].join('\n') + '\n';
}

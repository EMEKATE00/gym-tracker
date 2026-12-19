import type { ExerciseTarget, Routine, Workout, WorkoutSet } from '../db/types';

type SetLike = Pick<WorkoutSet, 'reps' | 'weightKg'>;

/** Estimated one-rep max using the Epley formula: weight × (1 + reps / 30). */
export function epley1RM(weightKg: number, reps: number): number {
  if (weightKg <= 0 || reps <= 0) return 0;
  return weightKg * (1 + reps / 30);
}

export function setVolume(set: SetLike): number {
  return set.reps * set.weightKg;
}

/** Σ reps × kg */
export function totalVolume(sets: readonly SetLike[]): number {
  return sets.reduce((sum, s) => sum + setVolume(s), 0);
}

export interface SessionStats {
  maxWeight: number;
  best1RM: number;
  volume: number;
}

export function sessionStats(sets: readonly SetLike[]): SessionStats {
  return {
    maxWeight: sets.reduce((max, s) => Math.max(max, s.weightKg), 0),
    best1RM: sets.reduce((max, s) => Math.max(max, epley1RM(s.weightKg, s.reps)), 0),
    volume: totalVolume(sets),
  };
}

export interface ProgressPoint extends SessionStats {
  workoutId: number;
  date: number;
}

/** One point per workout in which the exercise was performed, oldest first. */
export function exerciseProgress(
  exerciseId: number,
  workouts: readonly Workout[],
  sets: readonly WorkoutSet[],
): ProgressPoint[] {
  const byWorkout = new Map<number, WorkoutSet[]>();
  for (const s of sets) {
    if (s.exerciseId !== exerciseId) continue;
    const list = byWorkout.get(s.workoutId) ?? [];
    list.push(s);
    byWorkout.set(s.workoutId, list);
  }
  return workouts
    .filter((w) => byWorkout.has(w.id))
    .map((w) => ({ workoutId: w.id, date: w.date, ...sessionStats(byWorkout.get(w.id)!) }))
    .sort((a, b) => a.date - b.date);
}

export interface PersonalRecord {
  value: number;
  date: number;
  workoutId: number;
}

export interface PersonalRecords {
  maxWeight: PersonalRecord | null;
  best1RM: PersonalRecord | null;
  maxVolume: PersonalRecord | null;
}

/** Best value of each metric; on ties the earliest session keeps the record. */
export function personalRecords(points: readonly ProgressPoint[]): PersonalRecords {
  const best = (key: keyof SessionStats): PersonalRecord | null => {
    let rec: PersonalRecord | null = null;
    for (const p of points) {
      if (p[key] > 0 && (rec === null || p[key] > rec.value)) {
        rec = { value: p[key], date: p.date, workoutId: p.workoutId };
      }
    }
    return rec;
  };
  return { maxWeight: best('maxWeight'), best1RM: best('best1RM'), maxVolume: best('volume') };
}

export interface LastSession {
  workout: Workout;
  sets: WorkoutSet[];
}

/**
 * Sets of the most recent workout (other than `currentWorkoutId`) that started
 * before the current one and contains the exercise. Returns null if none.
 */
export function lastSessionForExercise(
  exerciseId: number,
  currentWorkoutId: number | null,
  workouts: readonly Workout[],
  sets: readonly WorkoutSet[],
  before = Number.POSITIVE_INFINITY,
): LastSession | null {
  const withExercise = new Set(
    sets.filter((s) => s.exerciseId === exerciseId).map((s) => s.workoutId),
  );
  const candidates = workouts
    .filter((w) => w.id !== currentWorkoutId && withExercise.has(w.id) && w.date < before)
    .sort((a, b) => b.date - a.date);
  const workout = candidates[0];
  if (!workout) return null;
  return {
    workout,
    sets: sets
      .filter((s) => s.workoutId === workout.id && s.exerciseId === exerciseId)
      .sort((a, b) => a.order - b.order),
  };
}

/** Exercise ids in the order they first appear in a workout. */
export function exerciseOrder(sets: readonly WorkoutSet[]): number[] {
  const seen = new Set<number>();
  for (const s of [...sets].sort((a, b) => a.order - b.order)) seen.add(s.exerciseId);
  return [...seen];
}

export interface WorkoutSummary {
  exerciseCount: number;
  setCount: number;
  volume: number;
}

export function workoutSummary(sets: readonly WorkoutSet[]): WorkoutSummary {
  return {
    exerciseCount: new Set(sets.map((s) => s.exerciseId)).size,
    setCount: sets.length,
    volume: totalVolume(sets),
  };
}

/** Next `order` value for a new set in a workout. */
export function nextOrder(sets: readonly Pick<WorkoutSet, 'order'>[]): number {
  return sets.reduce((max, s) => Math.max(max, s.order), -1) + 1;
}

/**
 * Exercises shown in a workout, in order: the planned list first, then any
 * exercise that only appears in the sets (workouts created before the list existed).
 */
export function workoutExercises(
  workout: Pick<Workout, 'exerciseIds'>,
  sets: readonly WorkoutSet[],
): number[] {
  const ids = [...new Set(workout.exerciseIds ?? [])];
  for (const id of exerciseOrder(sets)) if (!ids.includes(id)) ids.push(id);
  return ids;
}

export type SetValues = Pick<WorkoutSet, 'reps' | 'weightKg' | 'rpe' | 'seconds' | 'meters'>;

/** The recorded values of a set, without ids or order. */
export function setValues(s: SetValues): SetValues {
  const v: SetValues = { reps: s.reps, weightKg: s.weightKg };
  if (s.rpe !== undefined) v.rpe = s.rpe;
  if (s.seconds !== undefined) v.seconds = s.seconds;
  if (s.meters !== undefined) v.meters = s.meters;
  return v;
}

/** Weight added when the rep target was reached last time. */
export const PROGRESSION_INCREMENT_KG = 2.5;

export type SetSuggestion = SetValues & {
  /** True when the weight was raised because last time hit the top of the rep range. */
  increased?: boolean;
};

/**
 * Double progression: last time reached the top of the rep range in every
 * target set (with load), so it is time to add weight.
 */
export function reachedRepTarget(
  lastTimeSets: readonly WorkoutSet[],
  target: Pick<ExerciseTarget, 'sets' | 'repsMax'>,
): boolean {
  const work = [...lastTimeSets].sort((a, b) => a.order - b.order).slice(0, target.sets);
  return (
    work.length >= target.sets && work.every((s) => s.reps >= target.repsMax && s.weightKg > 0)
  );
}

/**
 * Values for the next set of an exercise: repeat the previous set of today or,
 * for the first set, the first set of last time (raising the weight if the rep
 * target was reached). Null if there is nothing to copy.
 */
export function suggestNextSet(
  todaySets: readonly WorkoutSet[],
  lastTimeSets: readonly WorkoutSet[] | undefined,
  target?: Pick<ExerciseTarget, 'sets' | 'repsMin' | 'repsMax'>,
): SetSuggestion | null {
  const previous = [...todaySets].sort((a, b) => a.order - b.order).at(-1);
  if (previous) return setValues(previous);

  const last = [...(lastTimeSets ?? [])].sort((a, b) => a.order - b.order);
  const first = last[0];
  if (!first) return null;
  if (target && reachedRepTarget(last, target)) {
    const top = Math.max(...last.slice(0, target.sets).map((s) => s.weightKg));
    return { reps: target.repsMin, weightKg: top + PROGRESSION_INCREMENT_KG, increased: true };
  }
  return setValues(first);
}

/** Index of the routine day that comes after the last finished workout of that routine. */
export function nextRoutineDayIndex(
  routine: Pick<Routine, 'id' | 'days'>,
  workouts: readonly Workout[],
): number {
  if (routine.days.length === 0) return 0;
  const last = workouts
    .filter((w) => w.routineId === routine.id && w.finishedAt !== undefined)
    .sort((a, b) => b.date - a.date)[0];
  if (last?.routineDayIndex === undefined) return 0;
  return (last.routineDayIndex + 1) % routine.days.length;
}

/** Exercise ids by the date they were last done, most recent first. */
export function recentExerciseIds(
  workouts: readonly Workout[],
  sets: readonly WorkoutSet[],
  limit = 8,
): number[] {
  const date = new Map(workouts.map((w) => [w.id, w.date]));
  const last = new Map<number, number>();
  for (const s of sets) {
    const d = date.get(s.workoutId);
    if (d !== undefined && d > (last.get(s.exerciseId) ?? -Infinity)) last.set(s.exerciseId, d);
  }
  return [...last.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([id]) => id);
}

/** Moves `id` one position up (-1) or down (+1). Returns a new array. */
export function moveItem<T>(list: readonly T[], item: T, delta: -1 | 1): T[] {
  const from = list.indexOf(item);
  const to = from + delta;
  if (from === -1 || to < 0 || to >= list.length) return [...list];
  const next = [...list];
  [next[from], next[to]] = [next[to]!, next[from]!];
  return next;
}

import type { Stored, Workout, WorkoutSet } from '../db/types';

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
  workouts: readonly Stored<Workout>[],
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
  workout: Stored<Workout>;
  sets: WorkoutSet[];
}

/**
 * Sets of the most recent workout (other than `currentWorkoutId`) that started
 * before the current one and contains the exercise. Returns null if none.
 */
export function lastSessionForExercise(
  exerciseId: number,
  currentWorkoutId: number | null,
  workouts: readonly Stored<Workout>[],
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

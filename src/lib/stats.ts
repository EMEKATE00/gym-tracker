import type { Exercise, Workout, WorkoutSet } from '../db/types';
import { setVolume } from './calculations';
import type { Muscle } from './muscles';
import { SECONDARY_WEIGHT } from './muscles';

const DAY_MS = 86_400_000;

/** Local midnight of the Monday of the week containing `ts`. */
export function startOfWeek(ts: number): number {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  const daysSinceMonday = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - daysSinceMonday);
  return d.getTime();
}

/** Local midnight of the day containing `ts`. */
export function startOfDay(ts: number): number {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** Week starts (Mondays) of the last `weeks` weeks, oldest first, ending with the current one. */
export function lastWeekStarts(now: number, weeks: number): number[] {
  const current = startOfWeek(now);
  return Array.from({ length: weeks }, (_, i) => {
    const d = new Date(current);
    d.setDate(d.getDate() - 7 * (weeks - 1 - i));
    return d.getTime();
  });
}

export interface WeekValue {
  weekStart: number;
  value: number;
}

/** Workouts that have at least one set. */
export function workoutsWithSets(workouts: readonly Workout[], sets: readonly WorkoutSet[]) {
  const ids = new Set(sets.map((s) => s.workoutId));
  return workouts.filter((w) => ids.has(w.id));
}

/** Sums `valueOf(workout)` into weekly buckets for the last `weeks` weeks. */
function perWeek(
  workouts: readonly Workout[],
  now: number,
  weeks: number,
  valueOf: (w: Workout) => number,
): WeekValue[] {
  const starts = lastWeekStarts(now, weeks);
  const totals = new Map(starts.map((s) => [s, 0]));
  for (const w of workouts) {
    const key = startOfWeek(w.date);
    if (totals.has(key)) totals.set(key, totals.get(key)! + valueOf(w));
  }
  return starts.map((weekStart) => ({ weekStart, value: totals.get(weekStart)! }));
}

export function workoutsPerWeek(
  workouts: readonly Workout[],
  sets: readonly WorkoutSet[],
  now: number,
  weeks = 12,
): WeekValue[] {
  return perWeek(workoutsWithSets(workouts, sets), now, weeks, () => 1);
}

/** Σ reps × kg per week. */
export function volumePerWeek(
  workouts: readonly Workout[],
  sets: readonly WorkoutSet[],
  now: number,
  weeks = 12,
): WeekValue[] {
  const byWorkout = new Map<number, number>();
  for (const s of sets)
    byWorkout.set(s.workoutId, (byWorkout.get(s.workoutId) ?? 0) + setVolume(s));
  return perWeek(workouts, now, weeks, (w) => byWorkout.get(w.id) ?? 0);
}

/** Effective sets per week for one muscle (primary 1, secondary ½). */
export function muscleSetsPerWeek(
  muscle: Muscle,
  workouts: readonly Workout[],
  sets: readonly WorkoutSet[],
  exercises: readonly Pick<Exercise, 'id' | 'primaryMuscles' | 'secondaryMuscles'>[],
  now: number,
  weeks = 12,
): WeekValue[] {
  const weight = new Map<number, number>();
  for (const e of exercises) {
    if (e.primaryMuscles.includes(muscle)) weight.set(e.id, 1);
    else if (e.secondaryMuscles.includes(muscle)) weight.set(e.id, SECONDARY_WEIGHT);
  }
  const byWorkout = new Map<number, number>();
  for (const s of sets) {
    const w = weight.get(s.exerciseId);
    if (w) byWorkout.set(s.workoutId, (byWorkout.get(s.workoutId) ?? 0) + w);
  }
  return perWeek(workouts, now, weeks, (w) => byWorkout.get(w.id) ?? 0);
}

export interface PeriodSummary {
  workouts: number;
  sets: number;
  volume: number;
  /** Average duration of finished workouts, null if none. */
  avgDurationMs: number | null;
}

/** Totals for workouts that started in [from, to). */
export function periodSummary(
  workouts: readonly Workout[],
  sets: readonly WorkoutSet[],
  from: number,
  to: number,
): PeriodSummary {
  const inRange = workoutsWithSets(workouts, sets).filter((w) => w.date >= from && w.date < to);
  const ids = new Set(inRange.map((w) => w.id));
  const periodSets = sets.filter((s) => ids.has(s.workoutId));
  const finished = inRange.filter((w) => w.finishedAt !== undefined);
  return {
    workouts: inRange.length,
    sets: periodSets.length,
    volume: periodSets.reduce((sum, s) => sum + setVolume(s), 0),
    avgDurationMs: finished.length
      ? finished.reduce((sum, w) => sum + (w.finishedAt! - w.date), 0) / finished.length
      : null,
  };
}

/** [start of this month, start of next month) and the previous month, in local time. */
export function monthRanges(now: number) {
  const d = new Date(now);
  const start = new Date(d.getFullYear(), d.getMonth(), 1).getTime();
  const next = new Date(d.getFullYear(), d.getMonth() + 1, 1).getTime();
  const prev = new Date(d.getFullYear(), d.getMonth() - 1, 1).getTime();
  return { current: [start, next] as const, previous: [prev, start] as const };
}

/**
 * Consecutive weeks with at least one workout, counting back from this week.
 * The current week does not break the streak while it is still empty.
 */
export function weekStreak(
  workouts: readonly Workout[],
  sets: readonly WorkoutSet[],
  now: number,
): number {
  const trained = new Set(workoutsWithSets(workouts, sets).map((w) => startOfWeek(w.date)));
  const week = new Date(startOfWeek(now));
  if (!trained.has(week.getTime())) week.setDate(week.getDate() - 7);
  let streak = 0;
  while (trained.has(week.getTime())) {
    streak++;
    week.setDate(week.getDate() - 7);
  }
  return streak;
}

export interface CalendarDay {
  date: number;
  sets: number;
  /** False for days after today (padding at the end of the current week). */
  inRange: boolean;
}

/** Grid of `weeks` columns × 7 days (Mon–Sun) ending with the current week, with sets per day. */
export function trainingCalendar(
  workouts: readonly Workout[],
  sets: readonly WorkoutSet[],
  now: number,
  weeks = 17,
): CalendarDay[][] {
  const dayOf = new Map(workouts.map((w) => [w.id, startOfDay(w.date)]));
  const perDay = new Map<number, number>();
  for (const s of sets) {
    const day = dayOf.get(s.workoutId);
    if (day !== undefined) perDay.set(day, (perDay.get(day) ?? 0) + 1);
  }
  const today = startOfDay(now);
  return lastWeekStarts(now, weeks).map((weekStart) =>
    Array.from({ length: 7 }, (_, i) => {
      const d = new Date(weekStart);
      d.setDate(d.getDate() + i);
      const date = d.getTime();
      return { date, sets: perDay.get(date) ?? 0, inRange: date <= today };
    }),
  );
}

/** 0 = rest … 4 = big session, for calendar shading. */
export function calendarLevel(setsInDay: number): number {
  if (setsInDay <= 0) return 0;
  if (setsInDay <= 8) return 1;
  if (setsInDay <= 16) return 2;
  if (setsInDay <= 24) return 3;
  return 4;
}

export { DAY_MS };

/** ISO-8601 week number (weeks start on Monday; week 1 holds the first Thursday). */
export function isoWeek(ts: number): number {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  // Thursday of this week decides the year.
  d.setDate(d.getDate() + 3 - ((d.getDay() + 6) % 7));
  const firstThursday = new Date(d.getFullYear(), 0, 4);
  firstThursday.setDate(firstThursday.getDate() + 3 - ((firstThursday.getDay() + 6) % 7));
  return 1 + Math.round((d.getTime() - firstThursday.getTime()) / (7 * DAY_MS));
}

export interface WeightTrend {
  latest: { date: number; kg: number };
  /** Change against the last log at least `days` days older than the latest; null if none. */
  delta: number | null;
  /** Logs of the last `days` days (oldest first), for a sparkline. */
  points: { date: number; kg: number }[];
}

/** Latest body weight and its change over the last `days` days. */
export function weightTrend(
  logs: readonly { date: number; bodyWeightKg: number }[],
  days = 30,
): WeightTrend | null {
  if (logs.length === 0) return null;
  const sorted = [...logs].sort((a, b) => a.date - b.date);
  const last = sorted.at(-1)!;
  const since = last.date - days * DAY_MS;
  const before = sorted.filter((l) => l.date <= since).at(-1);
  const points = sorted
    .filter((l) => l.date >= since)
    .map((l) => ({ date: l.date, kg: l.bodyWeightKg }));
  return {
    latest: { date: last.date, kg: last.bodyWeightKg },
    delta: before ? Math.round((last.bodyWeightKg - before.bodyWeightKg) * 10) / 10 : null,
    points,
  };
}

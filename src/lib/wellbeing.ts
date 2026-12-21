import type { JournalEntry, Workout, WorkoutSet } from '../db/types';
import { epley1RM } from './calculations';
import { dayKey } from './days';
import { formatNumber } from './format';

export const MOOD_LABELS = ['Fatal', 'Mal', 'Normal', 'Bien', 'Genial'] as const;
export const ENERGY_LABELS = ['Sin energía', 'Baja', 'Normal', 'Alta', 'A tope'] as const;
/** Hours of sleep that split "slept well" from "slept little". */
export const GOOD_SLEEP_HOURS = 7;
/** Minimum days in each group before an insight is shown. */
export const MIN_SAMPLE = 3;

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2;
};
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

/**
 * How well each workout went compared with your usual, per day: for every weighted exercise
 * done in at least two sessions, the session's best estimated 1RM divided by that exercise's
 * median; the workout score is the mean of those ratios (1 = a typical day, 1.05 = 5 % better).
 */
export function performanceByDay(
  workouts: readonly Workout[],
  sets: readonly WorkoutSet[],
): Map<string, number> {
  const dayOf = new Map<number, string>();
  for (const w of workouts) if (w.finishedAt !== undefined) dayOf.set(w.id, dayKey(w.date));

  // best 1RM per (exercise, workout)
  const best = new Map<number, Map<number, number>>();
  for (const s of sets) {
    if (!dayOf.has(s.workoutId) || s.weightKg <= 0 || s.reps <= 0) continue;
    const perWorkout = best.get(s.exerciseId) ?? new Map<number, number>();
    const v = epley1RM(s.weightKg, s.reps);
    perWorkout.set(s.workoutId, Math.max(perWorkout.get(s.workoutId) ?? 0, v));
    best.set(s.exerciseId, perWorkout);
  }

  const ratios = new Map<number, number[]>();
  for (const perWorkout of best.values()) {
    if (perWorkout.size < 2) continue;
    const typical = median([...perWorkout.values()]);
    for (const [workoutId, v] of perWorkout) {
      ratios.set(workoutId, [...(ratios.get(workoutId) ?? []), v / typical]);
    }
  }

  const byDay = new Map<string, number[]>();
  for (const [workoutId, rs] of ratios) {
    const day = dayOf.get(workoutId)!;
    byDay.set(day, [...(byDay.get(day) ?? []), mean(rs)]);
  }
  return new Map([...byDay].map(([d, xs]) => [d, mean(xs)]));
}

export interface Insight {
  id: 'sleep-performance' | 'training-mood' | 'sleep-energy';
  text: string;
  /** "12 vs 5 días". */
  basis: string;
}

const pct = (r: number) => `${formatNumber(Math.abs(Math.round(r * 100)))} %`;

/** Patterns between sleep, mood, energy and training; only those with enough days behind. */
export function findInsights(
  journal: readonly JournalEntry[],
  performance: ReadonlyMap<string, number>,
  trainedDays: ReadonlySet<string>,
): Insight[] {
  const out: Insight[] = [];
  const slept = journal.filter((e) => e.sleepHours !== undefined);
  const wellRested = (e: JournalEntry) => e.sleepHours! >= GOOD_SLEEP_HOURS;

  // 1. Sleep → performance
  const perfGood: number[] = [];
  const perfLow: number[] = [];
  for (const e of slept) {
    const p = performance.get(e.day);
    if (p !== undefined) (wellRested(e) ? perfGood : perfLow).push(p);
  }
  if (perfGood.length >= MIN_SAMPLE && perfLow.length >= MIN_SAMPLE) {
    const diff = mean(perfGood) / mean(perfLow) - 1;
    out.push({
      id: 'sleep-performance',
      text:
        Math.abs(diff) < 0.02
          ? `Dormir ${GOOD_SLEEP_HOURS} h o más apenas cambia tu fuerza en el gym.`
          : diff > 0
            ? `Cuando duermes ${GOOD_SLEEP_HOURS} h o más levantas un ${pct(diff)} más.`
            : `Curioso: con menos de ${GOOD_SLEEP_HOURS} h de sueño levantas un ${pct(diff)} más.`,
      basis: `${perfGood.length} vs ${perfLow.length} entrenos`,
    });
  }

  // 2. Training → mood
  const moodTrain: number[] = [];
  const moodRest: number[] = [];
  for (const e of journal) {
    if (e.mood !== undefined) (trainedDays.has(e.day) ? moodTrain : moodRest).push(e.mood);
  }
  if (moodTrain.length >= MIN_SAMPLE && moodRest.length >= MIN_SAMPLE) {
    const [a, b] = [mean(moodTrain), mean(moodRest)];
    out.push({
      id: 'training-mood',
      text:
        Math.abs(a - b) < 0.2
          ? 'Tu ánimo es parecido entrenes o no.'
          : a > b
            ? `Los días que entrenas tu ánimo sube: ${formatNumber(Math.round(a * 10) / 10)} frente a ${formatNumber(Math.round(b * 10) / 10)} sobre 5.`
            : `Los días que entrenas tu ánimo es algo más bajo: ${formatNumber(Math.round(a * 10) / 10)} frente a ${formatNumber(Math.round(b * 10) / 10)}.`,
      basis: `${moodTrain.length} vs ${moodRest.length} días`,
    });
  }

  // 3. Sleep → energy
  const energyGood = slept
    .filter((e) => wellRested(e) && e.energy !== undefined)
    .map((e) => e.energy!);
  const energyLow = slept
    .filter((e) => !wellRested(e) && e.energy !== undefined)
    .map((e) => e.energy!);
  if (energyGood.length >= MIN_SAMPLE && energyLow.length >= MIN_SAMPLE) {
    const [a, b] = [mean(energyGood), mean(energyLow)];
    out.push({
      id: 'sleep-energy',
      text:
        Math.abs(a - b) < 0.2
          ? 'Tu energía no depende mucho de lo que duermes.'
          : `Con ${GOOD_SLEEP_HOURS} h o más de sueño tu energía es de ${formatNumber(Math.round(a * 10) / 10)} sobre 5; con menos, ${formatNumber(Math.round(b * 10) / 10)}.`,
      basis: `${energyGood.length} vs ${energyLow.length} días`,
    });
  }
  return out;
}

/** Average of a field over the entries that have it, or null. */
export function averageOf(
  entries: readonly JournalEntry[],
  key: 'mood' | 'energy' | 'sleepHours',
): number | null {
  const xs = entries.map((e) => e[key]).filter((v): v is number => v !== undefined);
  return xs.length ? mean(xs) : null;
}

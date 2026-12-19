import type { Measure, Workout, WorkoutSet } from '../db/types';
import { epley1RM, type PersonalRecord } from './calculations';
import { formatDistance, formatInt, formatKg, formatVolume } from './format';

/**
 * Progress metrics per kind of exercise. Weighted rep exercises keep weight / 1RM / volume;
 * bodyweight ones track reps; time and distance exercises track their own units (and pace).
 */
export type MetricKey =
  | 'maxWeight'
  | 'best1RM'
  | 'volume'
  | 'maxReps'
  | 'totalReps'
  | 'maxSeconds'
  | 'totalSeconds'
  | 'maxMeters'
  | 'totalMeters'
  | 'bestPace';

export type MetricKind = 'kg' | 'volume' | 'reps' | 'time' | 'distance' | 'pace';

export interface MetricDef {
  key: MetricKey;
  /** Short label for the selector. */
  label: string;
  /** Chart title. */
  title: string;
  /** Personal-record tile label. */
  record: string;
  kind: MetricKind;
  /** Lower is better (pace). */
  lowerIsBetter?: boolean;
}

export const METRIC_DEFS: Record<MetricKey, MetricDef> = {
  maxWeight: {
    key: 'maxWeight',
    label: 'Peso máx.',
    title: 'Peso máximo por sesión',
    record: 'Mayor peso',
    kind: 'kg',
  },
  best1RM: {
    key: 'best1RM',
    label: '1RM est.',
    title: '1RM estimado (Epley) por sesión',
    record: 'Mejor 1RM est.',
    kind: 'kg',
  },
  volume: {
    key: 'volume',
    label: 'Volumen',
    title: 'Volumen por sesión (reps × kg)',
    record: 'Mayor volumen',
    kind: 'volume',
  },
  maxReps: {
    key: 'maxReps',
    label: 'Máx. reps',
    title: 'Máximo de repeticiones en una serie',
    record: 'Más reps',
    kind: 'reps',
  },
  totalReps: {
    key: 'totalReps',
    label: 'Reps totales',
    title: 'Repeticiones totales por sesión',
    record: 'Más reps totales',
    kind: 'reps',
  },
  maxSeconds: {
    key: 'maxSeconds',
    label: 'Serie más larga',
    title: 'Serie más larga por sesión',
    record: 'Serie más larga',
    kind: 'time',
  },
  totalSeconds: {
    key: 'totalSeconds',
    label: 'Tiempo total',
    title: 'Tiempo total por sesión',
    record: 'Más tiempo',
    kind: 'time',
  },
  maxMeters: {
    key: 'maxMeters',
    label: 'Más larga',
    title: 'Distancia más larga en una serie',
    record: 'Más larga',
    kind: 'distance',
  },
  totalMeters: {
    key: 'totalMeters',
    label: 'Distancia',
    title: 'Distancia total por sesión',
    record: 'Más distancia',
    kind: 'distance',
  },
  bestPace: {
    key: 'bestPace',
    label: 'Ritmo',
    title: 'Mejor ritmo por sesión (min/km, arriba es más rápido)',
    record: 'Mejor ritmo',
    kind: 'pace',
    lowerIsBetter: true,
  },
};

type MetricSet = Pick<WorkoutSet, 'reps' | 'weightKg' | 'seconds' | 'meters'>;

/** Metrics that make sense for an exercise, given what has been logged for it. */
export function metricsFor(measure: Measure, sets: readonly MetricSet[]): MetricDef[] {
  const weighted = sets.some((s) => s.weightKg > 0);
  let keys: MetricKey[];
  if (measure === 'time') {
    keys = ['maxSeconds', 'totalSeconds'];
    if (weighted) keys.push('maxWeight');
  } else if (measure === 'distance') {
    keys = ['totalMeters', 'maxMeters'];
    if (sets.some((s) => (s.meters ?? 0) > 0 && (s.seconds ?? 0) > 0)) keys.push('bestPace');
    if (weighted) keys.push('maxWeight');
  } else {
    keys = weighted ? ['best1RM', 'maxWeight', 'volume'] : ['maxReps', 'totalReps'];
  }
  return keys.map((k) => METRIC_DEFS[k]);
}

const maxOf = (values: number[]) => values.reduce((m, v) => Math.max(m, v), 0);
const sumOf = (values: number[]) => values.reduce((s, v) => s + v, 0);

/** Session value of a metric; null when that session has nothing to measure. */
export function sessionValue(key: MetricKey, sets: readonly MetricSet[]): number | null {
  let v: number;
  switch (key) {
    case 'maxWeight':
      v = maxOf(sets.map((s) => s.weightKg));
      break;
    case 'best1RM':
      v = maxOf(sets.map((s) => epley1RM(s.weightKg, s.reps)));
      break;
    case 'volume':
      v = sumOf(sets.map((s) => s.reps * s.weightKg));
      break;
    case 'maxReps':
      v = maxOf(sets.map((s) => s.reps));
      break;
    case 'totalReps':
      v = sumOf(sets.map((s) => s.reps));
      break;
    case 'maxSeconds':
      v = maxOf(sets.map((s) => s.seconds ?? 0));
      break;
    case 'totalSeconds':
      v = sumOf(sets.map((s) => s.seconds ?? 0));
      break;
    case 'maxMeters':
      v = maxOf(sets.map((s) => s.meters ?? 0));
      break;
    case 'totalMeters':
      v = sumOf(sets.map((s) => s.meters ?? 0));
      break;
    case 'bestPace': {
      // Seconds per km; the fastest set of the session.
      const paces = sets
        .filter((s) => (s.meters ?? 0) > 0 && (s.seconds ?? 0) > 0)
        .map((s) => s.seconds! / (s.meters! / 1000));
      return paces.length ? Math.min(...paces) : null;
    }
  }
  return v > 0 ? v : null;
}

export interface MetricPoint {
  workoutId: number;
  date: number;
  value: number;
}

/** One point per workout with a value for the metric, oldest first. */
export function metricSeries(
  key: MetricKey,
  exerciseId: number,
  workouts: readonly Workout[],
  sets: readonly WorkoutSet[],
): MetricPoint[] {
  const byWorkout = new Map<number, WorkoutSet[]>();
  for (const s of sets) {
    if (s.exerciseId !== exerciseId) continue;
    const list = byWorkout.get(s.workoutId) ?? [];
    list.push(s);
    byWorkout.set(s.workoutId, list);
  }
  const points: MetricPoint[] = [];
  for (const w of workouts) {
    const list = byWorkout.get(w.id);
    if (!list) continue;
    const value = sessionValue(key, list);
    if (value !== null) points.push({ workoutId: w.id, date: w.date, value });
  }
  return points.sort((a, b) => a.date - b.date);
}

/** Best point of a series (lowest for pace); on ties the earliest session keeps it. */
export function bestPoint(def: MetricDef, points: readonly MetricPoint[]): PersonalRecord | null {
  let rec: PersonalRecord | null = null;
  for (const p of points) {
    const better = rec === null || (def.lowerIsBetter ? p.value < rec.value : p.value > rec.value);
    if (better) rec = { value: p.value, date: p.date, workoutId: p.workoutId };
  }
  return rec;
}

/** "45 s" under a minute, otherwise "m:ss" / "h:mm:ss" (never "4 min"), so values compare at a glance. */
function clock(seconds: number): string {
  const t = Math.round(seconds);
  if (t < 60) return `${t} s`;
  const pad = (n: number) => String(n).padStart(2, '0');
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  return h > 0 ? `${h}:${pad(m)}:${pad(t % 60)}` : `${m}:${pad(t % 60)}`;
}

/** "82,5 kg", "12.340 kg", "15 reps", "1:30", "5 km", "4:45 /km" */
export function formatMetric(kind: MetricKind, value: number): string {
  switch (kind) {
    case 'kg':
      return formatKg(Math.round(value * 10) / 10);
    case 'volume':
      return formatVolume(value);
    case 'reps':
      return `${formatInt(value)} reps`;
    case 'time':
      return clock(value);
    case 'distance':
      return formatDistance(value);
    case 'pace':
      return `${value < 60 ? `0:${String(Math.round(value)).padStart(2, '0')}` : clock(value)} /km`;
  }
}

/** Compact axis tick: no units, times as m:ss, distances in km when large. */
export function formatMetricTick(kind: MetricKind, value: number): string {
  switch (kind) {
    case 'time':
    case 'pace': {
      const t = Math.round(value);
      return t < 60 ? `${t}s` : `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
    }
    case 'distance':
      return formatDistance(value).replace(' ', '');
    default:
      return formatInt(value);
  }
}

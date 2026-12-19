import { describe, expect, it } from 'vitest';
import {
  METRIC_DEFS,
  bestPoint,
  formatMetric,
  formatMetricTick,
  metricSeries,
  metricsFor,
  sessionValue,
} from './exerciseMetrics';
import type { Workout, WorkoutSet } from '../db/types';

const DAY = 86_400_000;
const workouts: Workout[] = [
  { id: 1, date: 1 * DAY, finishedAt: 1 * DAY + 3600 },
  { id: 2, date: 3 * DAY, finishedAt: 3 * DAY + 3600 },
  { id: 3, date: 5 * DAY },
];
const BENCH = 10;
const RUN = 30;
let nextId = 1;
const set = (
  workoutId: number,
  exerciseId: number,
  extra: Partial<WorkoutSet> & Pick<WorkoutSet, 'reps' | 'weightKg'>,
): WorkoutSet => ({ id: nextId++, workoutId, exerciseId, order: nextId, ...extra });

const sets: WorkoutSet[] = [
  set(1, BENCH, { reps: 8, weightKg: 80 }),
  set(1, BENCH, { reps: 6, weightKg: 85 }),
  set(2, BENCH, { reps: 5, weightKg: 90 }),
  set(2, BENCH, { reps: 8, weightKg: 80 }),
  set(3, BENCH, { reps: 8, weightKg: 82.5 }),
  // Intervals: 400 m reps, one without a time.
  set(1, RUN, { reps: 0, weightKg: 0, meters: 400, seconds: 100 }),
  set(1, RUN, { reps: 0, weightKg: 0, meters: 400 }),
  set(2, RUN, { reps: 0, weightKg: 0, meters: 1000, seconds: 240 }),
];

describe('metricsFor', () => {
  it('keeps weight metrics for weighted rep exercises', () => {
    expect(metricsFor('reps', sets).map((m) => m.key)).toEqual(['best1RM', 'maxWeight', 'volume']);
  });
  it('uses reps for bodyweight exercises', () => {
    expect(metricsFor('reps', [{ reps: 12, weightKg: 0 }]).map((m) => m.key)).toEqual([
      'maxReps',
      'totalReps',
    ]);
  });
  it('uses seconds for time exercises, plus weight when loaded', () => {
    expect(metricsFor('time', [{ reps: 0, weightKg: 0, seconds: 60 }]).map((m) => m.key)).toEqual([
      'maxSeconds',
      'totalSeconds',
    ]);
    expect(metricsFor('time', [{ reps: 0, weightKg: 10, seconds: 60 }]).at(-1)?.key).toBe(
      'maxWeight',
    );
  });
  it('adds pace for distance exercises only when a time was logged', () => {
    expect(
      metricsFor('distance', [{ reps: 0, weightKg: 0, meters: 5000 }]).map((m) => m.key),
    ).toEqual(['totalMeters', 'maxMeters']);
    expect(
      metricsFor(
        'distance',
        sets.filter((s) => s.exerciseId === RUN),
      ).map((m) => m.key),
    ).toEqual(['totalMeters', 'maxMeters', 'bestPace']);
  });
});

describe('sessionValue', () => {
  it('computes max weight, best 1RM and volume', () => {
    const s = [
      { reps: 10, weightKg: 100 },
      { reps: 1, weightKg: 120 },
    ];
    expect(sessionValue('maxWeight', s)).toBe(120);
    expect(sessionValue('best1RM', s)).toBeCloseTo(133.333, 3);
    expect(sessionValue('volume', s)).toBe(1120);
    expect(sessionValue('totalReps', s)).toBe(11);
  });
  it('computes time, distance and the fastest pace', () => {
    const run = sets.filter((s) => s.exerciseId === RUN && s.workoutId === 1);
    expect(sessionValue('totalMeters', run)).toBe(800);
    expect(sessionValue('maxMeters', run)).toBe(400);
    expect(sessionValue('totalSeconds', run)).toBe(100);
    expect(sessionValue('bestPace', run)).toBe(250); // 100 s / 0,4 km
  });
  it('returns null when the session has nothing to measure', () => {
    expect(sessionValue('maxSeconds', [{ reps: 8, weightKg: 0 }])).toBeNull();
    expect(sessionValue('bestPace', [{ reps: 0, weightKg: 0, meters: 400 }])).toBeNull();
    expect(sessionValue('best1RM', [{ reps: 0, weightKg: 0, meters: 400 }])).toBeNull();
  });
});

describe('metricSeries and bestPoint', () => {
  it('returns one point per workout, oldest first', () => {
    const points = metricSeries('maxWeight', BENCH, [...workouts].reverse(), sets);
    expect(points.map((p) => [p.workoutId, p.value])).toEqual([
      [1, 85],
      [2, 90],
      [3, 82.5],
    ]);
    expect(metricSeries('maxWeight', 999, workouts, sets)).toEqual([]);
  });
  it('finds the best value; lower wins for pace', () => {
    const vol = metricSeries('volume', BENCH, workouts, sets);
    expect(bestPoint(METRIC_DEFS.volume, vol)).toMatchObject({ value: 1150, workoutId: 1 });
    const pace = metricSeries('bestPace', RUN, workouts, sets);
    expect(pace.map((p) => p.value)).toEqual([250, 240]);
    expect(bestPoint(METRIC_DEFS.bestPace, pace)).toMatchObject({ value: 240, workoutId: 2 });
  });
  it('keeps the earliest session on ties and null without data', () => {
    const pts = [
      { workoutId: 1, date: 1, value: 50 },
      { workoutId: 2, date: 2, value: 50 },
    ];
    expect(bestPoint(METRIC_DEFS.maxWeight, pts)?.workoutId).toBe(1);
    expect(bestPoint(METRIC_DEFS.maxWeight, [])).toBeNull();
  });
});

describe('formatMetric', () => {
  it('formats each kind with its unit', () => {
    expect(formatMetric('kg', 82.54)).toBe('82,5 kg');
    expect(formatMetric('reps', 15)).toBe('15 reps');
    expect(formatMetric('time', 90)).toBe('1:30');
    expect(formatMetric('distance', 5000)).toBe('5 km');
    expect(formatMetric('pace', 285)).toBe('4:45 /km');
    expect(formatMetric('time', 60)).toBe('1:00');
    expect(formatMetric('time', 45)).toBe('45 s');
    expect(formatMetric('pace', 240)).toBe('4:00 /km');
    expect(formatMetricTick('pace', 285)).toBe('4:45');
    expect(formatMetricTick('time', 45)).toBe('45s');
    expect(formatMetricTick('distance', 1500)).toBe('1,5km');
  });
});

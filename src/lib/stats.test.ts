import { describe, expect, it } from 'vitest';
import {
  calendarLevel,
  lastWeekStarts,
  monthRanges,
  muscleSetsPerWeek,
  periodSummary,
  startOfWeek,
  trainingCalendar,
  volumePerWeek,
  weekStreak,
  workoutsPerWeek,
  isoWeek,
  weightTrend,
} from './stats';
import type { Workout, WorkoutSet } from '../db/types';

// Thursday 17 Dec 2026, 18:00 local
const NOW = new Date(2026, 11, 17, 18).getTime();
const at = (y: number, m: number, d: number, h = 10) => new Date(y, m, d, h).getTime();

const workouts: Workout[] = [
  { id: 1, date: at(2026, 11, 14), finishedAt: at(2026, 11, 14, 11) }, // Mon this week
  { id: 2, date: at(2026, 11, 16), finishedAt: at(2026, 11, 16, 11) }, // Wed this week
  { id: 3, date: at(2026, 11, 9), finishedAt: at(2026, 11, 9, 12) }, // Wed last week
  { id: 4, date: at(2026, 10, 25) }, // Wed 3 weeks ago, unfinished
  { id: 5, date: at(2026, 11, 15) }, // no sets: ignored
];
let n = 1;
const set = (workoutId: number, exerciseId: number, reps = 10, weightKg = 50): WorkoutSet => ({
  id: n++,
  workoutId,
  exerciseId,
  order: n,
  reps,
  weightKg,
});
const sets: WorkoutSet[] = [
  set(1, 1),
  set(1, 1),
  set(2, 2),
  set(3, 1),
  set(3, 2),
  set(3, 2),
  set(4, 1, 5, 100),
];
const exercises = [
  { id: 1, primaryMuscles: ['pecho' as const], secondaryMuscles: ['triceps' as const] },
  { id: 2, primaryMuscles: ['triceps' as const], secondaryMuscles: [] },
];

describe('weeks', () => {
  it('starts weeks on Monday at local midnight', () => {
    expect(startOfWeek(NOW)).toBe(new Date(2026, 11, 14).getTime());
    expect(startOfWeek(new Date(2026, 11, 20, 23).getTime())).toBe(
      new Date(2026, 11, 14).getTime(),
    );
  });
  it('lists the last N week starts, oldest first', () => {
    const weeks = lastWeekStarts(NOW, 3);
    expect(weeks.map((w) => new Date(w).getDate())).toEqual([30, 7, 14]);
  });
});

describe('per-week series', () => {
  it('counts workouts with sets per week', () => {
    expect(workoutsPerWeek(workouts, sets, NOW, 4).map((w) => w.value)).toEqual([1, 0, 1, 2]);
  });
  it('sums volume per week', () => {
    expect(volumePerWeek(workouts, sets, NOW, 2).map((w) => w.value)).toEqual([1500, 1500]);
  });
  it('counts effective sets for one muscle', () => {
    expect(
      muscleSetsPerWeek('triceps', workouts, sets, exercises, NOW, 2).map((w) => w.value),
    ).toEqual([2.5, 2]);
  });
});

describe('periodSummary', () => {
  it('totals a date range', () => {
    const { current } = monthRanges(NOW);
    const s = periodSummary(workouts, sets, current[0], current[1]);
    expect(s).toMatchObject({ workouts: 3, sets: 6, volume: 3000 });
    expect(s.avgDurationMs).toBeCloseTo((3600000 + 3600000 + 7200000) / 3);
  });
  it('handles the previous month and empty periods', () => {
    const { previous } = monthRanges(NOW);
    expect(periodSummary(workouts, sets, previous[0], previous[1])).toEqual({
      workouts: 1,
      sets: 1,
      volume: 500,
      avgDurationMs: null,
    });
  });
});

describe('weekStreak', () => {
  it('counts consecutive weeks back from this week', () => {
    expect(weekStreak(workouts, sets, NOW)).toBe(2);
  });
  it('does not break while the current week is still empty', () => {
    const nextMonday = new Date(2026, 11, 21, 9).getTime();
    expect(weekStreak(workouts, sets, nextMonday)).toBe(2);
    expect(weekStreak([], [], NOW)).toBe(0);
  });
});

describe('trainingCalendar', () => {
  it('builds weeks × 7 days with sets per day', () => {
    const grid = trainingCalendar(workouts, sets, NOW, 2);
    expect(grid).toHaveLength(2);
    expect(grid[1]!.map((d) => d.sets)).toEqual([2, 0, 1, 0, 0, 0, 0]);
    expect(grid[1]!.map((d) => d.inRange)).toEqual([true, true, true, true, false, false, false]);
    expect(grid[0]![2]!.sets).toBe(3);
  });
  it('shades by sets', () => {
    expect([0, 1, 8, 9, 16, 24, 25].map(calendarLevel)).toEqual([0, 1, 1, 2, 2, 3, 4]);
  });
});

describe('isoWeek', () => {
  it('numbers weeks from the one with the first Thursday', () => {
    expect(isoWeek(new Date(2026, 11, 19).getTime())).toBe(51);
    expect(isoWeek(new Date(2026, 0, 1).getTime())).toBe(1); // Thursday
    expect(isoWeek(new Date(2027, 0, 1).getTime())).toBe(53); // Friday of 2026-W53
    expect(isoWeek(new Date(2024, 11, 30).getTime())).toBe(1); // Monday of 2025-W01
  });
});

describe('weightTrend', () => {
  const D = 86_400_000;
  it('returns the latest weight and the change over the period', () => {
    const t = weightTrend([
      { date: 40 * D, bodyWeightKg: 79 },
      { date: 0, bodyWeightKg: 81 },
      { date: 5 * D, bodyWeightKg: 80.6 },
      { date: 20 * D, bodyWeightKg: 80 },
    ]);
    expect(t?.latest).toEqual({ date: 40 * D, kg: 79 });
    expect(t?.delta).toBe(-1.6); // vs day 5, the last log ≥ 30 days before
    expect(t?.points.map((p) => p.kg)).toEqual([80, 79]);
  });
  it('has no change without an old enough log, and nothing without logs', () => {
    expect(weightTrend([{ date: 0, bodyWeightKg: 80 }])?.delta).toBeNull();
    expect(weightTrend([])).toBeNull();
  });
});

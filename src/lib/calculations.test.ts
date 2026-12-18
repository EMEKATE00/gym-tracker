import { describe, expect, it } from 'vitest';
import {
  epley1RM,
  exerciseOrder,
  exerciseProgress,
  lastSessionForExercise,
  moveItem,
  nextRoutineDayIndex,
  reachedRepTarget,
  nextOrder,
  recentExerciseIds,
  suggestNextSet,
  personalRecords,
  sessionStats,
  totalVolume,
  workoutExercises,
  workoutSummary,
} from './calculations';
import type { Workout, WorkoutSet } from '../db/types';

const DAY = 86_400_000;
const workouts: Workout[] = [
  { id: 1, date: 1 * DAY, finishedAt: 1 * DAY + 3600 },
  { id: 2, date: 3 * DAY, finishedAt: 3 * DAY + 3600 },
  { id: 3, date: 5 * DAY }, // in progress
];
const BENCH = 10;
const SQUAT = 20;
let nextId = 1;
const set = (
  workoutId: number,
  exerciseId: number,
  order: number,
  reps: number,
  weightKg: number,
) => ({ id: nextId++, workoutId, exerciseId, order, reps, weightKg }) satisfies WorkoutSet;

const sets: WorkoutSet[] = [
  set(1, BENCH, 0, 8, 80),
  set(1, BENCH, 1, 6, 85),
  set(1, SQUAT, 2, 5, 100),
  set(2, SQUAT, 0, 5, 110),
  set(2, BENCH, 2, 5, 90),
  set(2, BENCH, 1, 8, 80),
  set(3, BENCH, 0, 8, 82.5),
];

describe('epley1RM', () => {
  it('applies weight × (1 + reps/30)', () => {
    expect(epley1RM(100, 10)).toBeCloseTo(133.333, 3);
    expect(epley1RM(60, 30)).toBe(120);
  });
  it('returns 0 for empty or invalid sets', () => {
    expect(epley1RM(0, 10)).toBe(0);
    expect(epley1RM(100, 0)).toBe(0);
  });
});

describe('volume and session stats', () => {
  it('sums reps × kg', () => {
    expect(
      totalVolume([
        { reps: 10, weightKg: 50 },
        { reps: 5, weightKg: 100 },
      ]),
    ).toBe(1000);
    expect(totalVolume([])).toBe(0);
  });
  it('computes max weight, best 1RM and volume', () => {
    const stats = sessionStats([
      { reps: 10, weightKg: 100 },
      { reps: 1, weightKg: 120 },
    ]);
    expect(stats.maxWeight).toBe(120);
    expect(stats.best1RM).toBeCloseTo(133.333, 3);
    expect(stats.volume).toBe(1120);
  });
});

describe('exerciseProgress', () => {
  it('returns one point per workout, oldest first', () => {
    const points = exerciseProgress(BENCH, [...workouts].reverse(), sets);
    expect(points.map((p) => p.workoutId)).toEqual([1, 2, 3]);
    expect(points[0]).toMatchObject({ maxWeight: 85, volume: 8 * 80 + 6 * 85 });
    expect(points[1]!.maxWeight).toBe(90);
  });
  it('ignores workouts without the exercise', () => {
    expect(exerciseProgress(999, workouts, sets)).toEqual([]);
  });
});

describe('personalRecords', () => {
  it('finds the best value of each metric', () => {
    const pr = personalRecords(exerciseProgress(BENCH, workouts, sets));
    expect(pr.maxWeight).toMatchObject({ value: 90, workoutId: 2 });
    expect(pr.best1RM).toMatchObject({ value: 105, workoutId: 2 }); // 90 × (1 + 5/30)
    expect(pr.maxVolume).toMatchObject({ value: 1150, workoutId: 1 });
  });
  it('keeps the earliest session on ties', () => {
    const pr = personalRecords([
      { workoutId: 1, date: 1, maxWeight: 50, best1RM: 60, volume: 100 },
      { workoutId: 2, date: 2, maxWeight: 50, best1RM: 60, volume: 100 },
    ]);
    expect(pr.maxWeight?.workoutId).toBe(1);
  });
  it('returns null when there is no data', () => {
    expect(personalRecords([])).toEqual({ maxWeight: null, best1RM: null, maxVolume: null });
  });
});

describe('lastSessionForExercise', () => {
  it('returns the most recent previous workout with the exercise, sets in order', () => {
    const last = lastSessionForExercise(BENCH, 3, workouts, sets);
    expect(last?.workout.id).toBe(2);
    expect(last?.sets.map((s) => s.weightKg)).toEqual([80, 90]);
  });
  it('skips workouts that do not contain the exercise', () => {
    const last = lastSessionForExercise(SQUAT, 3, workouts, sets);
    expect(last?.workout.id).toBe(2);
  });
  it('only considers workouts before the given date', () => {
    const last = lastSessionForExercise(BENCH, 2, workouts, sets, 3 * DAY);
    expect(last?.workout.id).toBe(1);
  });
  it('returns null the first time an exercise is done', () => {
    expect(lastSessionForExercise(BENCH, 1, workouts, sets, 1 * DAY)).toBeNull();
  });
});

describe('workout helpers', () => {
  it('orders exercises by first appearance', () => {
    expect(exerciseOrder(sets.filter((s) => s.workoutId === 2))).toEqual([SQUAT, BENCH]);
  });
  it('summarises a workout', () => {
    expect(workoutSummary(sets.filter((s) => s.workoutId === 1))).toEqual({
      exerciseCount: 2,
      setCount: 3,
      volume: 640 + 510 + 500,
    });
  });
  it('computes the next order', () => {
    expect(nextOrder([])).toBe(0);
    expect(nextOrder([{ order: 0 }, { order: 4 }])).toBe(5);
  });
});

describe('workoutExercises', () => {
  const w2 = sets.filter((s) => s.workoutId === 2);
  it('falls back to the order of the sets for old workouts', () => {
    expect(workoutExercises({}, w2)).toEqual([SQUAT, BENCH]);
  });
  it('keeps the planned order, including exercises without sets', () => {
    expect(workoutExercises({ exerciseIds: [BENCH, 99, SQUAT] }, w2)).toEqual([BENCH, 99, SQUAT]);
  });
  it('appends exercises that have sets but are not planned', () => {
    expect(workoutExercises({ exerciseIds: [99] }, w2)).toEqual([99, SQUAT, BENCH]);
  });
});

describe('suggestNextSet', () => {
  const last = sets.filter((s) => s.workoutId === 2 && s.exerciseId === BENCH);
  it('copies the first set of last time for the first set', () => {
    expect(suggestNextSet([], last)).toEqual({ reps: 8, weightKg: 80, rpe: undefined });
  });
  it('copies the previous set of today afterwards', () => {
    const today = [set(3, BENCH, 0, 6, 85), set(3, BENCH, 1, 5, 87.5)];
    expect(suggestNextSet(today, last)).toMatchObject({ reps: 5, weightKg: 87.5 });
  });
  it('returns null the first time ever', () => {
    expect(suggestNextSet([], undefined)).toBeNull();
  });
});

describe('recentExerciseIds', () => {
  it('orders by the last date each exercise was done', () => {
    expect(recentExerciseIds(workouts, sets)).toEqual([BENCH, SQUAT]);
    expect(recentExerciseIds(workouts, sets, 1)).toEqual([BENCH]);
  });
});

describe('moveItem', () => {
  it('moves up and down within bounds', () => {
    expect(moveItem([1, 2, 3], 3, -1)).toEqual([1, 3, 2]);
    expect(moveItem([1, 2, 3], 1, 1)).toEqual([2, 1, 3]);
    expect(moveItem([1, 2, 3], 1, -1)).toEqual([1, 2, 3]);
  });
});

describe('progression', () => {
  const lastTime = [set(9, BENCH, 0, 10, 60), set(9, BENCH, 1, 10, 60), set(9, BENCH, 2, 12, 60)];
  const target = { sets: 3, repsMin: 8, repsMax: 10 };

  it('detects when every target set reached the top of the range', () => {
    expect(reachedRepTarget(lastTime, target)).toBe(true);
    expect(reachedRepTarget(lastTime.slice(0, 2), target)).toBe(false);
    expect(reachedRepTarget([...lastTime.slice(0, 2), set(9, BENCH, 2, 9, 60)], target)).toBe(
      false,
    );
  });

  it('suggests +2.5 kg at the bottom of the range for the first set', () => {
    expect(suggestNextSet([], lastTime, target)).toEqual({
      reps: 8,
      weightKg: 62.5,
      increased: true,
    });
  });

  it('does not raise bodyweight exercises', () => {
    const bw = lastTime.map((s) => ({ ...s, weightKg: 0 }));
    expect(suggestNextSet([], bw, target)).toMatchObject({ weightKg: 0, reps: 10 });
  });

  it('copies today once the first set is done', () => {
    expect(suggestNextSet([set(3, BENCH, 0, 8, 62.5)], lastTime, target)).toEqual({
      reps: 8,
      weightKg: 62.5,
      rpe: undefined,
    });
  });
});

describe('nextRoutineDayIndex', () => {
  const routine = {
    id: 5,
    days: [
      { name: 'A', exercises: [] },
      { name: 'B', exercises: [] },
    ],
  };
  it('starts at day 0 and cycles after the last finished day', () => {
    expect(nextRoutineDayIndex(routine, [])).toBe(0);
    const ws = [
      { id: 1, date: 1, finishedAt: 2, routineId: 5, routineDayIndex: 0 },
      { id: 2, date: 3, finishedAt: 4, routineId: 5, routineDayIndex: 1 },
      { id: 3, date: 5, routineId: 5, routineDayIndex: 0 }, // in progress: ignored
      { id: 4, date: 9, finishedAt: 10, routineId: 6, routineDayIndex: 1 }, // other routine
    ];
    expect(nextRoutineDayIndex(routine, ws)).toBe(0);
    expect(nextRoutineDayIndex(routine, ws.slice(0, 1))).toBe(1);
  });
});

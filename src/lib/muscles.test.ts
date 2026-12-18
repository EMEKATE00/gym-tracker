import { describe, expect, it } from 'vitest';
import { defaultMusclesForGroup, heatLevel, muscleSetCounts } from './muscles';

describe('muscleSetCounts', () => {
  const exercises = [
    {
      id: 1,
      primaryMuscles: ['pecho' as const],
      secondaryMuscles: ['triceps' as const, 'hombros' as const],
    },
    { id: 2, primaryMuscles: ['dorsales' as const], secondaryMuscles: [] },
  ];
  const workouts = [
    { id: 10, date: 100 },
    { id: 11, date: 50 },
  ];
  const set = (id: number, workoutId: number, exerciseId: number) => ({
    id,
    workoutId,
    exerciseId,
    order: id,
    reps: 8,
    weightKg: 50,
  });

  it('counts primary as 1 and secondary as 0.5, only within the period', () => {
    const counts = muscleSetCounts(
      [set(1, 10, 1), set(2, 10, 1), set(3, 10, 2), set(4, 11, 2)],
      workouts,
      exercises,
      80,
    );
    expect(counts.pecho).toBe(2);
    expect(counts.triceps).toBe(1);
    expect(counts.hombros).toBe(1);
    expect(counts.dorsales).toBe(1);
    expect(counts.gemelos).toBe(0);
  });

  it('ignores sets of deleted exercises', () => {
    expect(muscleSetCounts([set(1, 10, 99)], workouts, exercises, 0).pecho).toBe(0);
  });
});

describe('heatLevel', () => {
  it('maps weekly sets to 0–5', () => {
    expect([0, 0.5, 3, 4, 7, 8, 11, 12, 15, 16, 40].map((n) => heatLevel(n))).toEqual([
      0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5,
    ]);
  });
  it('scales with the number of weeks', () => {
    expect(heatLevel(12, 4)).toBe(1);
    expect(heatLevel(64, 4)).toBe(5);
  });
});

describe('defaultMusclesForGroup', () => {
  it('maps groups to their main muscle', () => {
    expect(defaultMusclesForGroup('Piernas').primaryMuscles).toEqual(['cuadriceps']);
    expect(defaultMusclesForGroup('Otros').primaryMuscles).toEqual([]);
  });
});

describe('plannedMuscleSets', () => {
  it('adds target sets, half for secondary muscles', async () => {
    const { plannedMuscleSets } = await import('./muscles');
    const counts = plannedMuscleSets([
      { sets: 4, primaryMuscles: ['pecho'], secondaryMuscles: ['triceps'] },
      { sets: 3, primaryMuscles: ['triceps'], secondaryMuscles: [] },
    ]);
    expect(counts.pecho).toBe(4);
    expect(counts.triceps).toBe(5);
  });
});

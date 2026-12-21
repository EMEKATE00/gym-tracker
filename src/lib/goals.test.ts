import { describe, expect, it } from 'vitest';
import type { Goal, Transaction, Workout, WorkoutSet } from '../db/types';
import { dayStart } from './days';
import { goalStartValue, goalStatus, liftRecord, metricForExercise, type GoalData } from './goals';

const set = (over: Partial<WorkoutSet>): WorkoutSet => ({
  id: 1,
  workoutId: 1,
  exerciseId: 1,
  order: 0,
  reps: 5,
  weightKg: 80,
  ...over,
});
const goal = (over: Partial<Goal>): Goal => ({
  id: 1,
  kind: 'lift',
  target: 100,
  startDay: '2026-12-01',
  createdAt: 0,
  ...over,
});
const NOW = dayStart('2026-12-21') + 10 * 3_600_000;
const exercises = new Map([[1, { name: 'Press banca' }]]);
const empty: GoalData = { workouts: [], sets: [], bodyLogs: [], transactions: [] };

describe('lift goals', () => {
  const data = {
    ...empty,
    sets: [
      set({ weightKg: 80 }),
      set({ weightKg: 90, reps: 3 }),
      set({ exerciseId: 2, weightKg: 200 }),
    ],
  };
  it('uses the heaviest set and the starting record for the bar', () => {
    expect(liftRecord(data.sets, 1, 'maxWeight')).toBe(90);
    expect(liftRecord(data.sets, 1, 'maxReps')).toBe(5);
    expect(liftRecord(data.sets, 3, 'maxWeight')).toBeNull();
    const s = goalStatus(
      goal({ metric: 'maxWeight', exerciseId: 1, startValue: 80 }),
      data,
      exercises,
      NOW,
    );
    expect(s.title).toBe('Press banca · 100 kg');
    expect(s.progress).toBeCloseTo(0.5); // 80 → 90 of 80 → 100
    expect(s.remainingText).toBe('Faltan 10 kg');
    expect(s.done).toBe(false);
    expect(
      goalStatus(goal({ metric: 'maxWeight', exerciseId: 1, target: 90 }), data, exercises, NOW)
        .remainingText,
    ).toBe('¡Conseguida!');
  });
  it('picks the metric from the exercise', () => {
    expect(metricForExercise('reps', true)).toBe('maxWeight');
    expect(metricForExercise('reps', false)).toBe('maxReps');
    expect(metricForExercise('time', false)).toBe('maxSeconds');
    expect(metricForExercise('distance', true)).toBe('maxMeters');
    expect(goalStartValue({ kind: 'lift', exerciseId: 1, metric: 'maxWeight' }, data)).toBe(90);
  });
});

describe('body weight goals', () => {
  const logs = (...kg: number[]) => kg.map((k, i) => ({ id: i, date: i * 1000, bodyWeightKg: k }));
  it('works for losing and gaining', () => {
    const lose = goalStatus(
      goal({ kind: 'bodyweight', target: 75, startValue: 80 }),
      { ...empty, bodyLogs: logs(80, 78) },
      exercises,
      NOW,
    );
    expect(lose.title).toBe('Bajar a 75 kg');
    expect(lose.progress).toBeCloseTo(0.4);
    expect(lose.remainingText).toBe('Faltan 3 kg');
    const gain = goalStatus(
      goal({ kind: 'bodyweight', target: 70, startValue: 65 }),
      { ...empty, bodyLogs: logs(65, 71) },
      exercises,
      NOW,
    );
    expect([gain.title, gain.done, gain.progress]).toEqual(['Subir a 70 kg', true, 1]);
    // Set before any weight was logged: progress counts from the first weight after it.
    const later = goalStatus(
      goal({ kind: 'bodyweight', target: 75, createdAt: 1500 }),
      { ...empty, bodyLogs: logs(90, 80, 79, 78) }, // dates 0, 1000, 2000, 3000
      exercises,
      NOW,
    );
    expect(later.progress).toBeCloseTo(0.25); // 79 → 78 of 79 → 75
    const none = goalStatus(goal({ kind: 'bodyweight', target: 75 }), empty, exercises, NOW);
    expect([none.currentText, none.remainingText]).toEqual(['—', 'Apunta tu peso']);
  });
});

describe('savings and workout goals', () => {
  it('adds the balance since the start day', () => {
    const tx = (day: string, kind: Transaction['kind'], cents: number): Transaction => ({
      id: 1,
      day,
      kind,
      cents,
      category: 'otro',
      createdAt: 0,
    });
    const s = goalStatus(
      goal({ kind: 'savings', target: 50000, startDay: '2026-12-10' }),
      {
        ...empty,
        transactions: [
          tx('2026-12-01', 'income', 99900),
          tx('2026-12-10', 'income', 30000),
          tx('2026-12-12', 'expense', 5000),
        ],
      },
      exercises,
      NOW,
    );
    expect(s.current).toBe(25000);
    expect(s.progress).toBeCloseTo(0.5);
    expect(s.remainingText).toBe('Faltan 250,00\u00a0€');
  });
  it('counts finished workouts in the window and the days left', () => {
    const w = (day: string, finished = true): Workout => ({
      id: 1,
      date: dayStart(day) + 3_600_000,
      ...(finished ? { finishedAt: 1 } : {}),
    });
    const s = goalStatus(
      goal({ kind: 'workouts', target: 4, startDay: '2026-12-01', deadline: '2026-12-31' }),
      {
        ...empty,
        workouts: [w('2026-11-30'), w('2026-12-01'), w('2026-12-15'), w('2026-12-20', false)],
      },
      exercises,
      NOW,
    );
    expect([s.title, s.current, s.remainingText, s.daysLeft]).toEqual([
      'Hacer 4 entrenos',
      2,
      'Faltan 2 entrenos',
      10,
    ]);
  });
});

import { describe, expect, it } from 'vitest';
import type { JournalEntry, Workout, WorkoutSet } from '../db/types';
import { dayStart, shiftDay } from './days';
import { averageOf, findInsights, performanceByDay } from './wellbeing';

const DAY0 = '2026-12-01';
const day = (i: number) => shiftDay(DAY0, i);
const workout = (id: number, i: number): Workout => ({
  id,
  date: dayStart(day(i)) + 18 * 3_600_000,
  finishedAt: dayStart(day(i)) + 19 * 3_600_000,
});
const set = (workoutId: number, weightKg: number, exerciseId = 1): WorkoutSet => ({
  id: workoutId * 10 + exerciseId,
  workoutId,
  exerciseId,
  order: 0,
  reps: 5,
  weightKg,
});
const entry = (i: number, over: Partial<JournalEntry>): JournalEntry => ({
  day: day(i),
  updatedAt: 0,
  ...over,
});

describe('performanceByDay', () => {
  it('compares each session with the exercise median', () => {
    const workouts = [
      workout(1, 0),
      workout(2, 1),
      workout(3, 2),
      { ...workout(4, 3), finishedAt: undefined },
    ];
    const sets = [set(1, 90), set(2, 100), set(3, 110), set(4, 200), set(1, 50, 2)]; // exercise 2: 1 session only
    const p = performanceByDay(workouts, sets);
    expect(p.get(day(0))).toBeCloseTo(0.9);
    expect(p.get(day(1))).toBeCloseTo(1);
    expect(p.get(day(2))).toBeCloseTo(1.1);
    expect(p.has(day(3))).toBe(false); // unfinished workouts don't count
  });
});

describe('findInsights', () => {
  it('needs enough days in each group', () => {
    const journal = [entry(0, { sleepHours: 8 }), entry(1, { sleepHours: 5 })];
    expect(
      findInsights(
        journal,
        new Map([
          [day(0), 1.1],
          [day(1), 0.9],
        ]),
        new Set(),
      ),
    ).toEqual([]);
  });

  it('links sleep with performance, training with mood and sleep with energy', () => {
    const journal: JournalEntry[] = [];
    const perf = new Map<string, number>();
    const trained = new Set<string>();
    for (let i = 0; i < 8; i++) {
      const good = i % 2 === 0;
      journal.push(
        entry(i, { sleepHours: good ? 8 : 6, mood: good ? 4 : 3, energy: good ? 4 : 2 }),
      );
      perf.set(day(i), good ? 1.05 : 0.95);
      if (good) trained.add(day(i));
    }
    const insights = findInsights(journal, perf, trained);
    expect(insights.map((x) => x.id)).toEqual([
      'sleep-performance',
      'training-mood',
      'sleep-energy',
    ]);
    expect(insights[0]!.text).toBe('Cuando duermes 7 h o más levantas un 11 % más.');
    expect(insights[0]!.basis).toBe('4 vs 4 entrenos');
    expect(insights[1]!.text).toBe('Los días que entrenas tu ánimo sube: 4 frente a 3 sobre 5.');
    expect(insights[2]!.text).toContain('energía es de 4 sobre 5; con menos, 2');
  });

  it('says so when there is no real difference', () => {
    const journal = Array.from({ length: 6 }, (_, i) => entry(i, { sleepHours: i < 3 ? 8 : 6 }));
    const perf = new Map(journal.map((e) => [e.day, 1]));
    expect(findInsights(journal, perf, new Set())[0]!.text).toBe(
      'Dormir 7 h o más apenas cambia tu fuerza en el gym.',
    );
  });
});

it('averages only the entries that have the field', () => {
  expect(averageOf([entry(0, { mood: 4 }), entry(1, { mood: 2 }), entry(2, {})], 'mood')).toBe(3);
  expect(averageOf([entry(0, {})], 'sleepHours')).toBeNull();
});

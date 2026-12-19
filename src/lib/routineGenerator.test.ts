import { describe, expect, it } from 'vitest';
import { SEED } from '../db/seed';
import { ALL_EQUIPMENT, EXERCISE_META } from '../data/trainingMeta';
import {
  generateRoutine,
  generatorExerciseNames,
  LEVELS,
  SESSION_MINUTES,
  splitDays,
  TRAINING_GOALS,
  type TrainingAnswers,
  type TrainingGoal,
} from './routineGenerator';

const seedNames = new Set(SEED.map((s) => s.name));
const base: TrainingAnswers = {
  goals: ['hipertrofia'],
  primary: 'hipertrofia',
  days: 4,
  minutes: 60,
  level: 'intermedio',
  equipment: ALL_EQUIPMENT,
  focus: [],
  avoid: [],
};
const names = (a: TrainingAnswers) =>
  generateRoutine(a).days.flatMap((d) => d.exercises.map((e) => e.name));

describe('routine generator data', () => {
  it('only uses built-in exercises with equipment data', () => {
    for (const n of generatorExerciseNames()) {
      expect(seedNames.has(n), n).toBe(true);
      expect(EXERCISE_META[n], n).toBeDefined();
    }
    for (const n of Object.keys(EXERCISE_META)) expect(seedNames.has(n), n).toBe(true);
  });
});

describe('generateRoutine', () => {
  const goals = Object.keys(TRAINING_GOALS) as TrainingGoal[];

  it('builds a sensible week for every goal, length and level', () => {
    for (const goal of goals) {
      for (const days of [2, 3, 4, 5, 6]) {
        for (const minutes of SESSION_MINUTES) {
          for (const level of Object.keys(LEVELS) as TrainingAnswers['level'][]) {
            const a = { ...base, goals: [goal], primary: goal, days, minutes, level };
            const r = generateRoutine(a);
            const label = `${goal} ${days}d ${minutes}min ${level}`;
            expect(r.days, label).toHaveLength(days);
            r.days.forEach((d, i) => {
              expect(d.exercises.length, `${label} ${d.name}`).toBeGreaterThanOrEqual(1);
              const unique = new Set(d.exercises.map((e) => e.name));
              expect(unique.size, `${label} ${d.name}: duplicates`).toBe(d.exercises.length);
              expect(r.minutes[i]!, `${label} ${d.name}: too long`).toBeLessThanOrEqual(
                minutes + 15,
              );
              for (const e of d.exercises) {
                expect(e.sets).toBeGreaterThan(0);
                expect(e.repsMin).toBeLessThanOrEqual(e.repsMax);
              }
            });
          }
        }
      }
    }
  });

  it('gives longer sessions more work', () => {
    const count = (minutes: number) => names({ ...base, minutes }).length;
    expect(count(90)).toBeGreaterThan(count(30));
  });

  it('splits days between goals, favouring the main one, and alternates them', () => {
    expect([...splitDays(['hipertrofia', 'atletismo'], 'hipertrofia', 4)]).toEqual([
      ['hipertrofia', 3],
      ['atletismo', 1],
    ]);
    expect([...splitDays(['fuerza', 'powerlifting', 'atletismo'], 'atletismo', 6)]).toEqual([
      ['atletismo', 3],
      ['fuerza', 2],
      ['powerlifting', 1],
    ]);
    const total = (m: Map<TrainingGoal, number>) => [...m.values()].reduce((a, b) => a + b, 0);
    expect(total(splitDays(['crossfit', 'hibrido', 'potencia'], 'crossfit', 2))).toBe(2);

    const r = generateRoutine({ ...base, goals: ['hipertrofia', 'atletismo'], days: 5 });
    const isRun = (n: string) => /Series|Rodaje|Velocidad|Tempo|Tirada/.test(n);
    const kinds = r.days.map((d) => isRun(d.name));
    expect(kinds.filter(Boolean)).toHaveLength(2);
    expect(kinds.some((k, i) => k && kinds[i - 1])).toBe(false);
  });

  it('respects the equipment and the joints to protect', () => {
    const dumbbellsOnly = names({ ...base, equipment: ['mancuernas'] });
    expect(dumbbellsOnly.length).toBeGreaterThan(10);
    for (const n of dumbbellsOnly) {
      const eq = EXERCISE_META[n]!.eq;
      expect(eq.length === 0 || eq.includes('mancuernas'), n).toBe(true);
    }
    const lumbar = names({
      ...base,
      goals: ['powerlifting'],
      primary: 'powerlifting',
      avoid: ['lumbar'],
    });
    for (const n of lumbar) expect(EXERCISE_META[n]!.stress ?? [], n).not.toContain('lumbar');
  });

  it('replaces running with cardio machines when there is nowhere to run', () => {
    const r = names({
      ...base,
      goals: ['atletismo'],
      primary: 'atletismo',
      equipment: ['cardio', 'mancuernas'],
    });
    expect(r).not.toContain('Sprints');
    expect(r.some((n) => n === 'Carrera continua' || n === 'Bici estática')).toBe(true);
  });

  it('adds work for priority muscles and adapts to the level', () => {
    const plain = names(base);
    const arms = names({ ...base, focus: ['brazos'] });
    const count = (list: string[], n: string) => list.filter((x) => x === n).length;
    expect(arms.length).toBeGreaterThanOrEqual(plain.length);
    expect(count(arms, 'Curl bíceps en polea') + count(arms, 'Curl martillo')).toBeGreaterThan(
      count(plain, 'Curl bíceps en polea') + count(plain, 'Curl martillo'),
    );

    const pl = { ...base, goals: ['powerlifting' as const], primary: 'powerlifting' as const };
    const squat = (level: TrainingAnswers['level']) =>
      generateRoutine({ ...pl, level }).days[0]!.exercises[0]!;
    expect(squat('principiante').sets).toBeLessThan(squat('intermedio').sets);
    expect(squat('avanzado').sets).toBeGreaterThan(squat('intermedio').sets);
    expect(squat('principiante').note).toMatch(/recámara/);
  });
});

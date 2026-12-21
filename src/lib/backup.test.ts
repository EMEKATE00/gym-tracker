import { describe, expect, it } from 'vitest';
import { parseBackup, validateBackup } from './backup';

const valid = () => ({
  app: 'gym-tracker',
  formatVersion: 1,
  exportedAt: 1000,
  exercises: [{ id: 1, name: 'Sentadilla', muscleGroup: 'Piernas', isCustom: false, createdAt: 1 }],
  workouts: [{ id: 1, date: 10, finishedAt: 20, notes: null }],
  sets: [{ id: 1, workoutId: 1, exerciseId: 1, order: 0, reps: 5, weightKg: 100 }],
  bodyLogs: [{ id: 1, date: 10, bodyWeightKg: 80.4 }],
});

describe('validateBackup', () => {
  it('fills in muscles for v1 backups', () => {
    const res = validateBackup(valid());
    expect(res.ok && res.data.exercises[0]).toMatchObject({
      primaryMuscles: ['cuadriceps', 'gluteos'],
      secondaryMuscles: ['aductores', 'lumbares'],
    });
  });

  it('keeps muscles from v2 backups and rejects unknown ones', () => {
    const v2 = { ...valid(), formatVersion: 2 };
    Object.assign(v2.exercises[0]!, { primaryMuscles: ['gemelos'], secondaryMuscles: [] });
    const res = validateBackup(v2);
    expect(res.ok && res.data.exercises[0]!.primaryMuscles).toEqual(['gemelos']);
    Object.assign(v2.exercises[0]!, { primaryMuscles: ['orejas'] });
    expect(validateBackup(v2).ok).toBe(false);
  });

  it('accepts a valid backup and normalises nulls', () => {
    const res = validateBackup(valid());
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.workouts[0]!.notes).toBeUndefined();
      expect(res.data.sets).toHaveLength(1);
    }
  });

  it('rejects files from other apps', () => {
    expect(validateBackup({ foo: 1 })).toMatchObject({ ok: false });
  });

  it('rejects newer format versions', () => {
    const res = validateBackup({ ...valid(), formatVersion: 99 });
    expect(res.ok).toBe(false);
  });

  it('rejects malformed items with a helpful message', () => {
    const data = valid();
    data.sets[0]!.reps = 'cinco' as unknown as number;
    expect(validateBackup(data)).toEqual({
      ok: false,
      error: 'El elemento 1 de series no es válido.',
    });
  });

  it('rejects unknown muscle groups', () => {
    const data = valid();
    data.exercises[0]!.muscleGroup = 'Orejas';
    expect(validateBackup(data).ok).toBe(false);
  });

  it('rejects sets that reference missing exercises', () => {
    const data = valid();
    data.sets[0]!.exerciseId = 42;
    expect(validateBackup(data).ok).toBe(false);
  });

  it('rejects duplicate ids', () => {
    const data = valid();
    data.bodyLogs.push({ id: 1, date: 11, bodyWeightKg: 80 });
    expect(validateBackup(data).ok).toBe(false);
  });
});

describe('calendar events (format 6)', () => {
  it('defaults to none for older backups and validates events', () => {
    const old = validateBackup(valid());
    expect(old.ok && old.data.events).toEqual([]);
    const v6 = {
      ...valid(),
      formatVersion: 6,
      events: [
        {
          id: 1,
          title: 'Médico',
          date: '2026-12-22',
          time: '09:30',
          category: 'personal',
          createdAt: 1,
        },
        {
          id: 2,
          title: 'Avena',
          date: '2026-12-21',
          category: 'compras',
          task: true,
          doneDates: ['2026-12-21', 'x'],
          repeat: 'weekly',
          createdAt: 1,
        },
      ],
    };
    const res = validateBackup(v6);
    expect(res.ok && res.data.events[1]).toMatchObject({
      doneDates: ['2026-12-21'],
      repeat: 'weekly',
    });
    v6.events[0]!.category = 'fiesta';
    expect(validateBackup(v6).ok).toBe(false);
  });
});

describe('money (format 7)', () => {
  it('defaults to none for older backups and validates movements', () => {
    const old = validateBackup(valid());
    expect(old.ok && old.data.transactions).toEqual([]);
    const v7 = {
      ...valid(),
      formatVersion: 7,
      transactions: [
        { id: 1, day: '2026-12-21', kind: 'expense', cents: 315, category: 'comida', createdAt: 1 },
        {
          id: 2,
          day: '2026-12-21',
          kind: 'income',
          cents: 5000,
          category: 'nomina',
          note: 'Dic',
          createdAt: 1,
        },
      ],
    };
    const res = validateBackup(v7);
    expect(res.ok && res.data.transactions[1]).toMatchObject({ note: 'Dic', cents: 5000 });
    // Income categories are not valid for expenses, and amounts must be whole positive cents.
    expect(
      validateBackup({ ...v7, transactions: [{ ...v7.transactions[0]!, category: 'nomina' }] }).ok,
    ).toBe(false);
    expect(
      validateBackup({ ...v7, transactions: [{ ...v7.transactions[0]!, cents: 3.15 }] }).ok,
    ).toBe(false);
  });
});

describe('journal and goals (format 8)', () => {
  const v8 = () => ({
    ...valid(),
    formatVersion: 8,
    journal: [{ day: '2026-12-21', mood: 4, sleepHours: 7.5, note: 'Bien', updatedAt: 1 }],
    goals: [
      {
        id: 1,
        kind: 'lift',
        target: 100,
        exerciseId: 1,
        metric: 'maxWeight',
        startDay: '2026-12-01',
        startValue: 80,
        createdAt: 1,
      },
      {
        id: 2,
        kind: 'lift',
        target: 100,
        exerciseId: 99,
        metric: 'maxWeight',
        startDay: '2026-12-01',
        createdAt: 1,
      },
      {
        id: 3,
        kind: 'workouts',
        target: 12,
        startDay: '2026-12-01',
        deadline: '2026-12-31',
        createdAt: 1,
      },
    ],
  });
  it('accepts them and drops goals of missing exercises', () => {
    const res = validateBackup(v8());
    expect(res.ok && res.data.journal[0]).toMatchObject({ mood: 4, sleepHours: 7.5 });
    expect(res.ok && res.data.goals.map((g) => g.id)).toEqual([1, 3]);
    const old = validateBackup(valid());
    expect(old.ok && [old.data.goals, old.data.journal]).toEqual([[], []]);
  });
  it('rejects bad values', () => {
    const a = v8();
    a.journal[0]!.mood = 7;
    expect(validateBackup(a).ok).toBe(false);
    const b = v8();
    b.journal.push({ ...b.journal[0]! });
    expect(validateBackup(b).ok).toBe(false);
    const c = v8();
    c.goals[0]!.metric = 'maxCats';
    expect(validateBackup(c).ok).toBe(false);
  });
});

describe('parseBackup', () => {
  it('reports invalid JSON', () => {
    expect(parseBackup('{nope')).toEqual({ ok: false, error: 'El archivo no es un JSON válido.' });
  });
});

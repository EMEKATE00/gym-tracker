import 'fake-indexeddb/auto';
import Dexie from 'dexie';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { GymDB } from './db';
import { createRepo } from './repo';
import { SEED, SEED_ADDED_IN } from './seed';
import { validateBackup } from '../lib/backup';

let db: GymDB;
let repo: ReturnType<typeof createRepo>;

beforeEach(async () => {
  db = new GymDB(`test-${crypto.randomUUID()}`);
  await db.open();
  repo = createRepo(db);
});

afterEach(async () => {
  await db.delete();
});

describe('repo', () => {
  it('seeds every built-in exercise with muscles on first open', async () => {
    const all = await db.exercises.toArray();
    expect(all.length).toBe(SEED.length);
    expect(all.every((e) => e.primaryMuscles.length > 0)).toBe(true);
  });

  it('migrates a v1 database: adds muscles and the new seed exercises, keeps data', async () => {
    const name = `v1-${crypto.randomUUID()}`;
    const v1 = new Dexie(name);
    v1.version(1).stores({
      exercises: '++id, name, muscleGroup',
      workouts: '++id, date, finishedAt',
      sets: '++id, workoutId, exerciseId, [workoutId+order]',
      bodyLogs: '++id, date',
    });
    await v1.table('exercises').bulkAdd([
      { name: 'Press banca', muscleGroup: 'Pecho', isCustom: false, createdAt: 1 },
      { name: 'Mi curl raro', muscleGroup: 'Bíceps', isCustom: true, createdAt: 2 },
    ]);
    await v1.table('workouts').add({ date: 10, finishedAt: 20 });
    await v1.table('sets').add({ workoutId: 1, exerciseId: 1, order: 0, reps: 5, weightKg: 100 });
    v1.close();

    const migrated = new GymDB(name);
    await migrated.open();
    const bench = (await migrated.exercises.get(1))!;
    expect(bench.primaryMuscles).toEqual(['pecho']);
    expect(bench.secondaryMuscles).toEqual(['triceps', 'hombros']);
    expect((await migrated.exercises.get(2))!.primaryMuscles).toEqual(['biceps']);
    expect(await migrated.exercises.where('name').equals('Elevación de gemelos').count()).toBe(1);
    expect(await migrated.exercises.where('name').equals('Sentadilla hack').count()).toBe(1);
    expect(await migrated.exercises.count()).toBe(
      2 + SEED_ADDED_IN[2]!.length + SEED_ADDED_IN[3]!.length + SEED_ADDED_IN[5]!.length,
    );
    expect(await migrated.routines.count()).toBe(0);
    expect(await migrated.sets.count()).toBe(1);
    await migrated.delete();
  });

  it('migrates the plank to seconds (v6) unless it was logged with reps', async () => {
    const v5Stores = {
      exercises: '++id, name, muscleGroup',
      workouts: '++id, date, finishedAt',
      sets: '++id, workoutId, exerciseId, [workoutId+order]',
      bodyLogs: '++id, date',
      routines: '++id, name',
      foods: '++id, name, barcode',
      mealEntries: '++id, day, createdAt',
      settings: 'key',
    };
    const build = async (plankReps: number | null) => {
      const name = `v5-${crypto.randomUUID()}`;
      const v5 = new Dexie(name);
      v5.version(5).stores(v5Stores);
      await v5
        .table('exercises')
        .add({ name: 'Plancha', muscleGroup: 'Core', isCustom: false, createdAt: 1 });
      await v5.table('routines').add({
        name: 'R',
        createdAt: 1,
        days: [{ name: 'A', exercises: [{ exerciseId: 1, sets: 3, repsMin: 8, repsMax: 12 }] }],
      });
      if (plankReps !== null) {
        await v5.table('workouts').add({ date: 10, finishedAt: 20 });
        await v5.table('sets').add({
          workoutId: 1,
          exerciseId: 1,
          order: 0,
          reps: plankReps,
          weightKg: 0,
          seconds: 60,
        });
      }
      v5.close();
      const migrated = new GymDB(name);
      await migrated.open();
      return migrated;
    };

    const fresh = await build(0);
    expect((await fresh.exercises.get(1))!.measure).toBe('time');
    expect((await fresh.routines.get(1))!.days[0]!.exercises[0]).toMatchObject({
      repsMin: 30,
      repsMax: 45,
    });
    await fresh.delete();

    const logged = await build(10);
    expect((await logged.exercises.get(1))!.measure).toBeUndefined();
    expect((await logged.routines.get(1))!.days[0]!.exercises[0]!.repsMax).toBe(12);
    await logged.delete();
  });

  it('keeps a single active workout and orders sets', async () => {
    const id = await repo.startWorkout(1000);
    expect(await repo.startWorkout(2000)).toBe(id);
    const ex = (await db.exercises.toCollection().first())!;
    await repo.addSet({ workoutId: id, exerciseId: ex.id, reps: 8, weightKg: 60 });
    await repo.addSet({ workoutId: id, exerciseId: ex.id, reps: 8, weightKg: 62.5, rpe: 8 });
    const sets = await db.sets.where('workoutId').equals(id).sortBy('order');
    expect(sets.map((s) => s.order)).toEqual([0, 1]);

    await repo.updateSet(sets[1]!.id, { reps: 7, weightKg: 62.5, rpe: undefined });
    expect((await db.sets.get(sets[1]!.id))!.rpe).toBeUndefined();

    expect(await repo.finishWorkout(id, 5000)).toBe(true);
    expect(await repo.getActiveWorkout()).toBeNull();
  });

  it('discards empty workouts on finish', async () => {
    const id = await repo.startWorkout();
    expect(await repo.finishWorkout(id)).toBe(false);
    expect(await db.workouts.count()).toBe(0);
  });

  it('cascades deletes', async () => {
    const id = await repo.startWorkout();
    const exId = await repo.addExercise('  Mi ejercicio ', 'Otros', {
      primaryMuscles: ['gemelos'],
      secondaryMuscles: [],
    });
    expect((await db.exercises.get(exId))!.name).toBe('Mi ejercicio');
    await repo.addSet({ workoutId: id, exerciseId: exId, reps: 5, weightKg: 10 });
    expect(await repo.countSetsForExercise(exId)).toBe(1);
    await repo.deleteExercise(exId);
    expect(await db.sets.count()).toBe(0);
  });

  it('plans exercises, reorders, removes and repeats workouts', async () => {
    const [a, b, c] = (await db.exercises.limit(3).toArray()).map((e) => e.id) as [
      number,
      number,
      number,
    ];
    const id = await repo.startWorkout(1000);
    await repo.addExercisesToWorkout(id, [a, b]);
    await repo.addExercisesToWorkout(id, [b, c]);
    expect(await repo.getWorkoutExercises(id)).toEqual([a, b, c]);

    await repo.moveExerciseInWorkout(id, c, -1);
    expect(await repo.getWorkoutExercises(id)).toEqual([a, c, b]);

    await repo.addSet({ workoutId: id, exerciseId: a, reps: 5, weightKg: 50 });
    await repo.addSet({ workoutId: id, exerciseId: c, reps: 5, weightKg: 50 });
    await repo.removeExerciseFromWorkout(id, c);
    expect(await repo.getWorkoutExercises(id)).toEqual([a, b]);
    expect(await db.sets.count()).toBe(1);

    // b has no sets: it is dropped on finish
    await repo.finishWorkout(id, 2000);
    expect((await db.workouts.get(id))!.exerciseIds).toEqual([a]);

    const again = await repo.repeatWorkout(id, 3000);
    expect(again).not.toBe(id);
    expect(await repo.getWorkoutExercises(again)).toEqual([a]);
    // only one active workout at a time
    expect(await repo.repeatWorkout(id, 4000)).toBe(again);

    await repo.deleteExercise(a);
    expect(await repo.getWorkoutExercises(again)).toEqual([]);
  });

  it('copies templates into routines and starts workouts from them', async () => {
    // A seed exercise the template needs was deleted: it is re-created.
    const hack = await db.exercises.where('name').equals('Sentadilla hack').first();
    await repo.deleteExercise(hack!.id);

    const id = await repo.createRoutineFromTemplate('full-body-3', 100);
    const routine = (await db.routines.get(id))!;
    expect(routine.name).toBe('Full Body');
    expect(routine.days.map((d) => d.name)).toEqual(['Día A', 'Día B', 'Día C']);
    expect(routine.days[1]!.exercises).toHaveLength(6);
    expect(await db.exercises.where('name').equals('Sentadilla hack').count()).toBe(1);

    const w = await repo.startWorkoutFromRoutine(id, 1, 200);
    const workout = (await db.workouts.get(w))!;
    expect(workout).toMatchObject({ routineId: id, routineDayIndex: 1, title: 'Día B' });
    expect(workout.exerciseIds).toHaveLength(6);
    expect(workout.targets![0]).toMatchObject({ sets: 3, repsMin: 8, repsMax: 12 });

    // Deleting an exercise removes it from routines too.
    await repo.deleteExercise(routine.days[1]!.exercises[0]!.exerciseId);
    expect((await db.routines.get(id))!.days[1]!.exercises).toHaveLength(5);
  });

  it('saves a generated routine, with notes and time/distance exercises', async () => {
    const { generateRoutine } = await import('../lib/routineGenerator');
    const { ALL_EQUIPMENT } = await import('../data/trainingMeta');
    const draft = generateRoutine({
      goals: ['hibrido'],
      primary: 'hibrido',
      days: 3,
      minutes: 60,
      level: 'intermedio',
      equipment: ALL_EQUIPMENT,
      focus: [],
      avoid: [],
    });
    const id = await repo.createRoutineFromDraft(draft);
    const routine = (await db.routines.get(id))!;
    expect(routine.days).toHaveLength(3);
    expect(routine.days.map((d) => d.exercises.length)).toEqual(
      draft.days.map((d) => d.exercises.length),
    );
    const run = await db.exercises.where('name').equals('Series en carrera').first();
    expect(run?.measure).toBe('distance');
    expect(routine.days[1]!.exercises[0]).toMatchObject({ exerciseId: run!.id, repsMin: 400 });
    expect(routine.days[0]!.exercises[0]!.note).toBe('RPE 8');

    // A distance set keeps its metres and time, and adds no reps × kg volume.
    const w = await repo.startWorkoutFromRoutine(id, 1, 1000);
    await repo.addSet({
      workoutId: w,
      exerciseId: run!.id,
      reps: 0,
      weightKg: 0,
      meters: 400,
      seconds: 95,
    });
    const [set] = await db.sets.where('workoutId').equals(w).toArray();
    expect(set).toMatchObject({ meters: 400, seconds: 95, reps: 0 });
    await repo.updateSet(set!.id, { reps: 0, weightKg: 0, meters: 400 });
    expect((await db.sets.get(set!.id))!.seconds).toBeUndefined();
  });

  it('stores recipe ratings and changes, and backs them up', async () => {
    await repo.updateSettingEntry('recipeRatings', 'tacos-pavo', { stars: 5, note: 'Top' });
    await repo.updateSettingEntry('recipeRatings', 'pizza-wrap', { stars: 2 });
    await repo.updateSettingEntry('recipeRatings', 'pizza-wrap', null);
    await repo.updateSettingEntry('recipeCustom', 'tacos-pavo', [['Pechuga de pavo (cruda)', 200]]);
    expect(await repo.getSetting('recipeRatings')).toEqual({
      'tacos-pavo': { stars: 5, note: 'Top' },
    });

    const parsed = validateBackup(JSON.parse(JSON.stringify(await repo.exportAll(1))));
    expect(parsed.ok).toBe(true);
    await db.settings.clear();
    if (parsed.ok) await repo.importAll(parsed.data);
    expect(await repo.getSetting('recipeCustom')).toEqual({
      'tacos-pavo': [['Pechuga de pavo (cruda)', 200]],
    });
  });

  it('stores calendar events and ticks each occurrence of a task separately', async () => {
    const id = await repo.addEvent(
      {
        title: '  Comprar avena ',
        date: '2026-12-21',
        category: 'compras',
        task: true,
        repeat: 'weekly',
        notes: '',
        time: '',
        endTime: '10:00',
      },
      5,
    );
    let e = (await db.events.get(id))!;
    expect(e).toEqual({
      id,
      title: 'Comprar avena',
      date: '2026-12-21',
      category: 'compras',
      task: true,
      repeat: 'weekly',
      createdAt: 5,
    });
    await repo.toggleEventDone(id, '2026-12-28');
    await repo.toggleEventDone(id, '2026-12-21');
    await repo.toggleEventDone(id, '2026-12-28');
    expect((await db.events.get(id))!.doneDates).toEqual(['2026-12-21']);

    await repo.updateEvent(id, { ...e, time: '09:00', endTime: '08:00', repeat: 'none' });
    e = (await db.events.get(id))!;
    expect(e.time).toBe('09:00');
    expect(e.endTime).toBeUndefined(); // an end before the start is dropped
    expect(e.repeat).toBeUndefined();
    expect(e.createdAt).toBe(5);

    const parsed = validateBackup(JSON.parse(JSON.stringify(await repo.exportAll(1))));
    expect(parsed.ok && parsed.data.events).toHaveLength(1);
    await repo.deleteEvent(id);
    expect(await db.events.count()).toBe(0);
    if (parsed.ok) await repo.importAll(parsed.data);
    expect((await db.events.get(id))!.title).toBe('Comprar avena');
  });

  it('stores expenses and income and keeps them in the backup', async () => {
    const id = await repo.addTransaction(
      { day: '2026-12-21', kind: 'expense', cents: 315, category: 'comida', note: '  Menú ' },
      7,
    );
    await repo.addTransaction({
      day: '2026-12-21',
      kind: 'income',
      cents: 5000,
      category: 'extra',
      note: '',
    });
    expect(await db.transactions.get(id)).toEqual({
      id,
      day: '2026-12-21',
      kind: 'expense',
      cents: 315,
      category: 'comida',
      note: 'Menú',
      createdAt: 7,
    });
    await repo.updateTransaction(id, {
      day: '2026-12-22',
      kind: 'expense',
      cents: 1400,
      category: 'super',
    });
    const t = (await db.transactions.get(id))!;
    expect([t.day, t.cents, t.note, t.createdAt]).toEqual(['2026-12-22', 1400, undefined, 7]);

    const parsed = validateBackup(JSON.parse(JSON.stringify(await repo.exportAll(1))));
    expect(parsed.ok && parsed.data.transactions).toHaveLength(2);
    await repo.deleteTransaction(id);
    expect(await db.transactions.count()).toBe(1);
    if (parsed.ok) await repo.importAll(parsed.data);
    expect(await db.transactions.count()).toBe(2);
  });

  it('merges journal changes per day and drops empty days', async () => {
    await repo.saveJournal('2026-12-21', { mood: 4 }, 1);
    await repo.saveJournal('2026-12-21', { sleepHours: 7.5, note: '  Bien ' }, 2);
    expect(await db.journal.get('2026-12-21')).toEqual({
      day: '2026-12-21',
      mood: 4,
      sleepHours: 7.5,
      note: 'Bien',
      updatedAt: 2,
    });
    await repo.saveJournal('2026-12-21', { mood: null, note: '' });
    expect((await db.journal.get('2026-12-21'))!.mood).toBeUndefined();
    await repo.saveJournal('2026-12-21', { sleepHours: null });
    expect(await db.journal.count()).toBe(0);
  });

  it('keeps rest-day and no-spend marks in the journal', async () => {
    await repo.saveJournal('2026-12-21', { rest: true, noSpend: true }, 1);
    expect(await db.journal.get('2026-12-21')).toEqual({
      day: '2026-12-21',
      rest: true,
      noSpend: true,
      updatedAt: 1,
    });
    const parsed = validateBackup(JSON.parse(JSON.stringify(await repo.exportAll(1))));
    expect(parsed.ok && parsed.data.journal[0]).toMatchObject({ rest: true, noSpend: true });
    await repo.saveJournal('2026-12-21', { rest: false });
    expect(await db.journal.get('2026-12-21')).not.toHaveProperty('rest');
    await repo.saveJournal('2026-12-21', { noSpend: false });
    expect(await db.journal.count()).toBe(0);
  });

  it('moves one-off items to another day but not repeating ones', async () => {
    const one = await repo.addEvent({
      title: 'Llamar',
      date: '2026-12-21',
      category: 'otro',
      task: true,
    });
    const rep = await repo.addEvent({
      title: 'Pastilla',
      date: '2026-12-21',
      category: 'personal',
      task: true,
      repeat: 'daily',
    });
    await repo.moveEvent(one, '2026-12-22');
    await repo.moveEvent(rep, '2026-12-22');
    expect((await db.events.get(one))!.date).toBe('2026-12-22');
    expect((await db.events.get(rep))!.date).toBe('2026-12-21');
  });

  it('keeps goals in the backup and removes them with their exercise', async () => {
    const ex = await repo.addExercise('Mi press', 'Pecho');
    await repo.addGoal({
      kind: 'lift',
      target: 100,
      exerciseId: ex,
      metric: 'maxWeight',
      startDay: '2026-12-21',
    });
    await repo.addGoal({ kind: 'savings', target: 50000, startDay: '2026-12-21' });
    await repo.saveJournal('2026-12-20', { energy: 3 });
    const parsed = validateBackup(JSON.parse(JSON.stringify(await repo.exportAll(1))));
    expect(parsed.ok && [parsed.data.goals.length, parsed.data.journal.length]).toEqual([2, 1]);
    await repo.deleteExercise(ex);
    expect((await db.goals.toArray()).map((g) => g.kind)).toEqual(['savings']);
  });

  it('clears everything logged but keeps the setup', async () => {
    const id = await repo.startWorkout(1000);
    const ex = (await db.exercises.toCollection().first())!;
    await repo.addSet({ workoutId: id, exerciseId: ex.id, reps: 5, weightKg: 100 });
    await repo.createRoutineFromTemplate('ppl', 1000);
    await repo.setSetting('nutrition', {
      manual: { kcal: 2000, protein: 150, carbs: 200, fat: 60 },
    });
    await repo.saveJournal('2026-12-21', { mood: 3 });
    await repo.addTransaction({
      day: '2026-12-21',
      kind: 'expense',
      cents: 300,
      category: 'comida',
    });
    await repo.addBodyLog({ date: 1000, bodyWeightKg: 80 });
    const exercises = await db.exercises.count();
    await repo.clearLogs();
    expect(
      await Promise.all([
        db.workouts.count(),
        db.sets.count(),
        db.journal.count(),
        db.transactions.count(),
        db.bodyLogs.count(),
      ]),
    ).toEqual([0, 0, 0, 0, 0]);
    expect(await db.exercises.count()).toBe(exercises);
    expect(await db.routines.count()).toBeGreaterThan(0);
    expect(await repo.getSetting('nutrition')).toBeTruthy();
  });

  it('round-trips export and import', async () => {
    const id = await repo.startWorkout(1000);
    const ex = (await db.exercises.toCollection().first())!;
    await repo.addSet({ workoutId: id, exerciseId: ex.id, reps: 5, weightKg: 100 });
    await repo.finishWorkout(id, 2000);
    await repo.addBodyLog({ date: 1000, bodyWeightKg: 80 });
    await repo.createRoutineFromTemplate('ppl', 1000);
    const per100 = { kcal: 100, protein: 10, carbs: 10, fat: 2 };
    await repo.addMealEntry({
      day: '2026-12-18',
      meal: 'comida',
      name: 'Pollo',
      grams: 150,
      per100,
    });
    await repo.saveCustomFood({ name: 'Mi tarta', ...per100 });
    await repo.setSetting('nutrition', {
      manual: { kcal: 2000, protein: 150, carbs: 200, fat: 60 },
    });

    const backup = JSON.parse(JSON.stringify(await repo.exportAll(3000)));
    const parsed = validateBackup(backup);
    expect(parsed.ok).toBe(true);

    await repo.deleteWorkout(id);
    expect(await db.sets.count()).toBe(0);

    if (parsed.ok) await repo.importAll(parsed.data);
    expect(await db.sets.count()).toBe(1);
    expect(await db.bodyLogs.count()).toBe(1);
    expect(await db.routines.count()).toBe(1);
    expect((await db.workouts.get(id))!.finishedAt).toBe(2000);
    expect(await db.mealEntries.count()).toBe(1);
    expect(await db.foods.count()).toBe(1);
    expect(await repo.getSetting('nutrition')).toMatchObject({ manual: { kcal: 2000 } });
  });

  it('logs meals, copies a day and saves Open Food Facts products once', async () => {
    const per100 = { kcal: 50, protein: 1, carbs: 10, fat: 0 };
    await repo.addMealEntry({
      day: '2026-12-17',
      meal: 'cena',
      name: 'Gazpacho',
      grams: 250,
      per100,
    });
    await repo.addMealEntry({ day: '2026-12-17', meal: 'comida', name: 'Pan', grams: 60, per100 });
    expect(await repo.copyDay('2026-12-17', '2026-12-18')).toBe(2);
    expect(await db.mealEntries.where('day').equals('2026-12-18').count()).toBe(2);

    const product = { barcode: '123', name: 'Gazpacho', ...per100 };
    const a = await repo.upsertOffFood(product);
    const b = await repo.upsertOffFood({ ...product, kcal: 26 });
    expect(a).toBe(b);
    expect(await db.foods.count()).toBe(1);
    expect((await db.foods.get(a))!.kcal).toBe(26);
  });

  it('migrates a v3 database to the nutrition tables without losing data', async () => {
    const name = `v3-${crypto.randomUUID()}`;
    const v3 = new Dexie(name);
    v3.version(3).stores({
      exercises: '++id, name, muscleGroup',
      workouts: '++id, date, finishedAt',
      sets: '++id, workoutId, exerciseId, [workoutId+order]',
      bodyLogs: '++id, date',
      routines: '++id, name',
    });
    await v3.open();
    await v3.table('bodyLogs').add({ date: 1, bodyWeightKg: 80 });
    v3.close();
    const upgraded = new GymDB(name);
    await upgraded.open();
    expect(await upgraded.bodyLogs.count()).toBe(1);
    expect(await upgraded.mealEntries.count()).toBe(0);
    await upgraded.delete();
  });
});

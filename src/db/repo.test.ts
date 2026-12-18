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
      2 + SEED_ADDED_IN[2]!.length + SEED_ADDED_IN[3]!.length,
    );
    expect(await migrated.routines.count()).toBe(0);
    expect(await migrated.sets.count()).toBe(1);
    await migrated.delete();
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

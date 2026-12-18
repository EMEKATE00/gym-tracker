import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { GymDB } from './db';
import { createRepo } from './repo';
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
  it('seeds ~20-25 exercises on first open', async () => {
    const count = await db.exercises.count();
    expect(count).toBeGreaterThanOrEqual(20);
    expect(count).toBeLessThanOrEqual(30);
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
    const exId = await repo.addExercise('  Mi ejercicio ', 'Otros');
    expect((await db.exercises.get(exId))!.name).toBe('Mi ejercicio');
    await repo.addSet({ workoutId: id, exerciseId: exId, reps: 5, weightKg: 10 });
    expect(await repo.countSetsForExercise(exId)).toBe(1);
    await repo.deleteExercise(exId);
    expect(await db.sets.count()).toBe(0);
  });

  it('round-trips export and import', async () => {
    const id = await repo.startWorkout(1000);
    const ex = (await db.exercises.toCollection().first())!;
    await repo.addSet({ workoutId: id, exerciseId: ex.id, reps: 5, weightKg: 100 });
    await repo.finishWorkout(id, 2000);
    await repo.addBodyLog({ date: 1000, bodyWeightKg: 80 });

    const backup = JSON.parse(JSON.stringify(await repo.exportAll(3000)));
    const parsed = validateBackup(backup);
    expect(parsed.ok).toBe(true);

    await repo.deleteWorkout(id);
    expect(await db.sets.count()).toBe(0);

    if (parsed.ok) await repo.importAll(parsed.data);
    expect(await db.sets.count()).toBe(1);
    expect(await db.bodyLogs.count()).toBe(1);
    expect((await db.workouts.get(id))!.finishedAt).toBe(2000);
  });
});

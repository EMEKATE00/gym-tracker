import { db as defaultDb, type GymDB } from './db';
import type { BodyLog, Exercise, MuscleGroup, WorkoutSet } from './types';
import { defaultMusclesForGroup, type MuscleTargets } from '../lib/muscles';
import { nextOrder } from '../lib/calculations';
import { BACKUP_APP_ID, BACKUP_FORMAT_VERSION, type BackupData } from '../lib/backup';

/** All write operations live here so pages stay thin and the logic is testable. */
export function createRepo(db: GymDB) {
  return {
    async getActiveWorkout() {
      const all = await db.workouts.orderBy('date').reverse().toArray();
      return all.find((w) => w.finishedAt === undefined) ?? null;
    },

    /** Starts a workout, or returns the one already in progress. */
    async startWorkout(now = Date.now()): Promise<number> {
      return db.transaction('rw', db.workouts, async () => {
        const active = await this.getActiveWorkout();
        if (active) return active.id;
        return db.workouts.add({ date: now });
      });
    },

    async finishWorkout(id: number, now = Date.now()) {
      const count = await db.sets.where('workoutId').equals(id).count();
      if (count === 0) {
        // Nothing recorded: do not keep an empty workout in the history.
        await db.workouts.delete(id);
        return false;
      }
      await db.workouts.update(id, { finishedAt: now });
      return true;
    },

    async updateWorkout(id: number, changes: { date?: number; notes?: string }) {
      await db.workouts.update(id, changes);
    },

    async deleteWorkout(id: number) {
      await db.transaction('rw', db.workouts, db.sets, async () => {
        await db.sets.where('workoutId').equals(id).delete();
        await db.workouts.delete(id);
      });
    },

    async addSet(set: Omit<WorkoutSet, 'id' | 'order'>): Promise<number> {
      return db.transaction('rw', db.sets, async () => {
        const existing = await db.sets.where('workoutId').equals(set.workoutId).toArray();
        return db.sets.add({ ...set, order: nextOrder(existing) });
      });
    },

    async updateSet(id: number, changes: Pick<WorkoutSet, 'reps' | 'weightKg' | 'rpe'>) {
      // Dexie ignores `undefined` in update(), so clear the RPE explicitly.
      await db.sets
        .where('id')
        .equals(id)
        .modify((s) => {
          s.reps = changes.reps;
          s.weightKg = changes.weightKg;
          if (changes.rpe === undefined) delete s.rpe;
          else s.rpe = changes.rpe;
        });
    },

    async deleteSet(id: number) {
      await db.sets.delete(id);
    },

    async addExercise(
      name: string,
      muscleGroup: MuscleGroup,
      muscles: MuscleTargets = defaultMusclesForGroup(muscleGroup),
      now = Date.now(),
    ) {
      return db.exercises.add({
        name: name.trim(),
        muscleGroup,
        ...muscles,
        isCustom: true,
        createdAt: now,
      });
    },

    async updateExercise(
      id: number,
      changes: Pick<Exercise, 'name' | 'muscleGroup' | 'primaryMuscles' | 'secondaryMuscles'>,
    ) {
      await db.exercises.update(id, { ...changes, name: changes.name.trim() });
    },

    async countSetsForExercise(id: number) {
      return db.sets.where('exerciseId').equals(id).count();
    },

    /** Deletes the exercise and every set recorded for it. */
    async deleteExercise(id: number) {
      await db.transaction('rw', db.exercises, db.sets, async () => {
        await db.sets.where('exerciseId').equals(id).delete();
        await db.exercises.delete(id);
      });
    },

    async addBodyLog(log: Omit<BodyLog, 'id'>) {
      return db.bodyLogs.add(log);
    },

    async deleteBodyLog(id: number) {
      await db.bodyLogs.delete(id);
    },

    async exportAll(now = Date.now()): Promise<BackupData> {
      return db.transaction('r', db.exercises, db.workouts, db.sets, db.bodyLogs, async () => ({
        app: BACKUP_APP_ID,
        formatVersion: BACKUP_FORMAT_VERSION,
        exportedAt: now,
        exercises: (await db.exercises.toArray()) as Exercise[],
        workouts: await db.workouts.toArray(),
        sets: await db.sets.toArray(),
        bodyLogs: await db.bodyLogs.toArray(),
      }));
    },

    /** Replaces ALL data with the backup, atomically. */
    async importAll(data: BackupData) {
      await db.transaction('rw', db.exercises, db.workouts, db.sets, db.bodyLogs, async () => {
        await Promise.all([
          db.exercises.clear(),
          db.workouts.clear(),
          db.sets.clear(),
          db.bodyLogs.clear(),
        ]);
        await db.exercises.bulkAdd(data.exercises);
        await db.workouts.bulkAdd(data.workouts);
        await db.sets.bulkAdd(data.sets);
        await db.bodyLogs.bulkAdd(data.bodyLogs);
      });
    },
  };
}

export const repo = createRepo(defaultDb);

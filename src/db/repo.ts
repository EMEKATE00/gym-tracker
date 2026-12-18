import { db as defaultDb, type GymDB } from './db';
import type { BodyLog, Exercise, MuscleGroup, WorkoutSet } from './types';
import { defaultMusclesForGroup, type MuscleTargets } from '../lib/muscles';
import { moveItem, nextOrder, workoutExercises } from '../lib/calculations';
import { BACKUP_APP_ID, BACKUP_FORMAT_VERSION, type BackupData } from '../lib/backup';

/** All write operations live here so pages stay thin and the logic is testable. */
export function createRepo(db: GymDB) {
  return {
    async getActiveWorkout() {
      const all = await db.workouts.orderBy('date').reverse().toArray();
      return all.find((w) => w.finishedAt === undefined) ?? null;
    },

    /** Starts a workout (optionally with exercises), or returns the one already in progress. */
    async startWorkout(now = Date.now(), exerciseIds: number[] = []): Promise<number> {
      return db.transaction('rw', db.workouts, async () => {
        const active = await this.getActiveWorkout();
        if (active) return active.id;
        return db.workouts.add({ date: now, exerciseIds: [...new Set(exerciseIds)] });
      });
    },

    /** Starts a new workout with the same exercises as `sourceId`. */
    async repeatWorkout(sourceId: number, now = Date.now()): Promise<number> {
      const source = await db.workouts.get(sourceId);
      const sets = await db.sets.where('workoutId').equals(sourceId).toArray();
      return this.startWorkout(now, source ? workoutExercises(source, sets) : []);
    },

    /** Current exercise list of a workout, materialised from its sets if needed. */
    async getWorkoutExercises(workoutId: number): Promise<number[]> {
      const workout = await db.workouts.get(workoutId);
      if (!workout) return [];
      const sets = await db.sets.where('workoutId').equals(workoutId).toArray();
      return workoutExercises(workout, sets);
    },

    async addExercisesToWorkout(workoutId: number, exerciseIds: number[]) {
      await db.transaction('rw', db.workouts, db.sets, async () => {
        const current = await this.getWorkoutExercises(workoutId);
        const next = [...current, ...exerciseIds.filter((id) => !current.includes(id))];
        await db.workouts.update(workoutId, { exerciseIds: [...new Set(next)] });
      });
    },

    async moveExerciseInWorkout(workoutId: number, exerciseId: number, delta: -1 | 1) {
      await db.transaction('rw', db.workouts, db.sets, async () => {
        const current = await this.getWorkoutExercises(workoutId);
        await db.workouts.update(workoutId, { exerciseIds: moveItem(current, exerciseId, delta) });
      });
    },

    /** Removes the exercise and its sets from one workout. */
    async removeExerciseFromWorkout(workoutId: number, exerciseId: number) {
      await db.transaction('rw', db.workouts, db.sets, async () => {
        const current = await this.getWorkoutExercises(workoutId);
        await db.sets
          .where('workoutId')
          .equals(workoutId)
          .filter((s) => s.exerciseId === exerciseId)
          .delete();
        await db.workouts.update(workoutId, {
          exerciseIds: current.filter((id) => id !== exerciseId),
        });
      });
    },

    /** Finishes the workout. Exercises left without sets are dropped from it. */
    async finishWorkout(id: number, now = Date.now()) {
      const count = await db.sets.where('workoutId').equals(id).count();
      if (count === 0) {
        // Nothing recorded: do not keep an empty workout in the history.
        await db.workouts.delete(id);
        return false;
      }
      const sets = await db.sets.where('workoutId').equals(id).toArray();
      const done = new Set(sets.map((s) => s.exerciseId));
      const exerciseIds = (await this.getWorkoutExercises(id)).filter((e) => done.has(e));
      await db.workouts.update(id, { finishedAt: now, exerciseIds });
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

    /** Deletes the exercise, every set recorded for it and its place in workouts. */
    async deleteExercise(id: number) {
      await db.transaction('rw', db.exercises, db.sets, db.workouts, async () => {
        await db.sets.where('exerciseId').equals(id).delete();
        await db.workouts
          .filter((w) => w.exerciseIds?.includes(id) ?? false)
          .modify((w) => {
            w.exerciseIds = w.exerciseIds!.filter((e) => e !== id);
          });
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

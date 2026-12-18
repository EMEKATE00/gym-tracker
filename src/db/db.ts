import Dexie, { type EntityTable } from 'dexie';
import type { BodyLog, Exercise, Workout, WorkoutSet } from './types';
import { SEED, SEED_ADDED_IN_V2, seedExercises, toExercise } from './seed';
import { musclesForExercise } from './exerciseMuscles';

export class GymDB extends Dexie {
  exercises!: EntityTable<Exercise, 'id'>;
  workouts!: EntityTable<Workout, 'id'>;
  sets!: EntityTable<WorkoutSet, 'id'>;
  bodyLogs!: EntityTable<BodyLog, 'id'>;

  constructor(name = 'gym-tracker') {
    super(name);

    // Schema history. Never edit a published version: add a new
    // `this.version(n + 1).stores({...}).upgrade(tx => ...)` instead.
    this.version(1).stores({
      exercises: '++id, name, muscleGroup',
      workouts: '++id, date, finishedAt',
      sets: '++id, workoutId, exerciseId, [workoutId+order]',
      bodyLogs: '++id, date',
    });

    // v2: exercises get primary/secondary muscles (for the body map) and two new seed exercises.
    this.version(2)
      .stores({})
      .upgrade(async (tx) => {
        const exercises = tx.table<Exercise, number>('exercises');
        await exercises.toCollection().modify((e) => {
          Object.assign(e, musclesForExercise(e));
        });
        const existing = new Set((await exercises.toArray()).map((e) => e.name));
        const now = Date.now();
        const toAdd = SEED.filter(
          (s) => SEED_ADDED_IN_V2.includes(s.name) && !existing.has(s.name),
        );
        await exercises.bulkAdd(toAdd.map((s) => toExercise(s, now)) as Exercise[]);
      });

    this.on('populate', (tx) => {
      void tx.table('exercises').bulkAdd(seedExercises());
    });
  }
}

export const db = new GymDB();

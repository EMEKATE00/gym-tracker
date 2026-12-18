import Dexie, { type EntityTable } from 'dexie';
import type { BodyLog, Exercise, Workout, WorkoutSet } from './types';
import { seedExercises } from './seed';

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

    this.on('populate', (tx) => {
      void tx.table('exercises').bulkAdd(seedExercises());
    });
  }
}

export const db = new GymDB();

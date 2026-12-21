import Dexie, { type EntityTable, type Table } from 'dexie';
import type {
  BodyLog,
  CalendarEvent,
  Transaction,
  JournalEntry,
  Goal,
  Exercise,
  Food,
  MealEntry,
  Routine,
  Setting,
  Workout,
  WorkoutSet,
} from './types';
import { SEED, SEED_ADDED_IN, seedExercises, toExercise } from './seed';
import { musclesForExercise } from './exerciseMuscles';

export class GymDB extends Dexie {
  exercises!: EntityTable<Exercise, 'id'>;
  workouts!: EntityTable<Workout, 'id'>;
  sets!: EntityTable<WorkoutSet, 'id'>;
  bodyLogs!: EntityTable<BodyLog, 'id'>;
  routines!: EntityTable<Routine, 'id'>;
  foods!: EntityTable<Food, 'id'>;
  mealEntries!: EntityTable<MealEntry, 'id'>;
  settings!: EntityTable<Setting, 'key'>;
  events!: EntityTable<CalendarEvent, 'id'>;
  transactions!: EntityTable<Transaction, 'id'>;
  journal!: EntityTable<JournalEntry, 'day'>;
  goals!: EntityTable<Goal, 'id'>;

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
        await addSeedExercises(tx.table('exercises'), 2);
      });

    // v3: routines, and machine/cable exercises.
    this.version(3)
      .stores({ routines: '++id, name' })
      .upgrade((tx) => addSeedExercises(tx.table('exercises'), 3));

    // v4: nutrition (foods saved on the device, meal log, settings such as targets).
    this.version(4).stores({
      foods: '++id, name, barcode',
      mealEntries: '++id, day, createdAt',
      settings: 'key',
    });

    // v5: exercises measured by time or distance, for power, CrossFit and athletics.
    this.version(5)
      .stores({})
      .upgrade((tx) => addSeedExercises(tx.table('exercises'), 5));

    // v6: the plank is timed. Switch it to seconds unless it was already logged with reps, and
    // turn routine targets written as reps (≤ 20) into a 30–45 s hold.
    this.version(6)
      .stores({})
      .upgrade(async (tx) => {
        const plank = await tx
          .table<Exercise, number>('exercises')
          .where('name')
          .equals('Plancha')
          .first();
        if (!plank || plank.measure) return;
        const sets = await tx
          .table<WorkoutSet, number>('sets')
          .where('exerciseId')
          .equals(plank.id)
          .toArray();
        if (sets.some((s) => s.reps > 0)) return;
        await tx.table('exercises').update(plank.id, { measure: 'time' });
        await tx
          .table<Routine, number>('routines')
          .toCollection()
          .modify((r) => {
            for (const d of r.days) {
              for (const t of d.exercises) {
                if (t.exerciseId === plank.id && t.repsMax <= 20) {
                  t.repsMin = 30;
                  t.repsMax = 45;
                }
              }
            }
          });
      });

    // v7: a general-purpose calendar (events, tasks, notes).
    this.version(7).stores({ events: '++id, date, category' });

    // v8: manual expenses and income.
    this.version(8).stores({ transactions: '++id, day, kind' });

    // v9: wellbeing journal (one entry per day) and goals.
    this.version(9).stores({ journal: 'day', goals: '++id' });

    this.on('populate', (tx) => {
      void tx.table('exercises').bulkAdd(seedExercises());
    });
  }
}

/** Inserts the seed exercises introduced in `version`, skipping names that already exist. */
async function addSeedExercises(table: Table<Exercise, number>, version: number) {
  const existing = new Set((await table.toArray()).map((e) => e.name));
  const now = Date.now();
  const names = SEED_ADDED_IN[version] ?? [];
  const toAdd = SEED.filter((s) => names.includes(s.name) && !existing.has(s.name));
  await table.bulkAdd(toAdd.map((s) => toExercise(s, now)) as Exercise[]);
}

export const db = new GymDB();

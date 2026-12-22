import { db as defaultDb, type GymDB } from './db';
import type {
  CalendarEvent,
  Transaction,
  JournalEntry,
  Goal,
  BodyLog,
  Exercise,
  ExerciseTarget,
  Food,
  MealEntry,
  MuscleGroup,
  Routine,
  WorkoutSet,
} from './types';
import type { RoutineDraft } from '../lib/routineGenerator';
import type { OffProduct } from '../lib/openFoodFacts';
import { findTemplate } from '../data/routineTemplates';
import { SEED, toExercise } from './seed';
import { defaultMusclesForGroup, type MuscleTargets } from '../lib/muscles';
import { moveItem, nextOrder, workoutExercises } from '../lib/calculations';
import { BACKUP_APP_ID, BACKUP_FORMAT_VERSION, type BackupData } from '../lib/backup';

/** All write operations live here so pages stay thin and the logic is testable. */
/** Drops undefined / empty optional fields of an event. */
function clean(e: Omit<CalendarEvent, 'id' | 'createdAt'>) {
  const out: Record<string, unknown> = {
    title: e.title.trim(),
    date: e.date,
    category: e.category,
  };
  if (e.time) {
    out.time = e.time;
    if (e.endTime && e.endTime > e.time) out.endTime = e.endTime;
  }
  if (e.task) out.task = true;
  if (e.doneDates?.length) out.doneDates = e.doneDates;
  if (e.repeat && e.repeat !== 'none') out.repeat = e.repeat;
  if (e.notes?.trim()) out.notes = e.notes.trim();
  return out;
}

function cleanTx(t: Omit<Transaction, 'id' | 'createdAt'>) {
  const out: Omit<Transaction, 'id' | 'createdAt'> = {
    day: t.day,
    kind: t.kind,
    cents: Math.round(t.cents),
    category: t.category,
  };
  if (t.note?.trim()) out.note = t.note.trim();
  return out;
}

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

    async updateSet(
      id: number,
      changes: Pick<WorkoutSet, 'reps' | 'weightKg' | 'rpe' | 'seconds' | 'meters'>,
    ) {
      // Dexie ignores `undefined` in update(), so clear optional fields explicitly.
      await db.sets
        .where('id')
        .equals(id)
        .modify((s) => {
          s.reps = changes.reps;
          s.weightKg = changes.weightKg;
          for (const key of ['rpe', 'seconds', 'meters'] as const) {
            if (changes[key] === undefined) delete s[key];
            else s[key] = changes[key];
          }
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

    /** Deletes the exercise, every set recorded for it and its place in workouts and routines. */
    async deleteExercise(id: number) {
      const tables = [db.exercises, db.sets, db.workouts, db.routines, db.goals];
      await db.transaction('rw', tables, async () => {
        await db.sets.where('exerciseId').equals(id).delete();
        await db.goals.filter((g) => g.exerciseId === id).delete();
        await db.routines.toCollection().modify((r) => {
          for (const d of r.days) d.exercises = d.exercises.filter((t) => t.exerciseId !== id);
        });
        await db.workouts
          .filter((w) => w.exerciseIds?.includes(id) ?? false)
          .modify((w) => {
            w.exerciseIds = w.exerciseIds!.filter((e) => e !== id);
          });
        await db.exercises.delete(id);
      });
    },

    // ---- Routines ----

    /** Copies a built-in template into "Mis rutinas". Missing seed exercises are re-created. */
    async createRoutineFromTemplate(key: string, now = Date.now()): Promise<number> {
      const template = findTemplate(key);
      if (!template) throw new Error(`Unknown template ${key}`);
      return this.createRoutineFromDraft(
        {
          name: template.name,
          description: template.description,
          days: template.days.map((d) => ({
            name: d.name,
            exercises: d.exercises.map(([name, sets, repsMin, repsMax]) => ({
              name,
              sets,
              repsMin,
              repsMax,
            })),
          })),
        },
        now,
        template.key,
      );
    },

    /** Saves a routine whose exercises are given by name (templates, the generator). */
    async createRoutineFromDraft(
      draft: Pick<RoutineDraft, 'name' | 'description' | 'days'>,
      now = Date.now(),
      templateKey?: string,
    ): Promise<number> {
      return db.transaction('rw', db.exercises, db.routines, async () => {
        const idByName = new Map((await db.exercises.toArray()).map((e) => [e.name, e.id]));
        const resolve = async (name: string) => {
          const known = idByName.get(name);
          if (known !== undefined) return known;
          const seed = SEED.find((s) => s.name === name);
          if (!seed) return null;
          const id = await db.exercises.add(toExercise(seed, now));
          idByName.set(name, id);
          return id;
        };
        const days: Routine['days'] = [];
        for (const day of draft.days) {
          const exercises: ExerciseTarget[] = [];
          for (const { name, sets, repsMin, repsMax, note } of day.exercises) {
            const exerciseId = await resolve(name);
            if (exerciseId === null) continue;
            const target: ExerciseTarget = { exerciseId, sets, repsMin, repsMax };
            if (note) target.note = note;
            exercises.push(target);
          }
          days.push({ name: day.name, exercises });
        }
        const routine: Omit<Routine, 'id'> = {
          name: draft.name,
          description: draft.description,
          days,
          createdAt: now,
        };
        if (templateKey) routine.templateKey = templateKey;
        return db.routines.add(routine);
      });
    },

    async createRoutine(name: string, now = Date.now()): Promise<number> {
      return db.routines.add({
        name: name.trim() || 'Mi rutina',
        days: [{ name: 'Día 1', exercises: [] }],
        createdAt: now,
      });
    },

    async saveRoutine(routine: Routine) {
      await db.routines.put(routine);
    },

    async deleteRoutine(id: number) {
      await db.routines.delete(id);
    },

    /** Starts a workout with the exercises and targets of a routine day. */
    async startWorkoutFromRoutine(routineId: number, dayIndex: number, now = Date.now()) {
      return db.transaction('rw', db.workouts, db.routines, async () => {
        const active = await this.getActiveWorkout();
        if (active) return active.id;
        const routine = await db.routines.get(routineId);
        const day = routine?.days[dayIndex];
        if (!routine || !day) throw new Error('Routine day not found');
        return db.workouts.add({
          date: now,
          exerciseIds: [...new Set(day.exercises.map((t) => t.exerciseId))],
          targets: day.exercises.map((t) => ({ ...t })),
          routineId,
          routineDayIndex: dayIndex,
          title: day.name,
        });
      });
    },

    // ---- Nutrition ----

    async addMealEntry(entry: Omit<MealEntry, 'id' | 'createdAt'>, now = Date.now()) {
      return db.mealEntries.add({ ...entry, createdAt: now });
    },

    async updateMealEntry(id: number, changes: Pick<MealEntry, 'grams' | 'meal'>) {
      await db.mealEntries.update(id, changes);
    },

    async deleteMealEntry(id: number) {
      await db.mealEntries.delete(id);
    },

    /** Copies every entry of one day into another (e.g. "repeat yesterday"). */
    async copyDay(fromDay: string, toDay: string, now = Date.now()) {
      const entries = await db.mealEntries.where('day').equals(fromDay).toArray();
      await db.mealEntries.bulkAdd(
        entries.map((e, i) => {
          const copy: Omit<MealEntry, 'id'> & { id?: number } = {
            ...e,
            day: toDay,
            createdAt: now + i,
          };
          delete copy.id;
          return copy;
        }),
      );
      return entries.length;
    },

    async saveCustomFood(food: Omit<Food, 'id' | 'source' | 'createdAt'> & { id?: number }) {
      if (food.id !== undefined) {
        await db.foods.update(food.id, { ...food });
        return food.id;
      }
      return db.foods.add({ ...food, source: 'custom', createdAt: Date.now() });
    },

    /** Saves an Open Food Facts product on the device (once per barcode). */
    async upsertOffFood(p: OffProduct): Promise<number> {
      return db.transaction('rw', db.foods, async () => {
        const existing = await db.foods.where('barcode').equals(p.barcode).first();
        const { barcode, ...rest } = p;
        if (existing) {
          await db.foods.update(existing.id, { ...rest });
          return existing.id;
        }
        return db.foods.add({ ...rest, barcode, source: 'off', createdAt: Date.now() });
      });
    },

    async deleteFood(id: number) {
      await db.foods.delete(id);
    },

    /** Changes one entry of a settings object stored under `key` (null removes it). */
    async updateSettingEntry(key: string, entry: string, value: unknown) {
      await db.transaction('rw', db.settings, async () => {
        const current = (await db.settings.get(key))?.value;
        const map =
          current && typeof current === 'object' && !Array.isArray(current)
            ? { ...(current as Record<string, unknown>) }
            : {};
        if (value === null || value === undefined) delete map[entry];
        else map[entry] = value;
        await db.settings.put({ key, value: map });
      });
    },

    async getSetting<T>(key: string): Promise<T | undefined> {
      return (await db.settings.get(key))?.value as T | undefined;
    },

    async setSetting(key: string, value: unknown) {
      await db.settings.put({ key, value });
    },

    async addBodyLog(log: Omit<BodyLog, 'id'>) {
      return db.bodyLogs.add(log);
    },

    async updateBodyLog(id: number, bodyWeightKg: number) {
      await db.bodyLogs.update(id, { bodyWeightKg });
    },

    async deleteBodyLog(id: number) {
      await db.bodyLogs.delete(id);
    },

    // Calendar

    /** Moves a one-off item to another day (repeating ones stay where they are). */
    async moveEvent(id: number, day: string) {
      await db.transaction('rw', db.events, async () => {
        const e = await db.events.get(id);
        if (!e || (e.repeat && e.repeat !== 'none')) return;
        await db.events.update(id, { date: day, doneDates: undefined });
      });
    },
    async addEvent(e: Omit<CalendarEvent, 'id' | 'createdAt'>, now = Date.now()) {
      return db.events.add({ ...clean(e), createdAt: now } as CalendarEvent);
    },

    async updateEvent(id: number, e: Omit<CalendarEvent, 'id' | 'createdAt'>) {
      const old = await db.events.get(id);
      if (!old) return;
      // put() so cleared optional fields (time, notes…) really disappear.
      await db.events.put({ ...clean(e), id, createdAt: old.createdAt } as CalendarEvent);
    },

    async deleteEvent(id: number) {
      await db.events.delete(id);
    },

    // Money
    async addTransaction(t: Omit<Transaction, 'id' | 'createdAt'>, now = Date.now()) {
      return db.transactions.add({ ...cleanTx(t), createdAt: now } as Transaction);
    },

    async updateTransaction(id: number, t: Omit<Transaction, 'id' | 'createdAt'>) {
      const old = await db.transactions.get(id);
      if (!old) return;
      await db.transactions.put({ ...cleanTx(t), id, createdAt: old.createdAt } as Transaction);
    },

    async deleteTransaction(id: number) {
      await db.transactions.delete(id);
    },

    // Wellbeing journal
    /** Merges a change into the day's entry; `null` clears a field. */
    async saveJournal(
      day: string,
      patch: {
        mood?: number | null;
        energy?: number | null;
        sleepHours?: number | null;
        note?: string;
        rest?: boolean;
        noSpend?: boolean;
      },
      now = Date.now(),
    ) {
      await db.transaction('rw', db.journal, async () => {
        const entry: JournalEntry = { ...((await db.journal.get(day)) ?? { day }), updatedAt: now };
        for (const key of ['mood', 'energy', 'sleepHours'] as const) {
          if (patch[key] === null) delete entry[key];
          else if (patch[key] !== undefined) entry[key] = patch[key];
        }
        if (patch.note !== undefined) {
          if (patch.note.trim()) entry.note = patch.note.trim();
          else delete entry.note;
        }
        for (const key of ['rest', 'noSpend'] as const) {
          if (patch[key] === true) entry[key] = true;
          else if (patch[key] === false) delete entry[key];
        }
        const empty =
          entry.mood === undefined &&
          entry.energy === undefined &&
          entry.sleepHours === undefined &&
          entry.note === undefined &&
          !entry.rest &&
          !entry.noSpend;
        if (empty) await db.journal.delete(day);
        else await db.journal.put(entry);
      });
    },

    // Goals
    async addGoal(g: Omit<Goal, 'id' | 'createdAt'>, now = Date.now()) {
      return db.goals.add({ ...g, createdAt: now } as Goal);
    },

    async updateGoal(id: number, g: Omit<Goal, 'id' | 'createdAt'>) {
      const old = await db.goals.get(id);
      if (!old) return;
      await db.goals.put({ ...g, id, createdAt: old.createdAt } as Goal);
    },

    async deleteGoal(id: number) {
      await db.goals.delete(id);
    },

    /** Ticks or unticks a task on one day (each occurrence of a repeating task separately). */
    async toggleEventDone(id: number, day: string) {
      await db.transaction('rw', db.events, async () => {
        const e = await db.events.get(id);
        if (!e) return;
        const done = new Set(e.doneDates ?? []);
        if (done.has(day)) done.delete(day);
        else done.add(day);
        await db.events.update(id, { doneDates: [...done].sort() });
      });
    },

    async exportAll(now = Date.now()): Promise<BackupData> {
      const tables = [
        db.exercises,
        db.workouts,
        db.sets,
        db.bodyLogs,
        db.routines,
        db.foods,
        db.mealEntries,
        db.settings,
        db.events,
        db.transactions,
        db.journal,
        db.goals,
      ];
      return db.transaction('r', tables, async () => ({
        app: BACKUP_APP_ID,
        formatVersion: BACKUP_FORMAT_VERSION,
        exportedAt: now,
        exercises: (await db.exercises.toArray()) as Exercise[],
        workouts: await db.workouts.toArray(),
        sets: await db.sets.toArray(),
        bodyLogs: await db.bodyLogs.toArray(),
        routines: await db.routines.toArray(),
        foods: await db.foods.toArray(),
        mealEntries: await db.mealEntries.toArray(),
        settings: await db.settings.toArray(),
        events: await db.events.toArray(),
        transactions: await db.transactions.toArray(),
        journal: await db.journal.toArray(),
        goals: await db.goals.toArray(),
      }));
    },

    /** Replaces ALL data with the backup, atomically. */
    /**
     * "Start from zero": deletes everything logged (workouts, food, weight, agenda, money,
     * journal, goals) but keeps the setup: exercises, routines, own foods and settings.
     */
    async clearLogs() {
      const tables = [
        db.workouts,
        db.sets,
        db.bodyLogs,
        db.mealEntries,
        db.events,
        db.transactions,
        db.journal,
        db.goals,
      ];
      await db.transaction('rw', tables, async () => {
        await Promise.all(tables.map((t) => t.clear()));
      });
    },

    async importAll(data: BackupData) {
      const tables = [
        db.exercises,
        db.workouts,
        db.sets,
        db.bodyLogs,
        db.routines,
        db.foods,
        db.mealEntries,
        db.settings,
        db.events,
        db.transactions,
        db.journal,
        db.goals,
      ];
      await db.transaction('rw', tables, async () => {
        await Promise.all(tables.map((t) => t.clear()));
        await db.routines.bulkAdd(data.routines);
        await db.foods.bulkAdd(data.foods);
        await db.mealEntries.bulkAdd(data.mealEntries);
        await db.settings.bulkPut(data.settings);
        await db.exercises.bulkAdd(data.exercises);
        await db.workouts.bulkAdd(data.workouts);
        await db.sets.bulkAdd(data.sets);
        await db.bodyLogs.bulkAdd(data.bodyLogs);
        await db.events.bulkAdd(data.events);
        await db.transactions.bulkAdd(data.transactions);
        await db.journal.bulkAdd(data.journal);
        await db.goals.bulkAdd(data.goals);
      });
    },
  };
}

export const repo = createRepo(defaultDb);

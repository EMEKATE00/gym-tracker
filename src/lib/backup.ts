import {
  MUSCLE_GROUPS,
  type BodyLog,
  type CalendarEvent,
  type Transaction,
  type JournalEntry,
  type Goal,
  GOAL_KINDS,
  GOAL_METRICS,
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  EVENT_CATEGORIES,
  REPEATS,
  type Food,
  type Macros,
  type MealEntry,
  type Measure,
  type Setting,
  MEALS,
  type ExerciseTarget,
  type Routine,
  type Exercise,
  type MuscleGroup,
  type Workout,
  type WorkoutSet,
} from '../db/types';
import { musclesForExercise } from '../db/exerciseMuscles';
import { isMuscle, type Muscle } from './muscles';

export const BACKUP_APP_ID = 'gym-tracker';
export const BACKUP_FORMAT_VERSION = 8;

export interface BackupData {
  app: typeof BACKUP_APP_ID;
  formatVersion: number;
  exportedAt: number;
  exercises: Exercise[];
  workouts: Workout[];
  sets: WorkoutSet[];
  bodyLogs: BodyLog[];
  /** Since format 3. */
  routines: Routine[];
  /** Since format 4. */
  foods: Food[];
  mealEntries: MealEntry[];
  settings: Setting[];
  /** Since format 6. */
  events: CalendarEvent[];
  /** Since format 7. */
  transactions: Transaction[];
  /** Since format 8. */
  journal: JournalEntry[];
  goals: Goal[];
}

export type ValidationResult = { ok: true; data: BackupData } | { ok: false; error: string };

type Obj = { [key: string]: unknown };
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isId = (v: unknown): v is number => Number.isInteger(v) && (v as number) > 0;
const isOptNum = (v: unknown) => v === undefined || v === null || isNum(v);
const isOptStr = (v: unknown) => v === undefined || v === null || typeof v === 'string';
const isMuscleList = (v: unknown): v is Muscle[] => Array.isArray(v) && v.every(isMuscle);
/** Muscle lists are optional: backups from v1 of the app do not have them. */
const isOptMuscleList = (v: unknown) => v === undefined || isMuscleList(v);

class InvalidBackup extends Error {}

function list<T>(root: Obj, key: string, label: string, parse: (o: Obj) => T | null): T[] {
  const value = root[key];
  if (!Array.isArray(value)) throw new InvalidBackup(`Falta la lista de ${label}.`);
  return value.map((item, i) => {
    const parsed = isObj(item) ? parse(item) : null;
    if (parsed === null) throw new InvalidBackup(`El elemento ${i + 1} de ${label} no es válido.`);
    return parsed;
  });
}

const MEASURES: readonly Measure[] = ['reps', 'time', 'distance'];

const isPosInt = (v: unknown): v is number => Number.isInteger(v) && (v as number) > 0;

function parseTarget(v: unknown): ExerciseTarget | null {
  if (!isObj(v)) return null;
  const { exerciseId, sets, repsMin, repsMax, note } = v;
  if (
    !isId(exerciseId) ||
    !isPosInt(sets) ||
    !isPosInt(repsMin) ||
    !isPosInt(repsMax) ||
    repsMin > repsMax ||
    !isOptStr(note)
  ) {
    return null;
  }
  const target: ExerciseTarget = { exerciseId, sets, repsMin, repsMax };
  if (typeof note === 'string' && note.trim()) target.note = note;
  return target;
}

/** Parses a list of targets; null if any item is invalid. */
function parseTargets(v: unknown): ExerciseTarget[] | null {
  if (!Array.isArray(v)) return null;
  const parsed = v.map(parseTarget);
  return parsed.every((t) => t !== null) ? (parsed as ExerciseTarget[]) : null;
}

function assertUniqueIds(items: { id: number }[], label: string) {
  if (new Set(items.map((i) => i.id)).size !== items.length) {
    throw new InvalidBackup(`Hay ids duplicados en ${label}.`);
  }
}

/** Validates a parsed JSON backup and normalises it (drops unknown fields, nulls → undefined). */
export function validateBackup(input: unknown): ValidationResult {
  try {
    if (!isObj(input) || input.app !== BACKUP_APP_ID) {
      throw new InvalidBackup('El archivo no es una copia de seguridad de Gym Tracker.');
    }
    if (!isNum(input.formatVersion) || input.formatVersion > BACKUP_FORMAT_VERSION) {
      throw new InvalidBackup(
        'La copia es de una versión más reciente de la app. Actualiza la app e inténtalo de nuevo.',
      );
    }

    const exercises = list(input, 'exercises', 'ejercicios', (o) =>
      isId(o.id) &&
      typeof o.name === 'string' &&
      o.name.trim() !== '' &&
      MUSCLE_GROUPS.includes(o.muscleGroup as MuscleGroup) &&
      typeof o.isCustom === 'boolean' &&
      isNum(o.createdAt) &&
      isOptMuscleList(o.primaryMuscles) &&
      isOptMuscleList(o.secondaryMuscles) &&
      (o.measure === undefined || MEASURES.includes(o.measure as Measure))
        ? {
            id: o.id,
            name: o.name,
            muscleGroup: o.muscleGroup as MuscleGroup,
            ...(isMuscleList(o.primaryMuscles) && isMuscleList(o.secondaryMuscles)
              ? { primaryMuscles: o.primaryMuscles, secondaryMuscles: o.secondaryMuscles }
              : musclesForExercise({ name: o.name, muscleGroup: o.muscleGroup as MuscleGroup })),
            ...(o.measure === 'time' || o.measure === 'distance'
              ? { measure: o.measure as Measure }
              : {}),
            isCustom: o.isCustom,
            createdAt: o.createdAt,
          }
        : null,
    );
    const workouts = list(input, 'workouts', 'entrenos', (o) =>
      isId(o.id) &&
      isNum(o.date) &&
      isOptStr(o.notes) &&
      isOptNum(o.finishedAt) &&
      (o.exerciseIds === undefined ||
        (Array.isArray(o.exerciseIds) && o.exerciseIds.every(isId))) &&
      (o.routineId === undefined || isId(o.routineId)) &&
      (o.routineDayIndex === undefined || Number.isInteger(o.routineDayIndex)) &&
      isOptStr(o.title) &&
      (o.targets === undefined || parseTargets(o.targets) !== null)
        ? {
            id: o.id,
            date: o.date,
            notes: (o.notes as string | null) ?? undefined,
            exerciseIds: o.exerciseIds as number[] | undefined,
            finishedAt: (o.finishedAt as number | null) ?? undefined,
            routineId: o.routineId as number | undefined,
            routineDayIndex: o.routineDayIndex as number | undefined,
            title: (o.title as string | null) ?? undefined,
            targets: o.targets === undefined ? undefined : parseTargets(o.targets)!,
          }
        : null,
    );
    const sets = list(input, 'sets', 'series', (o) =>
      isId(o.id) &&
      isId(o.workoutId) &&
      isId(o.exerciseId) &&
      isNum(o.order) &&
      isNum(o.reps) &&
      o.reps >= 0 &&
      isNum(o.weightKg) &&
      o.weightKg >= 0 &&
      isOptNum(o.rpe) &&
      (o.seconds === undefined || (isNum(o.seconds) && o.seconds >= 0)) &&
      (o.meters === undefined || (isNum(o.meters) && o.meters >= 0))
        ? {
            id: o.id,
            workoutId: o.workoutId,
            exerciseId: o.exerciseId,
            order: o.order,
            reps: o.reps,
            weightKg: o.weightKg,
            rpe: (o.rpe as number | null) ?? undefined,
            ...(isNum(o.seconds) ? { seconds: o.seconds } : {}),
            ...(isNum(o.meters) ? { meters: o.meters } : {}),
          }
        : null,
    );
    const bodyLogs = list(input, 'bodyLogs', 'registros de peso corporal', (o) =>
      isId(o.id) && isNum(o.date) && isNum(o.bodyWeightKg) && o.bodyWeightKg > 0
        ? { id: o.id, date: o.date, bodyWeightKg: o.bodyWeightKg }
        : null,
    );

    // Routines were added in format 3: older backups simply have none.
    const routines =
      input.routines === undefined
        ? []
        : list(input, 'routines', 'rutinas', (o): Routine | null => {
            if (!isId(o.id) || typeof o.name !== 'string' || !o.name.trim()) return null;
            if (!isOptStr(o.description) || !isOptStr(o.templateKey) || !isNum(o.createdAt)) {
              return null;
            }
            if (!Array.isArray(o.days)) return null;
            const days = o.days.map((d) => {
              if (!isObj(d) || typeof d.name !== 'string') return null;
              const exercises = parseTargets(d.exercises);
              return exercises ? { name: d.name, exercises } : null;
            });
            if (days.some((d) => d === null)) return null;
            return {
              id: o.id,
              name: o.name,
              description: (o.description as string | null) ?? undefined,
              templateKey: (o.templateKey as string | null) ?? undefined,
              createdAt: o.createdAt,
              days: days as Routine['days'],
            };
          });

    assertUniqueIds(exercises, 'ejercicios');
    assertUniqueIds(routines, 'rutinas');

    // Nutrition was added in format 4.
    const parseMacros = (v: unknown): Macros | null => {
      if (!isObj(v)) return null;
      const { kcal, protein, carbs, fat } = v;
      return isNum(kcal) &&
        isNum(protein) &&
        isNum(carbs) &&
        isNum(fat) &&
        kcal >= 0 &&
        protein >= 0 &&
        carbs >= 0 &&
        fat >= 0
        ? { kcal, protein, carbs, fat }
        : null;
    };
    const foods =
      input.foods === undefined
        ? []
        : list(input, 'foods', 'alimentos', (o): Food | null => {
            const m = parseMacros(o);
            if (!m || !isId(o.id) || typeof o.name !== 'string' || !o.name.trim()) return null;
            if (o.source !== 'custom' && o.source !== 'off') return null;
            if (!isOptStr(o.brand) || !isOptStr(o.barcode) || !isOptNum(o.servingG)) return null;
            if (!isNum(o.createdAt)) return null;
            const food: Food = {
              id: o.id,
              name: o.name,
              source: o.source,
              createdAt: o.createdAt,
              ...m,
            };
            if (typeof o.brand === 'string') food.brand = o.brand;
            if (typeof o.barcode === 'string') food.barcode = o.barcode;
            if (isNum(o.servingG)) food.servingG = o.servingG;
            return food;
          });
    const mealEntries =
      input.mealEntries === undefined
        ? []
        : list(input, 'mealEntries', 'comidas', (o): MealEntry | null => {
            const per100 = parseMacros(o.per100);
            if (!per100 || !isId(o.id) || typeof o.name !== 'string') return null;
            if (typeof o.day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(o.day)) return null;
            if (!MEALS.includes(o.meal as MealEntry['meal'])) return null;
            if (!isNum(o.grams) || o.grams <= 0 || !isNum(o.createdAt)) return null;
            if (!isOptStr(o.brand) || !isOptStr(o.ref) || !isOptNum(o.servingG)) return null;
            const entry: MealEntry = {
              id: o.id,
              day: o.day,
              meal: o.meal as MealEntry['meal'],
              name: o.name,
              grams: o.grams,
              per100,
              createdAt: o.createdAt,
            };
            if (typeof o.brand === 'string') entry.brand = o.brand;
            if (typeof o.ref === 'string') entry.ref = o.ref;
            if (isNum(o.servingG)) entry.servingG = o.servingG;
            return entry;
          });
    // Only known settings are restored.
    const SETTING_KEYS = ['nutrition', 'recipeRatings', 'recipeCustom'];
    const settings = (Array.isArray(input.settings) ? input.settings : []).filter(
      (s): s is Setting =>
        isObj(s) && typeof s.key === 'string' && SETTING_KEYS.includes(s.key) && isObj(s.value),
    );
    assertUniqueIds(foods, 'alimentos');
    assertUniqueIds(mealEntries, 'comidas');
    assertUniqueIds(workouts, 'entrenos');
    assertUniqueIds(sets, 'series');
    assertUniqueIds(bodyLogs, 'registros de peso corporal');

    const exerciseIds = new Set(exercises.map((e) => e.id));
    const workoutIds = new Set(workouts.map((w) => w.id));
    // Drop references to exercises that are not in the backup.
    for (const w of workouts) {
      if (w.exerciseIds) w.exerciseIds = w.exerciseIds.filter((id) => exerciseIds.has(id));
      if (w.targets) w.targets = w.targets.filter((t) => exerciseIds.has(t.exerciseId));
      for (const key of Object.keys(w) as (keyof Workout)[]) {
        if (w[key] === undefined) delete w[key];
      }
    }
    for (const r of routines) {
      for (const d of r.days)
        d.exercises = d.exercises.filter((t) => exerciseIds.has(t.exerciseId));
    }

    // The calendar was added in format 6.
    const isDay = (v: unknown): v is string =>
      typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
    const isTime = (v: unknown): v is string => typeof v === 'string' && /^\d{2}:\d{2}$/.test(v);
    const events =
      input.events === undefined
        ? []
        : list(input, 'events', 'eventos', (o): CalendarEvent | null => {
            if (!isId(o.id) || typeof o.title !== 'string' || !isDay(o.date)) return null;
            if (!EVENT_CATEGORIES.includes(o.category as CalendarEvent['category'])) return null;
            if (!isNum(o.createdAt)) return null;
            const ev: CalendarEvent = {
              id: o.id,
              title: o.title,
              date: o.date,
              category: o.category as CalendarEvent['category'],
              createdAt: o.createdAt,
            };
            if (isTime(o.time)) ev.time = o.time;
            if (ev.time && isTime(o.endTime)) ev.endTime = o.endTime;
            if (o.task === true) ev.task = true;
            if (Array.isArray(o.doneDates)) ev.doneDates = o.doneDates.filter(isDay);
            if (
              REPEATS.includes(o.repeat as CalendarEvent['repeat'] & string) &&
              o.repeat !== 'none'
            )
              ev.repeat = o.repeat as CalendarEvent['repeat'];
            if (typeof o.notes === 'string' && o.notes) ev.notes = o.notes;
            return ev;
          });
    assertUniqueIds(events, 'eventos');

    // Expenses and income were added in format 7.
    const transactions =
      input.transactions === undefined
        ? []
        : list(input, 'transactions', 'movimientos', (o): Transaction | null => {
            if (!isId(o.id) || !isDay(o.day) || !isNum(o.createdAt)) return null;
            if (o.kind !== 'expense' && o.kind !== 'income') return null;
            if (!Number.isInteger(o.cents) || (o.cents as number) <= 0) return null;
            const cats: readonly string[] =
              o.kind === 'expense' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;
            if (typeof o.category !== 'string' || !cats.includes(o.category)) return null;
            const t: Transaction = {
              id: o.id,
              day: o.day,
              kind: o.kind,
              cents: o.cents as number,
              category: o.category as Transaction['category'],
              createdAt: o.createdAt,
            };
            if (typeof o.note === 'string' && o.note) t.note = o.note;
            return t;
          });
    assertUniqueIds(transactions, 'movimientos');

    // Wellbeing journal and goals were added in format 8.
    const scale = (v: unknown) => Number.isInteger(v) && (v as number) >= 1 && (v as number) <= 5;
    const journal =
      input.journal === undefined
        ? []
        : list(input, 'journal', 'diario de bienestar', (o): JournalEntry | null => {
            if (!isDay(o.day) || !isNum(o.updatedAt)) return null;
            const e: JournalEntry = { day: o.day, updatedAt: o.updatedAt };
            if (o.mood !== undefined && o.mood !== null) {
              if (!scale(o.mood)) return null;
              e.mood = o.mood as number;
            }
            if (o.energy !== undefined && o.energy !== null) {
              if (!scale(o.energy)) return null;
              e.energy = o.energy as number;
            }
            if (o.sleepHours !== undefined && o.sleepHours !== null) {
              if (!isNum(o.sleepHours) || o.sleepHours < 0 || o.sleepHours > 24) return null;
              e.sleepHours = o.sleepHours;
            }
            if (typeof o.note === 'string' && o.note) e.note = o.note;
            if (o.rest === true) e.rest = true;
            if (o.noSpend === true) e.noSpend = true;
            return e;
          });
    if (new Set(journal.map((e) => e.day)).size !== journal.length) {
      throw new InvalidBackup('El diario de bienestar tiene días repetidos.');
    }
    const goals =
      input.goals === undefined
        ? []
        : list(input, 'goals', 'metas', (o): Goal | null => {
            if (!isId(o.id) || !isDay(o.startDay) || !isNum(o.createdAt)) return null;
            if (!GOAL_KINDS.includes(o.kind as Goal['kind'])) return null;
            if (!isNum(o.target) || o.target <= 0) return null;
            const g: Goal = {
              id: o.id,
              kind: o.kind as Goal['kind'],
              target: o.target,
              startDay: o.startDay,
              createdAt: o.createdAt,
            };
            if (g.kind === 'lift') {
              if (!isId(o.exerciseId)) return null;
              if (!GOAL_METRICS.includes(o.metric as NonNullable<Goal['metric']>)) return null;
              g.exerciseId = o.exerciseId;
              g.metric = o.metric as Goal['metric'];
            }
            if (isNum(o.startValue)) g.startValue = o.startValue;
            if (isDay(o.deadline)) g.deadline = o.deadline;
            return g;
          });
    assertUniqueIds(goals, 'metas');

    const liveGoals = goals.filter(
      (g) => g.exerciseId === undefined || exerciseIds.has(g.exerciseId),
    );
    goals.splice(0, goals.length, ...liveGoals);

    const orphan = sets.find((s) => !exerciseIds.has(s.exerciseId) || !workoutIds.has(s.workoutId));
    if (orphan) {
      throw new InvalidBackup(`La serie ${orphan.id} apunta a un ejercicio o entreno inexistente.`);
    }

    return {
      ok: true,
      data: {
        app: BACKUP_APP_ID,
        formatVersion: input.formatVersion,
        exportedAt: isNum(input.exportedAt) ? input.exportedAt : 0,
        exercises,
        workouts,
        sets,
        bodyLogs,
        routines,
        foods,
        mealEntries,
        settings,
        events,
        transactions,
        journal,
        goals,
      },
    };
  } catch (e) {
    if (e instanceof InvalidBackup) return { ok: false, error: e.message };
    throw e;
  }
}

/** Parses the text of a backup file. Never throws. */
export function parseBackup(text: string): ValidationResult {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return { ok: false, error: 'El archivo no es un JSON válido.' };
  }
  return validateBackup(json);
}

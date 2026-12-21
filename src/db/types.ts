/** All timestamps are milliseconds since epoch (Date.now()). */

import type { Muscle } from '../lib/muscles';

export const MUSCLE_GROUPS = [
  'Pecho',
  'Espalda',
  'Hombros',
  'Bíceps',
  'Tríceps',
  'Piernas',
  'Glúteos',
  'Core',
  'Cardio',
  'Otros',
] as const;

export type MuscleGroup = (typeof MUSCLE_GROUPS)[number];

/**
 * What a set of the exercise records: repetitions (with optional weight), a
 * time (plank, bike) or a distance with an optional time (run, row, farmer walk).
 */
export type Measure = 'reps' | 'time' | 'distance';

export interface Exercise {
  id: number;
  name: string;
  /** Used for filtering in the exercise picker. */
  muscleGroup: MuscleGroup;
  /** Muscles that do most of the work: a set counts 1 for each of them. */
  primaryMuscles: Muscle[];
  /** Helper muscles: a set counts ½ for each of them. */
  secondaryMuscles: Muscle[];
  /** Default 'reps'. */
  measure?: Measure;
  isCustom: boolean;
  createdAt: number;
}

export interface Workout {
  id: number;
  /** Start time of the workout. */
  date: number;
  notes?: string;
  /**
   * Exercises of the workout in display order, including those without sets
   * yet. Optional: older workouts only have sets (see `workoutExercises`).
   */
  exerciseIds?: number[];
  /** Undefined while the workout is in progress. */
  finishedAt?: number;
  /** Set when the workout was started from a routine. */
  routineId?: number;
  routineDayIndex?: number;
  /** Snapshot of the routine day name, e.g. "Torso A". */
  title?: string;
  /** Targets copied from the routine when the workout started. */
  targets?: ExerciseTarget[];
}

/**
 * Planned sets and range for an exercise. For time exercises the range is in
 * seconds, for distance exercises in metres.
 */
export interface ExerciseTarget {
  exerciseId: number;
  sets: number;
  repsMin: number;
  repsMax: number;
  /** Intensity or format, e.g. "RPE 8", "AMRAP 12 min". */
  note?: string;
}

export interface RoutineDay {
  name: string;
  exercises: ExerciseTarget[];
}

export interface Routine {
  id: number;
  name: string;
  description?: string;
  days: RoutineDay[];
  /** Template it was copied from, if any. */
  templateKey?: string;
  createdAt: number;
}

export interface WorkoutSet {
  id: number;
  workoutId: number;
  exerciseId: number;
  /** Position inside the workout; also defines the order of exercises. */
  order: number;
  /** 0 for time and distance exercises (so they add no reps × kg volume). */
  reps: number;
  weightKg: number;
  rpe?: number;
  /** Time exercises; optional for distance ones (e.g. a 5 km run in 25 min). */
  seconds?: number;
  /** Distance exercises. */
  meters?: number;
}

export interface BodyLog {
  id: number;
  date: number;
  bodyWeightKg: number;
}

// ---- Nutrition ----

export const MEALS = ['desayuno', 'comida', 'merienda', 'cena', 'snacks'] as const;
export type Meal = (typeof MEALS)[number];

export const MEAL_LABELS: Record<Meal, string> = {
  desayuno: 'Desayuno',
  comida: 'Comida',
  merienda: 'Merienda',
  cena: 'Cena',
  snacks: 'Picoteo',
};

/** Energy and macronutrients. For foods they are per 100 g. */
export interface Macros {
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
}

/** A food stored on the device: created by the user or saved from Open Food Facts. */
export interface Food extends Macros {
  id: number;
  name: string;
  brand?: string;
  /** Typical portion in grams, if known. */
  servingG?: number;
  barcode?: string;
  source: 'custom' | 'off';
  createdAt: number;
}

/**
 * Something eaten. Keeps a snapshot of the nutrition values so editing or
 * deleting a food never changes past days.
 */
export interface MealEntry {
  id: number;
  /** Local day, "YYYY-MM-DD". */
  day: string;
  meal: Meal;
  name: string;
  brand?: string;
  grams: number;
  per100: Macros;
  /** Where it came from: "base:<key>", "food:<id>", "off:<barcode>" or "recipe:<key>". */
  ref?: string;
  /** Typical portion of the source, to offer it again. */
  servingG?: number;
  createdAt: number;
}

export interface Setting {
  key: string;
  value: unknown;
}

/** Calendar categories; the colour of each lives in `src/lib/calendar.ts`. */
export const EVENT_CATEGORIES = ['entreno', 'comida', 'compras', 'personal', 'otro'] as const;
export type EventCategory = (typeof EVENT_CATEGORIES)[number];

export const REPEATS = ['none', 'daily', 'weekly', 'monthly'] as const;
export type Repeat = (typeof REPEATS)[number];

/** Anything on the calendar: an event, a task to tick off, or a note. */
export interface CalendarEvent {
  id: number;
  title: string;
  /** First (or only) day, "YYYY-MM-DD". */
  date: string;
  /** "HH:MM"; absent = all day. */
  time?: string;
  /** "HH:MM", only with `time`. */
  endTime?: string;
  category: EventCategory;
  /** A task shows a checkbox. */
  task?: boolean;
  /** Days on which the task was done (one per occurrence when it repeats). */
  doneDates?: string[];
  repeat?: Repeat;
  notes?: string;
  createdAt: number;
}

export const EXPENSE_CATEGORIES = [
  'comida',
  'super',
  'transporte',
  'ocio',
  'casa',
  'salud',
  'ropa',
  'otro',
] as const;
export const INCOME_CATEGORIES = ['nomina', 'extra', 'regalo', 'otro'] as const;
export type MoneyKind = 'expense' | 'income';
export type MoneyCategory =
  (typeof EXPENSE_CATEGORIES)[number] | (typeof INCOME_CATEGORIES)[number];

/** A manual money movement (no bank connection). */
export interface Transaction {
  id: number;
  /** "YYYY-MM-DD". */
  day: string;
  kind: MoneyKind;
  /** Always positive, in cents (avoids rounding errors). */
  cents: number;
  category: MoneyCategory;
  note?: string;
  createdAt: number;
}

/** One line a day about how you feel. Keyed by day. */
export interface JournalEntry {
  /** "YYYY-MM-DD". */
  day: string;
  /** 1–5. */
  mood?: number;
  /** 1–5. */
  energy?: number;
  /** Hours slept the night before, in 0.5 steps. */
  sleepHours?: number;
  note?: string;
  /** Marked as a rest day in the day sheet (no workout expected). */
  rest?: true;
  /** "Nothing spent today", marked in the day sheet. */
  noSpend?: true;
  updatedAt: number;
}

export const GOAL_KINDS = ['lift', 'bodyweight', 'savings', 'workouts'] as const;
export type GoalKind = (typeof GOAL_KINDS)[number];
/** What a lift goal measures, by kind of exercise. */
export const GOAL_METRICS = ['maxWeight', 'maxReps', 'maxSeconds', 'maxMeters'] as const;
export type GoalMetric = (typeof GOAL_METRICS)[number];

/** A target that fills itself from the data you already log. */
export interface Goal {
  id: number;
  kind: GoalKind;
  /**
   * lift: kg, reps, seconds or meters (see `metric`); bodyweight: kg;
   * savings: cents; workouts: number of workouts.
   */
  target: number;
  exerciseId?: number;
  metric?: GoalMetric;
  /** Counting starts here (savings, workouts). */
  startDay: string;
  /** Where you were when you set it (lift record, body weight), for the progress bar. */
  startValue?: number;
  /** Optional "YYYY-MM-DD". */
  deadline?: string;
  createdAt: number;
}

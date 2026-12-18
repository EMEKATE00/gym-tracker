/** All timestamps are milliseconds since epoch (Date.now()). */

export const MUSCLE_GROUPS = [
  'Pecho',
  'Espalda',
  'Hombros',
  'Bíceps',
  'Tríceps',
  'Piernas',
  'Glúteos',
  'Core',
  'Otros',
] as const;

export type MuscleGroup = (typeof MUSCLE_GROUPS)[number];

export interface Exercise {
  id?: number;
  name: string;
  muscleGroup: MuscleGroup;
  isCustom: boolean;
  createdAt: number;
}

export interface Workout {
  id?: number;
  /** Start time of the workout. */
  date: number;
  notes?: string;
  /** Undefined while the workout is in progress. */
  finishedAt?: number;
}

export interface WorkoutSet {
  id?: number;
  workoutId: number;
  exerciseId: number;
  /** Position inside the workout; also defines the order of exercises. */
  order: number;
  reps: number;
  weightKg: number;
  rpe?: number;
}

export interface BodyLog {
  id?: number;
  date: number;
  bodyWeightKg: number;
}

/** Entity that has been read from the database, so its id is known. */
export type Stored<T extends { id?: number }> = T & { id: number };

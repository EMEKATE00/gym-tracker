import type { Exercise, MuscleGroup, Workout, WorkoutSet } from '../db/types';

export const MUSCLES = [
  'pecho',
  'hombros',
  'biceps',
  'triceps',
  'antebrazos',
  'trapecio',
  'dorsales',
  'lumbares',
  'abdominales',
  'oblicuos',
  'gluteos',
  'cuadriceps',
  'isquiotibiales',
  'aductores',
  'gemelos',
] as const;

export type Muscle = (typeof MUSCLES)[number];

export const MUSCLE_LABELS: Record<Muscle, string> = {
  pecho: 'Pecho',
  hombros: 'Hombros',
  biceps: 'Bíceps',
  triceps: 'Tríceps',
  antebrazos: 'Antebrazos',
  trapecio: 'Trapecio',
  dorsales: 'Dorsales',
  lumbares: 'Lumbares',
  abdominales: 'Abdominales',
  oblicuos: 'Oblicuos',
  gluteos: 'Glúteos',
  cuadriceps: 'Cuádriceps',
  isquiotibiales: 'Isquiotibiales',
  aductores: 'Aductores',
  gemelos: 'Gemelos',
};

export const isMuscle = (v: unknown): v is Muscle => MUSCLES.includes(v as Muscle);

export interface MuscleTargets {
  primaryMuscles: Muscle[];
  secondaryMuscles: Muscle[];
}

/** Fallback for custom exercises: the muscle group's main muscle. */
export function defaultMusclesForGroup(group: MuscleGroup): MuscleTargets {
  const primary: Record<MuscleGroup, Muscle[]> = {
    Pecho: ['pecho'],
    Espalda: ['dorsales'],
    Hombros: ['hombros'],
    Bíceps: ['biceps'],
    Tríceps: ['triceps'],
    Piernas: ['cuadriceps'],
    Glúteos: ['gluteos'],
    Core: ['abdominales'],
    Cardio: ['cuadriceps', 'gemelos'],
    Otros: [],
  };
  return { primaryMuscles: [...primary[group]], secondaryMuscles: [] };
}

/** A set counts 1 for each primary muscle and ½ for each secondary one. */
export const SECONDARY_WEIGHT = 0.5;

export type MuscleSets = Record<Muscle, number>;

export const emptyMuscleSets = (): MuscleSets =>
  Object.fromEntries(MUSCLES.map((m) => [m, 0])) as MuscleSets;

/** Effective sets per muscle for the workouts that started at or after `since`. */
export function muscleSetCounts(
  sets: readonly WorkoutSet[],
  workouts: readonly Workout[],
  exercises: readonly Pick<Exercise, 'id' | 'primaryMuscles' | 'secondaryMuscles'>[],
  since: number,
): MuscleSets {
  const recent = new Set(workouts.filter((w) => w.date >= since).map((w) => w.id));
  const byId = new Map(exercises.map((e) => [e.id, e]));
  const counts = emptyMuscleSets();
  for (const s of sets) {
    if (!recent.has(s.workoutId)) continue;
    const ex = byId.get(s.exerciseId);
    if (!ex) continue;
    for (const m of ex.primaryMuscles) counts[m] += 1;
    for (const m of ex.secondaryMuscles) counts[m] += SECONDARY_WEIGHT;
  }
  return counts;
}

/**
 * Upper bounds (inclusive) of each heat level for weekly sets. Around 10–20
 * weekly sets per muscle is the usual hypertrophy range, so it reads as "full".
 */
export const HEAT_THRESHOLDS = [0, 3, 7, 11, 15] as const;

/** 0 = untrained … 5 = 16+ sets. `weeks` scales the thresholds for longer periods. */
export function heatLevel(sets: number, weeks = 1): number {
  if (sets <= 0) return 0;
  const idx = HEAT_THRESHOLDS.findIndex((t, i) => i > 0 && sets <= t * weeks);
  return idx === -1 ? 5 : idx;
}

/** Weekly sets per muscle planned by a routine, doing each day once. */
export function plannedMuscleSets(
  items: readonly {
    sets: number;
    primaryMuscles: readonly Muscle[];
    secondaryMuscles: readonly Muscle[];
  }[],
): MuscleSets {
  const counts = emptyMuscleSets();
  for (const item of items) {
    for (const m of item.primaryMuscles) counts[m] += item.sets;
    for (const m of item.secondaryMuscles) counts[m] += item.sets * SECONDARY_WEIGHT;
  }
  return counts;
}

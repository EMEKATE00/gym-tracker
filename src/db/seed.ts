import type { Exercise, MuscleGroup } from './types';
import type { Muscle } from '../lib/muscles';

interface SeedExercise {
  name: string;
  group: Exclude<MuscleGroup, 'Otros'>;
  primary: Muscle[];
  secondary?: Muscle[];
}

/** Built-in exercises with the muscles they train. Names are the identity used by migrations. */
export const SEED: SeedExercise[] = [
  { name: 'Press banca', group: 'Pecho', primary: ['pecho'], secondary: ['triceps', 'hombros'] },
  {
    name: 'Press inclinado con mancuernas',
    group: 'Pecho',
    primary: ['pecho', 'hombros'],
    secondary: ['triceps'],
  },
  { name: 'Aperturas con mancuernas', group: 'Pecho', primary: ['pecho'], secondary: ['hombros'] },
  { name: 'Fondos', group: 'Pecho', primary: ['pecho', 'triceps'], secondary: ['hombros'] },
  {
    name: 'Dominadas',
    group: 'Espalda',
    primary: ['dorsales'],
    secondary: ['biceps', 'antebrazos', 'trapecio'],
  },
  {
    name: 'Remo con barra',
    group: 'Espalda',
    primary: ['dorsales', 'trapecio'],
    secondary: ['biceps', 'lumbares', 'hombros'],
  },
  { name: 'Jalón al pecho', group: 'Espalda', primary: ['dorsales'], secondary: ['biceps'] },
  {
    name: 'Remo en polea baja',
    group: 'Espalda',
    primary: ['dorsales'],
    secondary: ['biceps', 'trapecio'],
  },
  {
    name: 'Encogimientos con mancuernas',
    group: 'Espalda',
    primary: ['trapecio'],
    secondary: ['antebrazos'],
  },
  {
    name: 'Press militar',
    group: 'Hombros',
    primary: ['hombros'],
    secondary: ['triceps', 'trapecio'],
  },
  { name: 'Elevaciones laterales', group: 'Hombros', primary: ['hombros'] },
  { name: 'Face pull', group: 'Hombros', primary: ['hombros', 'trapecio'] },
  {
    name: 'Curl bíceps con barra',
    group: 'Bíceps',
    primary: ['biceps'],
    secondary: ['antebrazos'],
  },
  { name: 'Curl martillo', group: 'Bíceps', primary: ['biceps', 'antebrazos'] },
  { name: 'Extensión de tríceps en polea', group: 'Tríceps', primary: ['triceps'] },
  { name: 'Press francés', group: 'Tríceps', primary: ['triceps'] },
  {
    name: 'Sentadilla',
    group: 'Piernas',
    primary: ['cuadriceps', 'gluteos'],
    secondary: ['aductores', 'lumbares'],
  },
  { name: 'Prensa de piernas', group: 'Piernas', primary: ['cuadriceps'], secondary: ['gluteos'] },
  {
    name: 'Zancadas',
    group: 'Piernas',
    primary: ['cuadriceps', 'gluteos'],
    secondary: ['isquiotibiales', 'aductores'],
  },
  { name: 'Extensión de cuádriceps', group: 'Piernas', primary: ['cuadriceps'] },
  { name: 'Curl femoral', group: 'Piernas', primary: ['isquiotibiales'], secondary: ['gemelos'] },
  { name: 'Elevación de gemelos', group: 'Piernas', primary: ['gemelos'] },
  {
    name: 'Peso muerto',
    group: 'Glúteos',
    primary: ['gluteos', 'isquiotibiales', 'lumbares'],
    secondary: ['trapecio', 'cuadriceps', 'antebrazos'],
  },
  {
    name: 'Peso muerto rumano',
    group: 'Glúteos',
    primary: ['isquiotibiales', 'gluteos'],
    secondary: ['lumbares'],
  },
  { name: 'Hip thrust', group: 'Glúteos', primary: ['gluteos'], secondary: ['isquiotibiales'] },
  { name: 'Plancha', group: 'Core', primary: ['abdominales'], secondary: ['oblicuos'] },
  {
    name: 'Rueda abdominal',
    group: 'Core',
    primary: ['abdominales'],
    secondary: ['oblicuos', 'dorsales'],
  },
];

/** Exercises added after v1 of the app; inserted by the v2 migration on existing installs. */
export const SEED_ADDED_IN_V2 = ['Encogimientos con mancuernas', 'Elevación de gemelos'];

const SEED_BY_NAME = new Map(SEED.map((s) => [s.name, s]));

export function seedMusclesFor(name: string) {
  const s = SEED_BY_NAME.get(name);
  return s ? { primaryMuscles: [...s.primary], secondaryMuscles: [...(s.secondary ?? [])] } : null;
}

export function toExercise(s: SeedExercise, now: number): Omit<Exercise, 'id'> {
  return {
    name: s.name,
    muscleGroup: s.group,
    primaryMuscles: [...s.primary],
    secondaryMuscles: [...(s.secondary ?? [])],
    isCustom: false,
    createdAt: now,
  };
}

export function seedExercises(now = Date.now()): Omit<Exercise, 'id'>[] {
  return SEED.map((s) => toExercise(s, now));
}

import type { Exercise, Measure, MuscleGroup } from './types';
import type { Muscle } from '../lib/muscles';

interface SeedExercise {
  name: string;
  group: Exclude<MuscleGroup, 'Otros'>;
  primary: Muscle[];
  secondary?: Muscle[];
  measure?: Measure;
}

// v5: strength, power, CrossFit and athletics (time and distance exercises).
function SEED_V5_LIST(): SeedExercise[] {
  return [
    {
      name: 'Sentadilla frontal',
      group: 'Piernas',
      primary: ['cuadriceps', 'gluteos'],
      secondary: ['abdominales', 'lumbares'],
    },
    {
      name: 'Peso muerto sumo',
      group: 'Glúteos',
      primary: ['gluteos', 'isquiotibiales', 'aductores'],
      secondary: ['lumbares', 'trapecio', 'antebrazos', 'cuadriceps'],
    },
    {
      name: 'Press banca con pausa',
      group: 'Pecho',
      primary: ['pecho'],
      secondary: ['triceps', 'hombros'],
    },
    {
      name: 'Press banca agarre cerrado',
      group: 'Tríceps',
      primary: ['triceps', 'pecho'],
      secondary: ['hombros'],
    },
    {
      name: 'Press banca con mancuernas',
      group: 'Pecho',
      primary: ['pecho'],
      secondary: ['triceps', 'hombros'],
    },
    {
      name: 'Press de hombros con mancuernas',
      group: 'Hombros',
      primary: ['hombros'],
      secondary: ['triceps'],
    },
    {
      name: 'Remo con mancuerna',
      group: 'Espalda',
      primary: ['dorsales'],
      secondary: ['biceps', 'trapecio'],
    },
    {
      name: 'Sentadilla goblet',
      group: 'Piernas',
      primary: ['cuadriceps', 'gluteos'],
      secondary: ['abdominales'],
    },
    {
      name: 'Zancadas búlgaras',
      group: 'Piernas',
      primary: ['cuadriceps', 'gluteos'],
      secondary: ['isquiotibiales', 'aductores'],
    },
    { name: 'Curl nórdico', group: 'Piernas', primary: ['isquiotibiales'], secondary: ['gemelos'] },
    {
      name: 'Flexiones',
      group: 'Pecho',
      primary: ['pecho'],
      secondary: ['triceps', 'hombros', 'abdominales'],
    },
    {
      name: 'Toes to bar',
      group: 'Core',
      primary: ['abdominales'],
      secondary: ['oblicuos', 'dorsales', 'antebrazos'],
    },
    { name: 'Pallof press', group: 'Core', primary: ['oblicuos'], secondary: ['abdominales'] },
    {
      name: 'Cargada de potencia',
      group: 'Piernas',
      primary: ['gluteos', 'isquiotibiales', 'cuadriceps', 'trapecio'],
      secondary: ['lumbares', 'hombros', 'gemelos', 'antebrazos'],
    },
    {
      name: 'Push press',
      group: 'Hombros',
      primary: ['hombros', 'triceps'],
      secondary: ['cuadriceps', 'gluteos'],
    },
    {
      name: 'Arranque con mancuerna',
      group: 'Hombros',
      primary: ['gluteos', 'hombros'],
      secondary: ['isquiotibiales', 'trapecio', 'cuadriceps'],
    },
    {
      name: 'Saltos al cajón',
      group: 'Piernas',
      primary: ['cuadriceps', 'gluteos'],
      secondary: ['gemelos'],
    },
    {
      name: 'Salto horizontal',
      group: 'Piernas',
      primary: ['gluteos', 'cuadriceps'],
      secondary: ['gemelos', 'isquiotibiales'],
    },
    {
      name: 'Lanzamiento de balón medicinal',
      group: 'Core',
      primary: ['abdominales', 'oblicuos'],
      secondary: ['hombros', 'pecho', 'dorsales'],
    },
    {
      name: 'Kettlebell swing',
      group: 'Glúteos',
      primary: ['gluteos', 'isquiotibiales'],
      secondary: ['lumbares', 'hombros', 'antebrazos'],
    },
    {
      name: 'Thruster',
      group: 'Piernas',
      primary: ['cuadriceps', 'hombros'],
      secondary: ['gluteos', 'triceps', 'abdominales'],
    },
    {
      name: 'Wall ball',
      group: 'Piernas',
      primary: ['cuadriceps', 'gluteos'],
      secondary: ['hombros', 'triceps'],
    },
    {
      name: 'Burpees',
      group: 'Cardio',
      primary: ['pecho', 'cuadriceps'],
      secondary: ['hombros', 'triceps', 'abdominales'],
    },
    {
      name: 'Saltos a la comba',
      group: 'Cardio',
      primary: ['gemelos'],
      secondary: ['hombros', 'antebrazos'],
    },
    {
      name: 'Paseo del granjero',
      group: 'Core',
      primary: ['antebrazos', 'trapecio'],
      secondary: ['abdominales', 'oblicuos', 'gluteos'],
      measure: 'distance',
    },
    {
      name: 'Carrera continua',
      group: 'Cardio',
      primary: ['cuadriceps', 'gemelos'],
      secondary: ['isquiotibiales', 'gluteos'],
      measure: 'distance',
    },
    {
      name: 'Series en carrera',
      group: 'Cardio',
      primary: ['cuadriceps', 'gemelos'],
      secondary: ['isquiotibiales', 'gluteos'],
      measure: 'distance',
    },
    {
      name: 'Sprints',
      group: 'Cardio',
      primary: ['isquiotibiales', 'gluteos', 'gemelos'],
      secondary: ['cuadriceps'],
      measure: 'distance',
    },
    {
      name: 'Remo ergómetro',
      group: 'Cardio',
      primary: ['dorsales', 'cuadriceps'],
      secondary: ['biceps', 'gluteos', 'lumbares'],
      measure: 'distance',
    },
    {
      name: 'Bici estática',
      group: 'Cardio',
      primary: ['cuadriceps'],
      secondary: ['gemelos', 'gluteos'],
      measure: 'time',
    },
  ];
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
  {
    name: 'Plancha',
    group: 'Core',
    primary: ['abdominales'],
    secondary: ['oblicuos'],
    measure: 'time',
  },
  {
    name: 'Rueda abdominal',
    group: 'Core',
    primary: ['abdominales'],
    secondary: ['oblicuos', 'dorsales'],
  },

  // ---- Added in v3: machines and cables ----
  {
    name: 'Press de pecho en máquina',
    group: 'Pecho',
    primary: ['pecho'],
    secondary: ['triceps', 'hombros'],
  },
  { name: 'Contractora (pec deck)', group: 'Pecho', primary: ['pecho'], secondary: ['hombros'] },
  { name: 'Cruce de poleas', group: 'Pecho', primary: ['pecho'] },
  {
    name: 'Remo en máquina',
    group: 'Espalda',
    primary: ['dorsales', 'trapecio'],
    secondary: ['biceps'],
  },
  {
    name: 'Jalón con agarre estrecho',
    group: 'Espalda',
    primary: ['dorsales'],
    secondary: ['biceps'],
  },
  { name: 'Pullover en polea', group: 'Espalda', primary: ['dorsales'] },
  {
    name: 'Hiperextensiones',
    group: 'Espalda',
    primary: ['lumbares', 'gluteos'],
    secondary: ['isquiotibiales'],
  },
  {
    name: 'Press de hombros en máquina',
    group: 'Hombros',
    primary: ['hombros'],
    secondary: ['triceps'],
  },
  { name: 'Elevaciones laterales en polea', group: 'Hombros', primary: ['hombros'] },
  { name: 'Pájaros en máquina', group: 'Hombros', primary: ['hombros'], secondary: ['trapecio'] },
  { name: 'Curl bíceps en polea', group: 'Bíceps', primary: ['biceps'], secondary: ['antebrazos'] },
  { name: 'Curl predicador en máquina', group: 'Bíceps', primary: ['biceps'] },
  { name: 'Fondos en máquina', group: 'Tríceps', primary: ['triceps'], secondary: ['pecho'] },
  {
    name: 'Extensión de tríceps por encima de la cabeza en polea',
    group: 'Tríceps',
    primary: ['triceps'],
  },
  {
    name: 'Sentadilla hack',
    group: 'Piernas',
    primary: ['cuadriceps', 'gluteos'],
    secondary: ['aductores'],
  },
  { name: 'Curl femoral sentado', group: 'Piernas', primary: ['isquiotibiales'] },
  { name: 'Aductores en máquina', group: 'Piernas', primary: ['aductores'] },
  { name: 'Elevación de gemelos sentado', group: 'Piernas', primary: ['gemelos'] },
  { name: 'Abductores en máquina', group: 'Glúteos', primary: ['gluteos'] },
  {
    name: 'Patada de glúteo en polea',
    group: 'Glúteos',
    primary: ['gluteos'],
    secondary: ['isquiotibiales'],
  },
  { name: 'Crunch en polea', group: 'Core', primary: ['abdominales'], secondary: ['oblicuos'] },
  {
    name: 'Elevaciones de piernas colgado',
    group: 'Core',
    primary: ['abdominales'],
    secondary: ['oblicuos'],
  },
  ...SEED_V5_LIST(),
];

/** Seed exercises added after the first version, by the Dexie version that inserts them on existing installs. */
export const SEED_ADDED_IN: Record<number, string[]> = {
  2: ['Encogimientos con mancuernas', 'Elevación de gemelos'],
  3: SEED.slice(
    SEED.findIndex((s) => s.name === 'Press de pecho en máquina'),
    SEED.findIndex((s) => s.name === 'Sentadilla frontal'),
  ).map((s) => s.name),
  5: SEED_V5_LIST().map((s) => s.name),
};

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
    ...(s.measure && s.measure !== 'reps' ? { measure: s.measure } : {}),
    isCustom: false,
    createdAt: now,
  };
}

export function seedExercises(now = Date.now()): Omit<Exercise, 'id'>[] {
  return SEED.map((s) => toExercise(s, now));
}

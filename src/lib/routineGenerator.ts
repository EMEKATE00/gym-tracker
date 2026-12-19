import { EXERCISE_META, type Equipment, type Joint } from '../data/trainingMeta';

// ---------------------------------------------------------------------------
// Answers of the questionnaire
// ---------------------------------------------------------------------------

export const TRAINING_GOALS = {
  hipertrofia: { label: 'Hipertrofia', hint: 'Ganar músculo y mejorar el físico' },
  fuerza: { label: 'Fuerza', hint: 'Mover más peso en los básicos' },
  powerlifting: { label: 'Powerlifting', hint: 'Sentadilla, banca y peso muerto al máximo' },
  potencia: { label: 'Potencia', hint: 'Explosividad: saltar, lanzar, arrancar' },
  atletismo: { label: 'Atletismo', hint: 'Correr más y más rápido' },
  hibrido: { label: 'Híbrido', hint: 'Fuerza y resistencia a la vez' },
  crossfit: { label: 'CrossFit', hint: 'Halterofilia, gimnásticos y WODs' },
} as const;
export type TrainingGoal = keyof typeof TRAINING_GOALS;

export const LEVELS = {
  principiante: { label: 'Principiante', hint: 'Menos de 1 año entrenando' },
  intermedio: { label: 'Intermedio', hint: '1–3 años, conoces la técnica de los básicos' },
  avanzado: { label: 'Avanzado', hint: 'Más de 3 años y progresas despacio' },
} as const;
export type Level = keyof typeof LEVELS;

export const FOCUS_AREAS = {
  pecho: 'Pecho',
  espalda: 'Espalda',
  hombros: 'Hombros',
  brazos: 'Brazos',
  piernas: 'Piernas',
  gluteos: 'Glúteos',
  core: 'Core',
} as const;
export type Focus = keyof typeof FOCUS_AREAS;

export const SESSION_MINUTES = [30, 45, 60, 75, 90] as const;

export interface TrainingAnswers {
  goals: TrainingGoal[];
  /** The most important goal (one of `goals`): gets more days. */
  primary: TrainingGoal;
  days: number;
  minutes: number;
  level: Level;
  equipment: Equipment[];
  focus: Focus[];
  avoid: Joint[];
}

// ---------------------------------------------------------------------------
// Output
// ---------------------------------------------------------------------------

export interface DraftExercise {
  name: string;
  sets: number;
  repsMin: number;
  repsMax: number;
  note?: string;
}

export interface RoutineDraft {
  name: string;
  description: string;
  days: { name: string; exercises: DraftExercise[] }[];
  /** Estimated minutes per day, including warm-up. */
  minutes: number[];
}

// ---------------------------------------------------------------------------
// Building blocks
// ---------------------------------------------------------------------------

/** main: heavy compound · power: explosive · comp: compound · iso: isolation · wod: circuit · run: fixed time */
type Kind = 'main' | 'power' | 'comp' | 'iso' | 'wod' | 'run';

/** Minutes per set, including rest. */
const SET_MINUTES: Record<Exclude<Kind, 'run'>, number> = {
  main: 3.5,
  power: 2.5,
  comp: 2.5,
  iso: 1.75,
  wod: 1.5,
};
const WARM_UP_MIN = 8;

/** An alternative with its own prescription (e.g. a bike instead of a run). */
type Alt = [name: string, sets: number, reps: [number, number], note?: string];

interface Slot {
  ex: (string | Alt)[];
  sets: number;
  reps: [number, number];
  kind: Kind;
  note?: string;
  focus?: Focus;
  /** Total minutes, for 'run' slots. */
  minutes?: number;
}

const S = (
  ex: (string | Alt)[],
  sets: number,
  reps: [number, number],
  kind: Kind,
  extra: Partial<Pick<Slot, 'note' | 'focus' | 'minutes'>> = {},
): Slot => ({ ex, sets, reps, kind, ...extra });

interface DayDef {
  name: string;
  /** Cardio days are not lengthened with extra gym exercises. */
  cardio?: boolean;
  build: (a: TrainingAnswers) => Slot[];
}

const round = (n: number, step: number) => Math.max(step, Math.round(n / step) * step);
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

// Exercise lists in order of preference: the first one the user can do is used.
const SQUAT = ['Sentadilla', 'Sentadilla hack', 'Prensa de piernas', 'Sentadilla goblet'];
const BENCH = [
  'Press banca',
  'Press banca con mancuernas',
  'Press de pecho en máquina',
  'Flexiones',
];
const INCLINE = ['Press inclinado con mancuernas', 'Press de pecho en máquina', 'Flexiones'];
const OHP = ['Press de hombros en máquina', 'Press de hombros con mancuernas', 'Press militar'];
const VPULL = ['Jalón al pecho', 'Dominadas', 'Remo con mancuerna'];
const ROW = ['Remo en máquina', 'Remo con barra', 'Remo con mancuerna'];
const HINGE = ['Peso muerto rumano', 'Curl femoral sentado', 'Hip thrust'];
const LATERAL = ['Elevaciones laterales en polea', 'Elevaciones laterales'];
const CURL = ['Curl bíceps en polea', 'Curl martillo', 'Curl bíceps con barra'];
const TRICEPS = ['Extensión de tríceps en polea', 'Press francés', 'Fondos'];
/** Timed: seconds, not reps. */
const PLANK: Alt = ['Plancha', 3, [30, 45]];
const ABS = ['Crunch en polea', 'Rueda abdominal', PLANK];
const HAM = ['Curl femoral sentado', 'Curl femoral', 'Curl nórdico'];

/** Easy pace in min/km by level, for distance targets. */
const easyPace = (a: TrainingAnswers) =>
  a.level === 'principiante' ? 7 : a.level === 'intermedio' ? 6.2 : 5.5;

function runEasy(a: TrainingAnswers, long = false): Slot {
  const min = a.minutes - 5;
  const meters = round(((long ? min + 15 : min) / easyPace(a)) * 1000, 500);
  return S(
    [
      'Carrera continua',
      ['Bici estática', 1, [min * 60, min * 60], 'Ritmo suave, puedes hablar'],
      ['Remo ergómetro', 1, [round((min / 2.6) * 500, 500), round((min / 2.6) * 500, 500)]],
    ],
    1,
    [meters, meters],
    'run',
    {
      minutes: long ? min + 15 : min,
      note: long
        ? 'Tirada larga y suave: puedes mantener una conversación'
        : 'Ritmo suave, puedes hablar',
    },
  );
}

function runIntervals(a: TrainingAnswers): Slot {
  const reps = clamp(Math.round((a.minutes - 20) / 3.5), 4, 12);
  return S(
    [
      'Series en carrera',
      ['Remo ergómetro', reps, [500, 500], 'Fuerte, 90 s de descanso entre series'],
      ['Bici estática', reps, [60, 60], '60 s fuerte, 60 s suave'],
    ],
    reps,
    [400, 400],
    'run',
    { minutes: 20 + reps * 3.5, note: 'Calienta 10 min suave. Ritmo de 5 km, 90 s de descanso' },
  );
}

function runTempo(a: TrainingAnswers): Slot {
  const tempo = clamp(a.minutes - 20, 10, 50);
  const meters = round((15 / easyPace(a) + tempo / (easyPace(a) - 0.9)) * 1000, 500);
  return S(
    [
      'Carrera continua',
      ['Bici estática', 1, [(tempo + 15) * 60, (tempo + 15) * 60], `${tempo} min a ritmo fuerte`],
    ],
    1,
    [meters, meters],
    'run',
    {
      minutes: tempo + 15,
      note: `Tempo: 10 min suave + ${tempo} min a ritmo fuerte pero controlado + 5 min suave`,
    },
  );
}

const DAYS: Record<string, DayDef> = {
  // ---- Hypertrophy ----
  fbA: {
    name: 'Full body A',
    build: () => [
      S(SQUAT, 3, [6, 10], 'comp', { focus: 'piernas' }),
      S(BENCH, 3, [6, 10], 'comp', { focus: 'pecho' }),
      S(VPULL, 3, [8, 12], 'comp', { focus: 'espalda' }),
      S(HINGE, 3, [8, 10], 'comp', { focus: 'gluteos' }),
      S(LATERAL, 3, [12, 15], 'iso', { focus: 'hombros' }),
      S(CURL, 2, [10, 12], 'iso', { focus: 'brazos' }),
      S(ABS, 2, [12, 15], 'iso', { focus: 'core' }),
    ],
  },
  fbB: {
    name: 'Full body B',
    build: () => [
      S(
        ['Prensa de piernas', 'Sentadilla hack', 'Sentadilla goblet', 'Zancadas búlgaras'],
        3,
        [8, 12],
        'comp',
        { focus: 'piernas' },
      ),
      S(ROW, 3, [8, 12], 'comp', { focus: 'espalda' }),
      S(INCLINE, 3, [8, 12], 'comp', { focus: 'pecho' }),
      S(['Hip thrust', 'Peso muerto rumano', 'Kettlebell swing'], 3, [8, 12], 'comp', {
        focus: 'gluteos',
      }),
      S(HAM, 2, [10, 12], 'iso', { focus: 'piernas' }),
      S(TRICEPS, 2, [10, 12], 'iso', { focus: 'brazos' }),
      S(['Elevación de gemelos', 'Elevación de gemelos sentado'], 2, [10, 15], 'iso'),
    ],
  },
  fbC: {
    name: 'Full body C',
    build: () => [
      S(
        ['Sentadilla hack', 'Zancadas búlgaras', 'Sentadilla goblet', 'Zancadas'],
        3,
        [8, 12],
        'comp',
        { focus: 'piernas' },
      ),
      S(OHP, 3, [8, 10], 'comp', { focus: 'hombros' }),
      S(['Remo en polea baja', 'Remo con mancuerna'], 3, [8, 12], 'comp', { focus: 'espalda' }),
      S(
        ['Press banca con mancuernas', 'Press de pecho en máquina', 'Flexiones'],
        3,
        [8, 12],
        'comp',
        { focus: 'pecho' },
      ),
      S(['Extensión de cuádriceps', 'Sentadilla goblet'], 2, [12, 15], 'iso', { focus: 'piernas' }),
      S(['Face pull', 'Pájaros en máquina'], 2, [12, 15], 'iso', { focus: 'hombros' }),
      S(['Curl martillo', 'Curl bíceps en polea'], 2, [10, 12], 'iso', { focus: 'brazos' }),
    ],
  },
  upperA: {
    name: 'Torso A',
    build: () => [
      S(BENCH, 3, [6, 10], 'comp', { focus: 'pecho' }),
      S(ROW, 3, [8, 10], 'comp', { focus: 'espalda' }),
      S(OHP, 3, [8, 10], 'comp', { focus: 'hombros' }),
      S(VPULL, 3, [8, 12], 'comp', { focus: 'espalda' }),
      S(LATERAL, 3, [12, 15], 'iso', { focus: 'hombros' }),
      S(CURL, 3, [10, 12], 'iso', { focus: 'brazos' }),
      S(TRICEPS, 3, [10, 12], 'iso', { focus: 'brazos' }),
    ],
  },
  upperB: {
    name: 'Torso B',
    build: () => [
      S(INCLINE, 3, [8, 10], 'comp', { focus: 'pecho' }),
      S(['Dominadas', 'Jalón con agarre estrecho', 'Remo con mancuerna'], 3, [6, 10], 'comp', {
        focus: 'espalda',
      }),
      S(['Press de pecho en máquina', 'Press banca con mancuernas', 'Fondos'], 3, [8, 12], 'comp', {
        focus: 'pecho',
      }),
      S(['Remo en polea baja', 'Remo con mancuerna'], 3, [10, 12], 'comp', { focus: 'espalda' }),
      S(['Face pull', 'Pájaros en máquina', 'Elevaciones laterales'], 3, [12, 15], 'iso', {
        focus: 'hombros',
      }),
      S(['Curl martillo', 'Curl predicador en máquina'], 3, [10, 12], 'iso', { focus: 'brazos' }),
      S(
        ['Extensión de tríceps por encima de la cabeza en polea', 'Press francés'],
        3,
        [10, 12],
        'iso',
        { focus: 'brazos' },
      ),
    ],
  },
  lowerA: {
    name: 'Pierna A',
    build: () => [
      S(SQUAT, 3, [6, 10], 'comp', { focus: 'piernas' }),
      S(['Peso muerto rumano', 'Hip thrust'], 3, [8, 10], 'comp', { focus: 'gluteos' }),
      S(['Prensa de piernas', 'Zancadas búlgaras', 'Zancadas'], 3, [10, 12], 'comp', {
        focus: 'piernas',
      }),
      S(HAM, 3, [10, 12], 'iso', { focus: 'piernas' }),
      S(['Elevación de gemelos', 'Elevación de gemelos sentado'], 3, [10, 15], 'iso'),
      S(ABS, 3, [12, 15], 'iso', { focus: 'core' }),
    ],
  },
  lowerB: {
    name: 'Pierna B',
    build: () => [
      S(['Sentadilla hack', 'Zancadas búlgaras', 'Sentadilla goblet'], 3, [8, 12], 'comp', {
        focus: 'piernas',
      }),
      S(['Hip thrust', 'Peso muerto rumano', 'Kettlebell swing'], 3, [8, 12], 'comp', {
        focus: 'gluteos',
      }),
      S(['Extensión de cuádriceps', 'Zancadas'], 3, [12, 15], 'iso', { focus: 'piernas' }),
      S(HAM, 3, [10, 12], 'iso', { focus: 'piernas' }),
      S(['Aductores en máquina', 'Abductores en máquina'], 2, [12, 15], 'iso', {
        focus: 'gluteos',
      }),
      S(['Elevación de gemelos sentado', 'Elevación de gemelos'], 3, [12, 15], 'iso'),
      S(['Elevaciones de piernas colgado', 'Rueda abdominal', PLANK], 3, [10, 15], 'iso', {
        focus: 'core',
      }),
    ],
  },
  push: {
    name: 'Empuje',
    build: () => [
      S(BENCH, 3, [6, 10], 'comp', { focus: 'pecho' }),
      S(INCLINE, 3, [8, 12], 'comp', { focus: 'pecho' }),
      S(OHP, 3, [8, 10], 'comp', { focus: 'hombros' }),
      S(LATERAL, 3, [12, 15], 'iso', { focus: 'hombros' }),
      S(
        ['Cruce de poleas', 'Contractora (pec deck)', 'Aperturas con mancuernas'],
        3,
        [12, 15],
        'iso',
        { focus: 'pecho' },
      ),
      S(TRICEPS, 3, [10, 12], 'iso', { focus: 'brazos' }),
      S(
        ['Extensión de tríceps por encima de la cabeza en polea', 'Press francés'],
        2,
        [10, 12],
        'iso',
        { focus: 'brazos' },
      ),
    ],
  },
  pull: {
    name: 'Tirón',
    build: () => [
      S(['Dominadas', 'Jalón al pecho'], 3, [6, 10], 'comp', { focus: 'espalda' }),
      S(ROW, 3, [8, 10], 'comp', { focus: 'espalda' }),
      S(['Remo en polea baja', 'Remo con mancuerna'], 3, [10, 12], 'comp', { focus: 'espalda' }),
      S(['Pullover en polea', 'Jalón con agarre estrecho'], 2, [12, 15], 'iso', {
        focus: 'espalda',
      }),
      S(['Face pull', 'Pájaros en máquina'], 3, [12, 15], 'iso', { focus: 'hombros' }),
      S(['Curl bíceps con barra', 'Curl bíceps en polea', 'Curl martillo'], 3, [8, 12], 'iso', {
        focus: 'brazos',
      }),
      S(['Curl martillo', 'Curl predicador en máquina'], 2, [10, 12], 'iso', { focus: 'brazos' }),
    ],
  },
  legs: {
    name: 'Pierna',
    build: () => [
      S(SQUAT, 4, [6, 10], 'comp', { focus: 'piernas' }),
      S(['Peso muerto rumano', 'Hip thrust'], 3, [8, 10], 'comp', { focus: 'gluteos' }),
      S(['Prensa de piernas', 'Zancadas búlgaras'], 3, [10, 12], 'comp', { focus: 'piernas' }),
      S(HAM, 3, [10, 12], 'iso', { focus: 'piernas' }),
      S(['Extensión de cuádriceps', 'Zancadas'], 3, [12, 15], 'iso', { focus: 'piernas' }),
      S(['Elevación de gemelos', 'Elevación de gemelos sentado'], 4, [10, 15], 'iso'),
    ],
  },

  // ---- Strength ----
  strA: {
    name: 'Fuerza: sentadilla y banca',
    build: () => [
      S(SQUAT, 4, [4, 6], 'main', { note: 'RPE 8: deja 2 reps en recámara', focus: 'piernas' }),
      S(BENCH, 4, [4, 6], 'main', { note: 'RPE 8', focus: 'pecho' }),
      S(['Remo con barra', 'Remo con mancuerna', 'Remo en máquina'], 3, [6, 8], 'comp', {
        focus: 'espalda',
      }),
      S(['Zancadas búlgaras', 'Zancadas', 'Prensa de piernas'], 3, [8, 10], 'comp', {
        focus: 'piernas',
      }),
      S(['Rueda abdominal', PLANK, 'Crunch en polea'], 3, [8, 12], 'iso', { focus: 'core' }),
    ],
  },
  strB: {
    name: 'Fuerza: peso muerto y press',
    build: () => [
      S(['Peso muerto', 'Peso muerto rumano', 'Hip thrust'], 3, [3, 5], 'main', {
        note: 'RPE 8',
        focus: 'gluteos',
      }),
      S(
        ['Press militar', 'Press de hombros con mancuernas', 'Press de hombros en máquina'],
        4,
        [4, 6],
        'main',
        { focus: 'hombros' },
      ),
      S(['Dominadas', ['Jalón al pecho', 4, [6, 10]]], 4, [4, 8], 'comp', {
        note: 'Lastradas si haces más de 8',
        focus: 'espalda',
      }),
      S(['Hip thrust', 'Kettlebell swing'], 3, [6, 10], 'comp', { focus: 'gluteos' }),
      S(['Paseo del granjero'], 3, [40, 40], 'comp', {
        note: 'Pesado, caminando erguido',
        focus: 'core',
      }),
    ],
  },
  strC: {
    name: 'Fuerza: variantes',
    build: () => [
      S(['Sentadilla frontal', 'Sentadilla goblet', 'Prensa de piernas'], 4, [4, 6], 'main', {
        focus: 'piernas',
      }),
      S(['Press banca agarre cerrado', 'Press banca con mancuernas', 'Fondos'], 4, [5, 8], 'comp', {
        focus: 'pecho',
      }),
      S(['Remo con mancuerna', 'Remo en polea baja'], 3, [6, 10], 'comp', { focus: 'espalda' }),
      S(['Curl nórdico', 'Curl femoral sentado'], 3, [4, 8], 'comp', { focus: 'piernas' }),
      S(['Pallof press', PLANK], 3, [10, 12], 'iso', { focus: 'core' }),
    ],
  },
  strD: {
    name: 'Fuerza: accesorios',
    build: () => [
      S(INCLINE, 3, [6, 10], 'comp', { focus: 'pecho' }),
      S(VPULL, 3, [6, 10], 'comp', { focus: 'espalda' }),
      S(['Hip thrust', 'Peso muerto rumano'], 3, [6, 10], 'comp', { focus: 'gluteos' }),
      S(LATERAL, 3, [10, 15], 'iso', { focus: 'hombros' }),
      S(CURL, 3, [8, 12], 'iso', { focus: 'brazos' }),
      S(TRICEPS, 3, [8, 12], 'iso', { focus: 'brazos' }),
    ],
  },

  // ---- Powerlifting ----
  plSQ: {
    name: 'Sentadilla',
    build: () => [
      S(['Sentadilla', 'Sentadilla hack'], 5, [3, 3], 'main', {
        note: 'RPE 7–8 (≈80–85% 1RM)',
        focus: 'piernas',
      }),
      S(['Press banca con pausa', 'Press banca', 'Press banca con mancuernas'], 4, [4, 6], 'main', {
        note: 'Pausa de 1 s en el pecho, RPE 7',
        focus: 'pecho',
      }),
      S(['Prensa de piernas', 'Zancadas búlgaras'], 3, [8, 10], 'comp', { focus: 'piernas' }),
      S(['Remo con barra', 'Remo con mancuerna', 'Remo en máquina'], 3, [6, 8], 'comp', {
        focus: 'espalda',
      }),
      S(['Rueda abdominal', PLANK], 3, [8, 12], 'iso', { focus: 'core' }),
    ],
  },
  plBP: {
    name: 'Press banca',
    build: () => [
      S(['Press banca', 'Press banca con mancuernas'], 5, [3, 3], 'main', {
        note: 'RPE 8 (≈82–87% 1RM)',
        focus: 'pecho',
      }),
      S(['Press banca agarre cerrado', 'Fondos'], 3, [5, 8], 'comp', { focus: 'brazos' }),
      S(['Dominadas', ['Jalón al pecho', 4, [6, 10]]], 4, [5, 8], 'comp', { focus: 'espalda' }),
      S(['Press militar', 'Press de hombros con mancuernas'], 3, [6, 8], 'comp', {
        focus: 'hombros',
      }),
      S(['Face pull', 'Pájaros en máquina'], 3, [12, 15], 'iso', { focus: 'hombros' }),
      S(TRICEPS, 3, [10, 12], 'iso', { focus: 'brazos' }),
    ],
  },
  plDL: {
    name: 'Peso muerto',
    build: () => [
      S(['Peso muerto', 'Peso muerto sumo', 'Peso muerto rumano'], 4, [2, 3], 'main', {
        note: 'RPE 8, cada repetición desde parado',
        focus: 'gluteos',
      }),
      S(['Sentadilla frontal', 'Sentadilla', 'Prensa de piernas'], 3, [4, 6], 'comp', {
        note: 'RPE 7',
        focus: 'piernas',
      }),
      S(['Jalón al pecho', 'Remo con mancuerna'], 3, [8, 12], 'comp', { focus: 'espalda' }),
      S(['Hiperextensiones', 'Hip thrust'], 3, [10, 12], 'iso', { focus: 'gluteos' }),
      S(['Rueda abdominal', 'Pallof press', PLANK], 3, [8, 12], 'iso', { focus: 'core' }),
    ],
  },
  plBP2: {
    name: 'Banca: volumen',
    build: () => [
      S(['Press banca', 'Press banca con mancuernas'], 4, [6, 8], 'main', {
        note: 'RPE 7, técnica impecable',
        focus: 'pecho',
      }),
      S(INCLINE, 3, [8, 10], 'comp', { focus: 'pecho' }),
      S(['Remo en polea baja', 'Remo con mancuerna'], 3, [8, 12], 'comp', { focus: 'espalda' }),
      S(LATERAL, 3, [12, 15], 'iso', { focus: 'hombros' }),
      S(['Curl martillo', 'Curl bíceps en polea'], 3, [10, 12], 'iso', { focus: 'brazos' }),
    ],
  },
  plSB: {
    name: 'Sentadilla y banca',
    build: () => [
      S(['Sentadilla', 'Sentadilla hack'], 5, [3, 3], 'main', {
        note: 'RPE 7–8',
        focus: 'piernas',
      }),
      S(['Press banca', 'Press banca con mancuernas'], 5, [3, 3], 'main', {
        note: 'RPE 8',
        focus: 'pecho',
      }),
      S(['Remo con barra', 'Remo con mancuerna'], 3, [6, 8], 'comp', { focus: 'espalda' }),
      S(['Rueda abdominal', PLANK], 3, [8, 12], 'iso', { focus: 'core' }),
    ],
  },
  plDB: {
    name: 'Peso muerto y banca',
    build: () => [
      S(['Peso muerto', 'Peso muerto sumo'], 4, [2, 3], 'main', {
        note: 'RPE 8',
        focus: 'gluteos',
      }),
      S(['Press banca agarre cerrado', 'Press banca'], 4, [4, 6], 'main', { focus: 'pecho' }),
      S(['Dominadas', ['Jalón al pecho', 4, [6, 10]]], 4, [5, 8], 'comp', { focus: 'espalda' }),
      S(['Press militar', 'Press de hombros con mancuernas'], 3, [6, 8], 'comp', {
        focus: 'hombros',
      }),
    ],
  },

  // ---- Power ----
  pwLower: {
    name: 'Potencia: tren inferior',
    build: () => [
      S(['Saltos al cajón', 'Salto horizontal'], 4, [3, 5], 'power', {
        note: 'Máxima altura, aterriza suave',
      }),
      S(
        ['Cargada de potencia', ['Kettlebell swing', 4, [8, 10], 'Explosivo']],
        5,
        [2, 3],
        'power',
        { note: 'Explosivo, descanso completo', focus: 'gluteos' },
      ),
      S(SQUAT, 4, [3, 5], 'main', {
        note: 'Baja controlado, sube lo más rápido posible',
        focus: 'piernas',
      }),
      S(['Peso muerto rumano', 'Hip thrust'], 3, [6, 8], 'comp', { focus: 'gluteos' }),
      S(['Curl nórdico', 'Curl femoral sentado'], 3, [4, 6], 'comp', { focus: 'piernas' }),
    ],
  },
  pwUpper: {
    name: 'Potencia: tren superior',
    build: () => [
      S(
        [
          'Lanzamiento de balón medicinal',
          ['Flexiones', 4, [5, 8], 'Explosivas, con palmada si puedes'],
        ],
        4,
        [4, 6],
        'power',
        { note: 'Lanza con todo' },
      ),
      S(['Push press', 'Press de hombros con mancuernas'], 5, [3, 3], 'power', {
        note: 'Impulso de piernas y bloqueo arriba',
        focus: 'hombros',
      }),
      S(BENCH, 4, [3, 5], 'main', { note: 'Subida explosiva', focus: 'pecho' }),
      S(['Dominadas', ['Jalón al pecho', 4, [6, 8]]], 4, [4, 6], 'comp', { focus: 'espalda' }),
      S(['Remo con mancuerna', 'Remo en polea baja'], 3, [8, 8], 'comp', { focus: 'espalda' }),
      S(['Pallof press', PLANK], 3, [10, 10], 'iso', { focus: 'core' }),
    ],
  },
  pwFull: {
    name: 'Potencia: cuerpo completo',
    build: () => [
      S(['Salto horizontal', 'Saltos al cajón'], 4, [3, 5], 'power'),
      S(['Kettlebell swing', 'Arranque con mancuerna'], 4, [8, 10], 'power', {
        note: 'Cadera explosiva',
        focus: 'gluteos',
      }),
      S(['Sentadilla frontal', 'Sentadilla', 'Sentadilla goblet'], 4, [3, 5], 'main', {
        focus: 'piernas',
      }),
      S(BENCH, 4, [4, 6], 'main', { focus: 'pecho' }),
      S(['Dominadas', 'Jalón al pecho'], 3, [5, 8], 'comp', { focus: 'espalda' }),
    ],
  },

  // ---- Athletics ----
  runIntervals: { name: 'Series', cardio: true, build: (a) => [runIntervals(a)] },
  runEasy: { name: 'Rodaje suave', cardio: true, build: (a) => [runEasy(a)] },
  runTempo: { name: 'Tempo', cardio: true, build: (a) => [runTempo(a)] },
  runLong: { name: 'Tirada larga', cardio: true, build: (a) => [runEasy(a, true)] },
  runSpeed: {
    name: 'Velocidad y saltos',
    build: () => [
      S(
        ['Sprints', ['Bici estática', 8, [15, 15], 'Sprint máximo, 1 min de descanso']],
        6,
        [60, 60],
        'power',
        { note: 'Máxima velocidad, 2–3 min de descanso' },
      ),
      S(['Saltos al cajón', 'Salto horizontal'], 4, [4, 5], 'power'),
      S(['Zancadas búlgaras', 'Zancadas', 'Sentadilla goblet'], 3, [6, 8], 'comp', {
        focus: 'piernas',
      }),
      S(['Curl nórdico', 'Curl femoral sentado'], 3, [4, 6], 'comp', { focus: 'piernas' }),
      S(['Elevación de gemelos', 'Saltos a la comba'], 3, [12, 15], 'iso'),
      S(['Pallof press', PLANK], 3, [10, 12], 'iso', { focus: 'core' }),
    ],
  },

  // ---- Hybrid ----
  hyLower: {
    name: 'Fuerza: tren inferior',
    build: () => [
      S(SQUAT, 4, [4, 6], 'main', { note: 'RPE 8', focus: 'piernas' }),
      S(['Peso muerto rumano', 'Hip thrust'], 3, [6, 8], 'comp', { focus: 'gluteos' }),
      S(['Zancadas búlgaras', 'Zancadas'], 3, [8, 10], 'comp', { focus: 'piernas' }),
      S(['Paseo del granjero'], 3, [40, 40], 'comp', { focus: 'core' }),
      S(['Elevación de gemelos', 'Elevación de gemelos sentado'], 3, [12, 15], 'iso'),
    ],
  },
  hyUpper: {
    name: 'Fuerza: tren superior',
    build: () => [
      S(BENCH, 4, [4, 6], 'main', { note: 'RPE 8', focus: 'pecho' }),
      S(['Dominadas', ['Jalón al pecho', 4, [6, 10]]], 4, [5, 8], 'comp', { focus: 'espalda' }),
      S(
        ['Press militar', 'Press de hombros con mancuernas', 'Press de hombros en máquina'],
        3,
        [6, 8],
        'comp',
        { focus: 'hombros' },
      ),
      S(['Remo con mancuerna', 'Remo en polea baja'], 3, [8, 10], 'comp', { focus: 'espalda' }),
      S(['Face pull', 'Elevaciones laterales'], 3, [12, 15], 'iso', { focus: 'hombros' }),
      S(CURL, 2, [10, 12], 'iso', { focus: 'brazos' }),
    ],
  },
  hyEngine: {
    name: 'Motor: circuito',
    build: () => [
      S(
        [
          ['Remo ergómetro', 4, [500, 500]],
          ['Series en carrera', 4, [400, 400]],
          ['Bici estática', 4, [90, 90]],
        ],
        4,
        [500, 500],
        'wod',
        { note: 'Circuito de 4 rondas, sin parar entre ejercicios' },
      ),
      S(['Kettlebell swing', 'Thruster'], 4, [15, 15], 'wod'),
      S(['Burpees'], 4, [10, 10], 'wod'),
      S(['Thruster', 'Wall ball', 'Sentadilla goblet'], 4, [10, 10], 'wod'),
      S(['Saltos a la comba', 'Flexiones'], 4, [50, 50], 'wod'),
    ],
  },

  // ---- CrossFit ----
  cfA: {
    name: 'WOD A',
    build: () => [
      S(['Sentadilla frontal', 'Sentadilla', 'Sentadilla goblet'], 5, [3, 5], 'main', {
        focus: 'piernas',
      }),
      S(['Dominadas', ['Jalón al pecho', 4, [8, 12]]], 4, [6, 10], 'comp', {
        note: 'Estrictas',
        focus: 'espalda',
      }),
      S(['Thruster', 'Sentadilla goblet'], 3, [12, 12], 'wod', {
        note: 'WOD · AMRAP 12 min: 12 thrusters, 15 wall balls, 10 burpees',
      }),
      S(['Wall ball', 'Saltos al cajón'], 3, [15, 15], 'wod'),
      S(['Burpees'], 3, [10, 10], 'wod'),
    ],
  },
  cfB: {
    name: 'WOD B',
    build: () => [
      S(
        ['Cargada de potencia', ['Kettlebell swing', 5, [10, 10], 'Pesado y explosivo']],
        5,
        [3, 3],
        'power',
        { note: 'Técnica antes que peso', focus: 'gluteos' },
      ),
      S(['Push press', 'Press de hombros con mancuernas'], 4, [5, 5], 'power', {
        focus: 'hombros',
      }),
      S(
        [
          ['Remo ergómetro', 5, [500, 500]],
          ['Series en carrera', 5, [400, 400]],
          ['Bici estática', 5, [90, 90]],
        ],
        5,
        [500, 500],
        'wod',
        { note: 'WOD · 5 rondas por tiempo: remo, 15 swings, 50 saltos de comba' },
      ),
      S(['Kettlebell swing', 'Arranque con mancuerna'], 5, [15, 15], 'wod'),
      S(['Saltos a la comba', 'Burpees'], 5, [50, 50], 'wod'),
    ],
  },
  cfC: {
    name: 'WOD C',
    build: () => [
      S(['Peso muerto', 'Peso muerto rumano', 'Kettlebell swing'], 4, [5, 5], 'main', {
        focus: 'gluteos',
      }),
      S(['Toes to bar', 'Elevaciones de piernas colgado', 'Rueda abdominal'], 4, [8, 12], 'comp', {
        focus: 'core',
      }),
      S(
        [
          ['Series en carrera', 4, [400, 400]],
          ['Remo ergómetro', 4, [500, 500]],
          ['Bici estática', 4, [90, 90]],
        ],
        4,
        [400, 400],
        'wod',
        { note: 'WOD · 4 rondas: carrera, 10 arranques, 15 flexiones' },
      ),
      S(['Arranque con mancuerna', 'Kettlebell swing'], 4, [10, 10], 'wod'),
      S(['Flexiones', 'Burpees'], 4, [15, 15], 'wod'),
    ],
  },
};

/** Days of the week for a goal, given how many days it gets. */
const GOAL_PLAN: Record<TrainingGoal, (n: number) => string[]> = {
  hipertrofia: (n) =>
    n <= 3
      ? ['fbA', 'fbB', 'fbC'].slice(0, n)
      : n === 4
        ? ['upperA', 'lowerA', 'upperB', 'lowerB']
        : n === 5
          ? ['upperA', 'lowerA', 'push', 'pull', 'legs']
          : ['push', 'pull', 'legs', 'upperA', 'lowerB', 'upperB'],
  fuerza: (n) => ['strA', 'strB', 'strC', 'strD', 'upperB', 'lowerA'].slice(0, n),
  powerlifting: (n) =>
    n === 1
      ? ['plSB']
      : n === 2
        ? ['plSB', 'plDB']
        : ['plSQ', 'plBP', 'plDL', 'plBP2', 'legs', 'upperB'].slice(0, n),
  potencia: (n) =>
    n === 1
      ? ['pwFull']
      : ['pwLower', 'pwUpper', 'pwFull', 'runSpeed', 'lowerA', 'upperA'].slice(0, n),
  atletismo: (n) =>
    n === 1
      ? ['runTempo']
      : ['runIntervals', 'runEasy', 'runSpeed', 'runTempo', 'runLong', 'runEasy'].slice(0, n),
  hibrido: (n) =>
    ['hyLower', 'runIntervals', 'hyUpper', 'runTempo', 'hyEngine', 'runLong'].slice(0, n),
  crossfit: (n) => ['cfA', 'cfB', 'cfC', 'cfA', 'cfB', 'cfC'].slice(0, n),
};

/** Extra exercise for a muscle the user wants to prioritise. */
const FOCUS_EXTRA: Record<Focus, Slot[]> = {
  pecho: [
    S(['Cruce de poleas', 'Aperturas con mancuernas', 'Flexiones'], 3, [12, 15], 'iso', {
      focus: 'pecho',
    }),
  ],
  espalda: [
    S(['Remo en polea baja', 'Remo con mancuerna'], 3, [10, 12], 'iso', { focus: 'espalda' }),
  ],
  hombros: [
    S(['Elevaciones laterales en polea', 'Elevaciones laterales'], 3, [12, 20], 'iso', {
      focus: 'hombros',
    }),
  ],
  brazos: [
    S(['Curl bíceps en polea', 'Curl martillo'], 2, [10, 15], 'iso', { focus: 'brazos' }),
    S(['Extensión de tríceps en polea', 'Press francés'], 2, [10, 15], 'iso', { focus: 'brazos' }),
  ],
  piernas: [S(['Extensión de cuádriceps', 'Zancadas'], 3, [12, 15], 'iso', { focus: 'piernas' })],
  gluteos: [
    S(['Hip thrust', 'Patada de glúteo en polea', 'Kettlebell swing'], 3, [10, 12], 'iso', {
      focus: 'gluteos',
    }),
  ],
  core: [S(['Rueda abdominal', 'Pallof press', PLANK], 3, [10, 12], 'iso', { focus: 'core' })],
};

const APPROACH: Record<TrainingGoal, string> = {
  hipertrofia: 'series de 6–15 repeticiones cerca del fallo y doble progresión',
  fuerza: 'básicos pesados a 4–6 repeticiones con RPE 8 y accesorios para equilibrar',
  powerlifting: 'sentadilla, banca y peso muerto con series de 2–3 a RPE 7–8 y variantes',
  potencia: 'ejercicios explosivos al principio, con descanso completo, y fuerza pesada',
  atletismo: 'series, tempo y rodajes suaves, más un día de velocidad y saltos',
  hibrido: 'fuerza pesada alternada con carrera y un circuito de resistencia',
  crossfit: 'fuerza o halterofilia seguida de un WOD de 10–20 minutos',
};

// ---------------------------------------------------------------------------
// Generator
// ---------------------------------------------------------------------------

/** How many days each goal gets: the primary goal gets the most, every goal at least one. */
export function splitDays(goals: TrainingGoal[], primary: TrainingGoal, days: number) {
  const ordered = [primary, ...goals.filter((g) => g !== primary)].slice(0, days);
  const share = ordered.length === 1 ? 1 : ordered.length === 2 ? 0.6 : 0.5;
  const result = new Map<TrainingGoal, number>(ordered.map((g) => [g, 1]));
  let left = days - ordered.length;
  const primaryTarget = Math.max(1, Math.ceil(days * share));
  const extraPrimary = Math.min(left, primaryTarget - 1);
  result.set(primary, 1 + extraPrimary);
  left -= extraPrimary;
  for (let i = 0; left > 0; i++) {
    const g = ordered[1 + (i % Math.max(1, ordered.length - 1))] ?? primary;
    result.set(g, (result.get(g) ?? 0) + 1);
    left--;
  }
  return result;
}

/** Spreads the days so the same kind of training is not back to back. */
function interleave(lists: string[][]): string[] {
  const queues = lists.map((l) => [...l]);
  const out: string[] = [];
  let last = -1;
  while (queues.some((q) => q.length > 0)) {
    // The list with the most days left goes next (ties: the more important one),
    // unless it was just used and another one still has days.
    const candidates = queues
      .map((q, i) => ({ i, n: q.length }))
      .filter((c) => c.n > 0)
      .sort((x, y) => y.n - x.n || x.i - y.i);
    const pick = candidates[0]!.i === last && candidates[1] ? candidates[1] : candidates[0]!;
    out.push(queues[pick.i]!.shift()!);
    last = pick.i;
  }
  return out;
}

const canDo = (name: string, a: TrainingAnswers) => {
  const meta = EXERCISE_META[name];
  if (!meta) return false;
  if (meta.eq.length > 0 && !meta.eq.some((e) => a.equipment.includes(e))) return false;
  return !meta.stress?.some((j) => a.avoid.includes(j));
};

/** First alternative the user can do that isn't already in the day. */
function resolveSlot(slot: Slot, a: TrainingAnswers, used: Set<string>): DraftExercise | null {
  for (const alt of slot.ex) {
    const [name, sets, reps, note] =
      typeof alt === 'string'
        ? [alt, slot.sets, slot.reps, slot.note]
        : [alt[0], alt[1], alt[2], alt[3] ?? slot.note];
    if (used.has(name) || !canDo(name, a)) continue;
    const ex: DraftExercise = { name, sets, repsMin: reps[0], repsMax: reps[1] };
    if (note) ex.note = note;
    return ex;
  }
  return null;
}

function adjustForLevel(ex: DraftExercise, kind: Kind, level: Level): DraftExercise {
  const out = { ...ex };
  if (level === 'principiante' && (kind === 'main' || kind === 'power')) {
    out.sets = Math.max(2, out.sets - 1);
    if (kind === 'main') out.note = 'Técnica primero: deja 2–3 repeticiones en recámara';
  }
  if (level === 'principiante' && kind === 'comp') out.sets = Math.min(out.sets, 3);
  if (level === 'avanzado' && (kind === 'main' || kind === 'comp')) out.sets += 1;
  return out;
}

const slotMinutes = (slot: Slot, sets: number) =>
  slot.kind === 'run' ? (slot.minutes ?? 30) : sets * SET_MINUTES[slot.kind];

function buildDay(def: DayDef, a: TrainingAnswers) {
  let slots = def.build(a);

  // Priority muscles: add their extra work right after the compounds (before
  // generic isolation work, which is the first thing cut when time is short).
  if (!def.cardio && a.focus.length > 0) {
    const trained = new Set(slots.map((s) => s.focus));
    const extras = a.focus.filter((f) => trained.has(f)).flatMap((f) => FOCUS_EXTRA[f]);
    const at = slots.findIndex((s) => s.kind === 'iso' || s.kind === 'wod');
    const pos = at === -1 ? slots.length : at;
    slots = [...slots.slice(0, pos), ...extras, ...slots.slice(pos)];
  }

  const budget = a.minutes - (def.cardio ? 0 : WARM_UP_MIN);
  const minExercises = a.minutes <= 30 ? 2 : 3;
  const used = new Set<string>();
  const exercises: DraftExercise[] = [];
  let spent = def.cardio ? 0 : WARM_UP_MIN;
  // A circuit is all or nothing: its exercises are only useful together.
  const wodSlots = slots.filter((s) => s.kind === 'wod');
  const wodMinutes = wodSlots.reduce((m, s) => m + slotMinutes(s, s.sets), 0);
  let wodDone = false;

  for (const slot of slots) {
    if (slot.kind === 'wod') {
      if (wodDone) continue;
      wodDone = true;
      if (
        spent - (def.cardio ? 0 : WARM_UP_MIN) + wodMinutes > budget + 5 &&
        exercises.length >= 2
      ) {
        continue;
      }
      for (const w of wodSlots) {
        const ex = resolveSlot(w, a, used);
        if (!ex) continue;
        used.add(ex.name);
        exercises.push(ex);
      }
      spent += wodMinutes;
      continue;
    }
    const resolved = resolveSlot(slot, a, used);
    if (!resolved) continue;
    const ex = adjustForLevel(resolved, slot.kind, a.level);
    const used0 = spent - (def.cardio ? 0 : WARM_UP_MIN);
    // When time is short, do fewer sets (down to 2) before dropping the exercise.
    while (ex.sets > 2 && slot.kind !== 'run' && used0 + slotMinutes(slot, ex.sets) > budget) {
      ex.sets--;
    }
    const cost = slotMinutes(slot, ex.sets);
    const fits = used0 + cost <= budget;
    if (!fits && exercises.length >= minExercises) continue;
    used.add(ex.name);
    exercises.push(ex);
    spent += cost;
  }
  return { exercises, minutes: Math.round(spent) };
}

export function generateRoutine(a: TrainingAnswers): RoutineDraft {
  const goals = a.goals.length > 0 ? a.goals : [a.primary];
  const primary = goals.includes(a.primary) ? a.primary : goals[0]!;
  const split = splitDays(goals, primary, a.days);
  const order = interleave(
    [...split].map(([g, n]) =>
      // With powerlifting, the strength days are variants and accessories, not the same lifts again.
      g === 'fuerza' && split.has('powerlifting')
        ? ['strC', 'strD', 'upperB', 'lowerA', 'strB', 'strA'].slice(0, n)
        : GOAL_PLAN[g](n),
    ),
  );

  const days: RoutineDraft['days'] = [];
  const minutes: number[] = [];
  order.forEach((key, i) => {
    const def = DAYS[key]!;
    const { exercises, minutes: m } = buildDay(def, a);
    days.push({ name: `Día ${i + 1} · ${def.name}`, exercises });
    minutes.push(m);
  });

  const labels = [...split.keys()].map((g) => TRAINING_GOALS[g].label);
  const approach = [...split.keys()].map((g) => APPROACH[g]);
  return {
    name: `${labels.join(' + ')} · ${a.days} días`,
    description: `${a.days} días por semana, unos ${a.minutes} min por sesión, nivel ${LEVELS[a.level].label.toLowerCase()}. Enfoque: ${approach.join('; ')}.`,
    days,
    minutes,
  };
}

/** Every exercise name the generator can use (for tests and data checks). */
export function generatorExerciseNames(): string[] {
  const sample: TrainingAnswers = {
    goals: [],
    primary: 'hipertrofia',
    days: 3,
    minutes: 60,
    level: 'intermedio',
    equipment: [],
    focus: [],
    avoid: [],
  };
  const names = new Set<string>();
  const add = (slots: Slot[]) =>
    slots.forEach((s) => s.ex.forEach((e) => names.add(typeof e === 'string' ? e : e[0])));
  Object.values(DAYS).forEach((d) => add(d.build(sample)));
  Object.values(FOCUS_EXTRA).forEach(add);
  return [...names];
}

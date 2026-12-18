/**
 * Built-in routine templates for a gym with machines. Exercises are referenced
 * by seed name; they are resolved to ids when the user copies a template.
 * Entry format: [exercise name, sets, min reps, max reps].
 */
export type TemplateEntry = [name: string, sets: number, repsMin: number, repsMax: number];

export interface RoutineTemplate {
  key: string;
  name: string;
  level: 'Principiante' | 'Intermedio';
  daysPerWeek: string;
  description: string;
  days: { name: string; exercises: TemplateEntry[] }[];
}

export const ROUTINE_TEMPLATES: RoutineTemplate[] = [
  {
    key: 'full-body-3',
    name: 'Full Body',
    level: 'Principiante',
    daysPerWeek: '3 días',
    description:
      'Todo el cuerpo en cada sesión, sobre todo con máquinas. Ideal para empezar o volver: mucha frecuencia por músculo y poco tiempo.',
    days: [
      {
        name: 'Día A',
        exercises: [
          ['Prensa de piernas', 3, 8, 12],
          ['Press de pecho en máquina', 3, 8, 12],
          ['Jalón al pecho', 3, 8, 12],
          ['Press de hombros en máquina', 2, 10, 12],
          ['Curl femoral sentado', 2, 10, 15],
          ['Crunch en polea', 2, 12, 15],
        ],
      },
      {
        name: 'Día B',
        exercises: [
          ['Sentadilla hack', 3, 8, 12],
          ['Remo en máquina', 3, 8, 12],
          ['Press inclinado con mancuernas', 3, 8, 12],
          ['Elevaciones laterales en polea', 3, 12, 15],
          ['Curl bíceps en polea', 2, 10, 12],
          ['Extensión de tríceps en polea', 2, 10, 12],
        ],
      },
      {
        name: 'Día C',
        exercises: [
          ['Peso muerto rumano', 3, 8, 10],
          ['Extensión de cuádriceps', 3, 10, 15],
          ['Press banca', 3, 6, 10],
          ['Remo en polea baja', 3, 8, 12],
          ['Hip thrust', 3, 8, 12],
          ['Elevación de gemelos', 3, 10, 15],
        ],
      },
    ],
  },
  {
    key: 'upper-lower-4',
    name: 'Torso / Pierna',
    level: 'Intermedio',
    daysPerWeek: '4 días',
    description:
      'Dos días de torso y dos de pierna por semana. Cada músculo se trabaja dos veces con volumen suficiente para seguir progresando.',
    days: [
      {
        name: 'Torso A',
        exercises: [
          ['Press banca', 4, 6, 8],
          ['Remo con barra', 4, 6, 10],
          ['Press de hombros en máquina', 3, 8, 12],
          ['Jalón al pecho', 3, 8, 12],
          ['Curl bíceps con barra', 2, 8, 12],
          ['Extensión de tríceps en polea', 2, 10, 12],
        ],
      },
      {
        name: 'Pierna A',
        exercises: [
          ['Sentadilla', 4, 6, 8],
          ['Peso muerto rumano', 3, 8, 10],
          ['Prensa de piernas', 3, 10, 12],
          ['Curl femoral sentado', 3, 10, 12],
          ['Elevación de gemelos', 4, 10, 15],
          ['Crunch en polea', 3, 12, 15],
        ],
      },
      {
        name: 'Torso B',
        exercises: [
          ['Press inclinado con mancuernas', 4, 8, 10],
          ['Remo en máquina', 4, 8, 12],
          ['Contractora (pec deck)', 3, 12, 15],
          ['Jalón con agarre estrecho', 3, 10, 12],
          ['Elevaciones laterales en polea', 3, 12, 15],
          ['Pájaros en máquina', 3, 12, 15],
          ['Curl martillo', 2, 10, 12],
          ['Fondos en máquina', 2, 10, 12],
        ],
      },
      {
        name: 'Pierna B',
        exercises: [
          ['Sentadilla hack', 4, 8, 10],
          ['Hip thrust', 3, 8, 12],
          ['Extensión de cuádriceps', 3, 12, 15],
          ['Curl femoral', 3, 10, 12],
          ['Abductores en máquina', 3, 12, 20],
          ['Elevación de gemelos sentado', 3, 12, 15],
        ],
      },
    ],
  },
  {
    key: 'ppl',
    name: 'Push / Pull / Legs',
    level: 'Intermedio',
    daysPerWeek: '3 o 6 días',
    description:
      'Empuje, tirón y pierna. Hazla 3 días por semana, o repite el ciclo dos veces (6 días) si tienes tiempo y te recuperas bien.',
    days: [
      {
        name: 'Push',
        exercises: [
          ['Press banca', 4, 6, 8],
          ['Press de hombros en máquina', 3, 8, 10],
          ['Press inclinado con mancuernas', 3, 8, 12],
          ['Cruce de poleas', 3, 12, 15],
          ['Elevaciones laterales en polea', 3, 12, 15],
          ['Extensión de tríceps por encima de la cabeza en polea', 3, 10, 12],
        ],
      },
      {
        name: 'Pull',
        exercises: [
          ['Dominadas', 4, 6, 10],
          ['Remo en máquina', 3, 8, 12],
          ['Jalón con agarre estrecho', 3, 10, 12],
          ['Face pull', 3, 12, 15],
          ['Curl bíceps en polea', 3, 10, 12],
          ['Curl martillo', 2, 10, 12],
        ],
      },
      {
        name: 'Legs',
        exercises: [
          ['Sentadilla', 4, 6, 8],
          ['Peso muerto rumano', 3, 8, 10],
          ['Prensa de piernas', 3, 10, 12],
          ['Curl femoral sentado', 3, 10, 12],
          ['Elevación de gemelos', 4, 10, 15],
          ['Elevaciones de piernas colgado', 3, 10, 15],
        ],
      },
    ],
  },
  {
    key: 'split-5',
    name: 'Rutina dividida (Weider)',
    level: 'Intermedio',
    daysPerWeek: '5 días',
    description:
      'Un grupo muscular por día, muchas máquinas y bombeo. Clásica de gimnasio: mucho volumen por sesión, menos frecuencia.',
    days: [
      {
        name: 'Pecho',
        exercises: [
          ['Press banca', 4, 6, 10],
          ['Press inclinado con mancuernas', 3, 8, 12],
          ['Press de pecho en máquina', 3, 10, 12],
          ['Contractora (pec deck)', 3, 12, 15],
          ['Cruce de poleas', 3, 12, 15],
        ],
      },
      {
        name: 'Espalda',
        exercises: [
          ['Jalón al pecho', 4, 8, 12],
          ['Remo con barra', 3, 8, 10],
          ['Remo en máquina', 3, 10, 12],
          ['Pullover en polea', 3, 12, 15],
          ['Hiperextensiones', 3, 12, 15],
        ],
      },
      {
        name: 'Pierna',
        exercises: [
          ['Sentadilla hack', 4, 8, 10],
          ['Prensa de piernas', 3, 10, 12],
          ['Extensión de cuádriceps', 3, 12, 15],
          ['Curl femoral sentado', 3, 10, 12],
          ['Aductores en máquina', 3, 12, 15],
          ['Elevación de gemelos sentado', 4, 12, 15],
        ],
      },
      {
        name: 'Hombro',
        exercises: [
          ['Press de hombros en máquina', 4, 8, 10],
          ['Elevaciones laterales', 3, 12, 15],
          ['Elevaciones laterales en polea', 3, 12, 15],
          ['Pájaros en máquina', 3, 12, 15],
          ['Encogimientos con mancuernas', 3, 10, 12],
          ['Crunch en polea', 3, 12, 15],
        ],
      },
      {
        name: 'Brazos',
        exercises: [
          ['Curl bíceps con barra', 3, 8, 12],
          ['Fondos en máquina', 3, 8, 12],
          ['Curl predicador en máquina', 3, 10, 12],
          ['Extensión de tríceps en polea', 3, 10, 12],
          ['Curl martillo', 3, 10, 12],
          ['Extensión de tríceps por encima de la cabeza en polea', 3, 10, 12],
        ],
      },
    ],
  },
];

export const findTemplate = (key: string) => ROUTINE_TEMPLATES.find((t) => t.key === key);

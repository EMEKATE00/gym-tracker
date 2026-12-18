import type { Exercise, MuscleGroup } from './types';

const SEED: Record<Exclude<MuscleGroup, 'Otros'>, string[]> = {
  Pecho: ['Press banca', 'Press inclinado con mancuernas', 'Aperturas con mancuernas', 'Fondos'],
  Espalda: ['Dominadas', 'Remo con barra', 'Jalón al pecho', 'Remo en polea baja'],
  Hombros: ['Press militar', 'Elevaciones laterales', 'Face pull'],
  Bíceps: ['Curl bíceps con barra', 'Curl martillo'],
  Tríceps: ['Extensión de tríceps en polea', 'Press francés'],
  Piernas: [
    'Sentadilla',
    'Prensa de piernas',
    'Zancadas',
    'Extensión de cuádriceps',
    'Curl femoral',
  ],
  Glúteos: ['Peso muerto', 'Peso muerto rumano', 'Hip thrust'],
  Core: ['Plancha', 'Rueda abdominal'],
};

export function seedExercises(now = Date.now()): Omit<Exercise, 'id'>[] {
  return Object.entries(SEED).flatMap(([muscleGroup, names]) =>
    names.map((name) => ({
      name,
      muscleGroup: muscleGroup as MuscleGroup,
      isCustom: false,
      createdAt: now,
    })),
  );
}

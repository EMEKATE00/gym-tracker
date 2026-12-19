/**
 * What each built-in exercise needs, used by the routine generator to respect
 * the user's equipment and joints to protect.
 */

export const EQUIPMENT = {
  barra: { label: 'Barra, discos y rack', hint: 'Sentadilla, banca y peso muerto con barra' },
  mancuernas: { label: 'Mancuernas', hint: 'Y un banco' },
  maquinas: { label: 'Máquinas y poleas', hint: 'Incluye barra de dominadas' },
  kettlebell: { label: 'Kettlebells', hint: 'Pesas rusas' },
  funcional: { label: 'Material funcional', hint: 'Cajón, balón medicinal y comba' },
  cardio: { label: 'Máquinas de cardio', hint: 'Remo, bici o cinta' },
  correr: { label: 'Sitio para correr', hint: 'Calle, parque o pista' },
} as const;
export type Equipment = keyof typeof EQUIPMENT;
export const ALL_EQUIPMENT = Object.keys(EQUIPMENT) as Equipment[];

export const JOINTS = {
  lumbar: 'Zona lumbar',
  rodilla: 'Rodillas',
  hombro: 'Hombros',
  muneca: 'Muñecas',
} as const;
export type Joint = keyof typeof JOINTS;

interface Meta {
  /** Any of these is enough; empty = no equipment needed. */
  eq: Equipment[];
  /** Joints the exercise loads a lot: avoided when the user has discomfort there. */
  stress?: Joint[];
}

const M = (eq: Equipment[], stress?: Joint[]): Meta => ({ eq, stress });

export const EXERCISE_META: Record<string, Meta> = {
  // Barbell
  'Press banca': M(['barra'], ['hombro']),
  'Press banca con pausa': M(['barra'], ['hombro']),
  'Press banca agarre cerrado': M(['barra'], ['muneca']),
  'Remo con barra': M(['barra'], ['lumbar']),
  'Press militar': M(['barra'], ['hombro', 'lumbar']),
  'Curl bíceps con barra': M(['barra'], ['muneca']),
  'Press francés': M(['barra', 'mancuernas']),
  Sentadilla: M(['barra'], ['rodilla', 'lumbar']),
  'Sentadilla frontal': M(['barra'], ['rodilla', 'muneca']),
  'Peso muerto': M(['barra'], ['lumbar']),
  'Peso muerto sumo': M(['barra'], ['lumbar']),
  'Peso muerto rumano': M(['barra', 'mancuernas'], ['lumbar']),
  'Hip thrust': M(['barra', 'maquinas']),
  'Cargada de potencia': M(['barra'], ['lumbar', 'muneca']),
  'Push press': M(['barra'], ['hombro']),
  Thruster: M(['barra', 'mancuernas'], ['hombro', 'rodilla']),
  // Dumbbells
  'Press inclinado con mancuernas': M(['mancuernas']),
  'Press banca con mancuernas': M(['mancuernas']),
  'Aperturas con mancuernas': M(['mancuernas'], ['hombro']),
  'Press de hombros con mancuernas': M(['mancuernas'], ['hombro']),
  'Remo con mancuerna': M(['mancuernas']),
  'Encogimientos con mancuernas': M(['mancuernas']),
  'Elevaciones laterales': M(['mancuernas']),
  'Curl martillo': M(['mancuernas']),
  'Sentadilla goblet': M(['mancuernas', 'kettlebell']),
  'Zancadas búlgaras': M(['mancuernas'], ['rodilla']),
  Zancadas: M([], ['rodilla']),
  'Arranque con mancuerna': M(['mancuernas', 'kettlebell'], ['hombro']),
  'Paseo del granjero': M(['mancuernas', 'kettlebell']),
  // Kettlebell
  'Kettlebell swing': M(['kettlebell'], ['lumbar']),
  // Machines and cables
  'Press de pecho en máquina': M(['maquinas']),
  'Contractora (pec deck)': M(['maquinas']),
  'Cruce de poleas': M(['maquinas']),
  'Jalón al pecho': M(['maquinas']),
  'Jalón con agarre estrecho': M(['maquinas']),
  'Remo en polea baja': M(['maquinas']),
  'Remo en máquina': M(['maquinas']),
  'Pullover en polea': M(['maquinas']),
  'Face pull': M(['maquinas']),
  'Press de hombros en máquina': M(['maquinas']),
  'Elevaciones laterales en polea': M(['maquinas']),
  'Pájaros en máquina': M(['maquinas']),
  'Curl bíceps en polea': M(['maquinas']),
  'Curl predicador en máquina': M(['maquinas']),
  'Extensión de tríceps en polea': M(['maquinas']),
  'Extensión de tríceps por encima de la cabeza en polea': M(['maquinas'], ['hombro']),
  'Fondos en máquina': M(['maquinas']),
  'Prensa de piernas': M(['maquinas']),
  'Sentadilla hack': M(['maquinas'], ['rodilla']),
  'Extensión de cuádriceps': M(['maquinas'], ['rodilla']),
  'Curl femoral': M(['maquinas']),
  'Curl femoral sentado': M(['maquinas']),
  'Aductores en máquina': M(['maquinas']),
  'Abductores en máquina': M(['maquinas']),
  'Patada de glúteo en polea': M(['maquinas']),
  'Elevación de gemelos': M(['maquinas', 'mancuernas']),
  'Elevación de gemelos sentado': M(['maquinas']),
  Hiperextensiones: M(['maquinas'], ['lumbar']),
  'Crunch en polea': M(['maquinas']),
  'Pallof press': M(['maquinas']),
  // Pull-up bar (with the machines)
  Dominadas: M(['maquinas'], ['hombro']),
  'Elevaciones de piernas colgado': M(['maquinas']),
  'Toes to bar': M(['maquinas'], ['hombro']),
  // Bodyweight
  Fondos: M([], ['hombro']),
  Flexiones: M([], ['muneca']),
  Plancha: M([]),
  'Rueda abdominal': M([], ['lumbar']),
  'Curl nórdico': M([], ['rodilla']),
  Burpees: M([], ['muneca']),
  'Salto horizontal': M([], ['rodilla']),
  // Functional
  'Saltos al cajón': M(['funcional'], ['rodilla']),
  'Lanzamiento de balón medicinal': M(['funcional']),
  'Wall ball': M(['funcional'], ['rodilla']),
  'Saltos a la comba': M(['funcional']),
  // Cardio
  'Carrera continua': M(['correr', 'cardio']),
  'Series en carrera': M(['correr', 'cardio']),
  Sprints: M(['correr']),
  'Remo ergómetro': M(['cardio']),
  'Bici estática': M(['cardio']),
};

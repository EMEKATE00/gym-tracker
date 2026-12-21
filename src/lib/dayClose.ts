import { dayKey } from './days';

/** What is already logged for one day, as the day sheet needs it. */
export interface DayFacts {
  /** Finished workouts that day. */
  workouts: number;
  /** A workout of that day is still in progress. */
  activeWorkout: boolean;
  rest: boolean;
  /** Food entries that day. */
  foods: number;
  /** Expenses and income that day. */
  transactions: number;
  noSpend: boolean;
  /** Tasks that day, and how many are still open. */
  tasks: number;
  openTasks: number;
  mood?: number;
  energy?: number;
  sleepHours?: number;
}

export type DayStepId = 'entreno' | 'comida' | 'dinero' | 'tareas' | 'bienestar';

export interface DayStep {
  id: DayStepId;
  label: string;
  done: boolean;
}

export const STEP_LABELS: Record<DayStepId, string> = {
  entreno: 'Entreno',
  comida: 'Comida',
  dinero: 'Dinero',
  tareas: 'Tareas',
  bienestar: 'Bienestar',
};

/**
 * The parts of the day sheet and whether each one is answered. Body weight is optional and not
 * a step; tasks only count on days that have any.
 */
export function daySteps(f: DayFacts): DayStep[] {
  const steps: [DayStepId, boolean][] = [
    ['entreno', (f.workouts > 0 && !f.activeWorkout) || f.rest],
    ['comida', f.foods > 0],
    ['dinero', f.transactions > 0 || f.noSpend],
  ];
  if (f.tasks > 0) steps.push(['tareas', f.openTasks === 0]);
  steps.push([
    'bienestar',
    f.mood !== undefined && f.energy !== undefined && f.sleepHours !== undefined,
  ]);
  return steps.map(([id, done]) => ({ id, label: STEP_LABELS[id], done }));
}

export function dayProgress(steps: readonly DayStep[]) {
  const done = steps.filter((s) => s.done).length;
  return { done, total: steps.length, complete: done === steps.length };
}

/** From this hour on, the home screen puts "complete the day" first. */
export const EVENING_HOUR = 19;

/** Before this hour, "the day" to complete is still yesterday (filling it in after midnight). */
export const LATE_NIGHT_HOUR = 4;

/** The day the sheet opens on at time `now`. */
export function sheetDay(now: number): string {
  const d = new Date(now);
  if (d.getHours() < LATE_NIGHT_HOUR) d.setDate(d.getDate() - 1);
  return dayKey(d.getTime());
}

/** "Falta la comida", "Faltan comida y bienestar", or null when nothing is missing. */
export function missingText(steps: readonly DayStep[]): string | null {
  const left = steps.filter((s) => !s.done).map((s) => s.label.toLowerCase());
  if (left.length === 0) return null;
  if (left.length === 1) return `Falta: ${left[0]}`;
  return `Faltan: ${left.slice(0, -1).join(', ')} y ${left.at(-1)}`;
}

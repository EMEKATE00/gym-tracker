import type {
  BodyLog,
  Exercise,
  Goal,
  GoalMetric,
  Measure,
  Transaction,
  Workout,
  WorkoutSet,
} from '../db/types';
import { dayKey, dayStart, shiftDay } from './days';
import { formatInt, formatNumber, plural } from './format';
import { formatMetric } from './exerciseMetrics';
import { formatEuros } from './money';

export interface GoalData {
  workouts: readonly Workout[];
  sets: readonly WorkoutSet[];
  bodyLogs: readonly BodyLog[];
  transactions: readonly Transaction[];
}

/** What a lift goal measures for each kind of exercise. */
export function metricForExercise(measure: Measure, weighted: boolean): GoalMetric {
  if (measure === 'time') return 'maxSeconds';
  if (measure === 'distance') return 'maxMeters';
  return weighted ? 'maxWeight' : 'maxReps';
}

const METRIC_KIND = {
  maxWeight: 'kg',
  maxReps: 'reps',
  maxSeconds: 'time',
  maxMeters: 'distance',
} as const;

export const METRIC_UNIT: Record<GoalMetric, string> = {
  maxWeight: 'kg',
  maxReps: 'reps',
  maxSeconds: 's',
  maxMeters: 'm',
};

/** Best value ever logged for an exercise (heaviest set, most reps, longest time or distance). */
export function liftRecord(
  sets: readonly WorkoutSet[],
  exerciseId: number,
  metric: GoalMetric,
): number | null {
  let best = 0;
  for (const s of sets) {
    if (s.exerciseId !== exerciseId) continue;
    const v =
      metric === 'maxWeight'
        ? s.weightKg
        : metric === 'maxReps'
          ? s.reps
          : metric === 'maxSeconds'
            ? (s.seconds ?? 0)
            : (s.meters ?? 0);
    best = Math.max(best, v);
  }
  return best > 0 ? best : null;
}

/** Latest body weight on or before `ts` (or overall). */
export function latestWeight(logs: readonly BodyLog[], ts = Infinity): number | null {
  let best: BodyLog | null = null;
  for (const l of logs) if (l.date <= ts && (!best || l.date > best.date)) best = l;
  return best?.bodyWeightKg ?? null;
}

/** Value to remember as the starting point when a goal is created. */
export function goalStartValue(
  g: Pick<Goal, 'kind' | 'exerciseId' | 'metric'>,
  data: GoalData,
): number | undefined {
  if (g.kind === 'lift' && g.exerciseId !== undefined && g.metric) {
    return liftRecord(data.sets, g.exerciseId, g.metric) ?? 0;
  }
  if (g.kind === 'bodyweight') return latestWeight(data.bodyLogs) ?? undefined;
  return undefined;
}

export interface GoalStatus {
  title: string;
  /** Null when there is nothing logged yet (e.g. no body weight). */
  current: number | null;
  /** 0–1. */
  progress: number;
  done: boolean;
  currentText: string;
  targetText: string;
  /** "Faltan 7,5 kg", "¡Conseguida!". */
  remainingText: string;
  /** Days left until the deadline (negative when past). */
  daysLeft: number | null;
}

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

/** How far along a goal is, computed from the logged data. */
export function goalStatus(
  goal: Goal,
  data: GoalData,
  exercises: ReadonlyMap<number, Pick<Exercise, 'name'>>,
  now: number,
): GoalStatus {
  const daysLeft = goal.deadline
    ? Math.round((dayStart(goal.deadline) - dayStart(dayKey(now))) / 86_400_000)
    : null;
  const base = { daysLeft };

  if (goal.kind === 'lift') {
    const metric = goal.metric ?? 'maxWeight';
    const kind = METRIC_KIND[metric];
    const current = liftRecord(data.sets, goal.exerciseId ?? -1, metric);
    const start = Math.min(goal.startValue ?? 0, goal.target);
    const cur = current ?? 0;
    const done = cur >= goal.target;
    const fmt = (v: number) => formatMetric(kind, v);
    return {
      ...base,
      title: `${exercises.get(goal.exerciseId ?? -1)?.name ?? 'Ejercicio'} · ${fmt(goal.target)}`,
      current,
      progress: done ? 1 : clamp01((cur - start) / (goal.target - start || 1)),
      done,
      currentText: current === null ? '—' : fmt(current),
      targetText: fmt(goal.target),
      remainingText: done ? '¡Conseguida!' : `Faltan ${fmt(goal.target - cur)}`,
    };
  }

  if (goal.kind === 'bodyweight') {
    const current = latestWeight(data.bodyLogs);
    // Set without any weight logged: start from the first weight logged after it.
    const firstAfter = [...data.bodyLogs]
      .filter((l) => l.date >= goal.createdAt)
      .sort((a, b) => a.date - b.date)[0]?.bodyWeightKg;
    const start = goal.startValue ?? firstAfter ?? current ?? goal.target;
    const losing = goal.target <= start;
    const done = current !== null && (losing ? current <= goal.target : current >= goal.target);
    const span = Math.abs(start - goal.target) || 1;
    const moved = current === null ? 0 : losing ? start - current : current - start;
    const fmt = (v: number) => `${formatNumber(v)} kg`;
    return {
      ...base,
      title: `${losing ? 'Bajar' : 'Subir'} a ${fmt(goal.target)}`,
      current,
      progress: done ? 1 : clamp01(moved / span),
      done,
      currentText: current === null ? '—' : fmt(current),
      targetText: fmt(goal.target),
      remainingText: done
        ? '¡Conseguida!'
        : current === null
          ? 'Apunta tu peso'
          : `Faltan ${fmt(Math.abs(current - goal.target))}`,
    };
  }

  if (goal.kind === 'savings') {
    let current = 0;
    for (const t of data.transactions) {
      if (t.day >= goal.startDay) current += t.kind === 'income' ? t.cents : -t.cents;
    }
    const done = current >= goal.target;
    return {
      ...base,
      title: `Ahorrar ${formatEuros(goal.target)}`,
      current,
      progress: done ? 1 : clamp01(current / goal.target),
      done,
      currentText: formatEuros(current),
      targetText: formatEuros(goal.target),
      remainingText: done ? '¡Conseguida!' : `Faltan ${formatEuros(goal.target - current)}`,
    };
  }

  // workouts
  const from = dayStart(goal.startDay);
  const until = goal.deadline ? dayStart(shiftDay(goal.deadline, 1)) : Infinity;
  const current = data.workouts.filter(
    (w) => w.finishedAt !== undefined && w.date >= from && w.date < until,
  ).length;
  const done = current >= goal.target;
  return {
    ...base,
    title: `Hacer ${plural(goal.target, 'entreno')}`,
    current,
    progress: clamp01(current / goal.target),
    done,
    currentText: formatInt(current),
    targetText: formatInt(goal.target),
    remainingText: done ? '¡Conseguida!' : `Faltan ${plural(goal.target - current, 'entreno')}`,
  };
}

/**
 * Rest timer between sets. Pure state transitions; the timer stores the moment it ends rather than
 * counting down, so it stays right when iOS suspends the app in the background.
 */

export interface RestTimer {
  /** Epoch ms when the rest is over. */
  endsAt: number;
  /** Total length in seconds (for the progress bar). */
  duration: number;
  exerciseId?: number;
  /** Exercise name shown in the bar. */
  label?: string;
}

export interface RestPrefs {
  /** Rest used when an exercise has no rest of its own. */
  defaultSeconds: number;
  /** Start automatically after logging a set. */
  auto: boolean;
  sound: boolean;
  /** Last rest chosen per exercise (set by ±15 s on the timer). */
  perExercise: Record<string, number>;
}

export const DEFAULT_PREFS: RestPrefs = {
  defaultSeconds: 90,
  auto: true,
  sound: true,
  perExercise: {},
};

export const REST_OPTIONS = [30, 45, 60, 90, 120, 150, 180, 240, 300] as const;
export const MIN_REST = 15;
export const MAX_REST = 15 * 60;
export const STEP = 15;
/** How long the "rest is over" state stays visible before the bar goes away. */
export const DONE_VISIBLE_MS = 60_000;

const clampRest = (s: number) => Math.min(MAX_REST, Math.max(MIN_REST, Math.round(s)));

/** Rest for an exercise: its own remembered value, else the default. */
export function restFor(prefs: RestPrefs, exerciseId?: number): number {
  const own = exerciseId === undefined ? undefined : prefs.perExercise[String(exerciseId)];
  return clampRest(own ?? prefs.defaultSeconds);
}

export function startRest(
  now: number,
  seconds: number,
  exerciseId?: number,
  label?: string,
): RestTimer {
  const duration = clampRest(seconds);
  const t: RestTimer = { endsAt: now + duration * 1000, duration };
  if (exerciseId !== undefined) t.exerciseId = exerciseId;
  if (label) t.label = label;
  return t;
}

/** Whole seconds left (0 when over). */
export function remainingSeconds(t: RestTimer, now: number): number {
  return Math.max(0, Math.ceil((t.endsAt - now) / 1000));
}

/**
 * Adds or removes time. The total length moves with it, so the next rest of this exercise uses
 * it. Never leaves less than 1 s nor shortens below the minimum total.
 */
export function adjustRest(t: RestTimer, deltaSeconds: number, now: number): RestTimer {
  const duration = clampRest(t.duration + deltaSeconds);
  const applied = duration - t.duration;
  const endsAt = Math.max(now + 1000, t.endsAt + applied * 1000);
  return { ...t, duration, endsAt };
}

/** The timer should no longer be shown (over for a while). */
export function isStale(t: RestTimer, now: number): boolean {
  return now - t.endsAt > DONE_VISIBLE_MS;
}

/** Parses stored prefs, keeping only valid values. */
export function parsePrefs(raw: unknown): RestPrefs {
  if (typeof raw !== 'object' || raw === null) return { ...DEFAULT_PREFS, perExercise: {} };
  const r = raw as Record<string, unknown>;
  const perExercise: Record<string, number> = {};
  if (typeof r.perExercise === 'object' && r.perExercise !== null) {
    for (const [k, v] of Object.entries(r.perExercise)) {
      if (typeof v === 'number' && Number.isFinite(v)) perExercise[k] = clampRest(v);
    }
  }
  return {
    defaultSeconds:
      typeof r.defaultSeconds === 'number' && Number.isFinite(r.defaultSeconds)
        ? clampRest(r.defaultSeconds)
        : DEFAULT_PREFS.defaultSeconds,
    auto: typeof r.auto === 'boolean' ? r.auto : DEFAULT_PREFS.auto,
    sound: typeof r.sound === 'boolean' ? r.sound : DEFAULT_PREFS.sound,
    perExercise,
  };
}

/** Parses a stored timer; null when invalid. */
export function parseTimer(raw: unknown): RestTimer | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.endsAt !== 'number' || typeof r.duration !== 'number') return null;
  const t: RestTimer = { endsAt: r.endsAt, duration: clampRest(r.duration) };
  if (typeof r.exerciseId === 'number') t.exerciseId = r.exerciseId;
  if (typeof r.label === 'string') t.label = r.label;
  return t;
}

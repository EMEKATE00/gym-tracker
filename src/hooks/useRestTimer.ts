import { useSyncExternalStore } from 'react';
import {
  DEFAULT_PREFS,
  adjustRest,
  parsePrefs,
  parseTimer,
  restFor,
  startRest,
  type RestPrefs,
  type RestTimer,
} from '../lib/restTimer';
import { unlockAudio } from '../lib/sound';

const TIMER_KEY = 'gym-tracker:rest-timer';
const PREFS_KEY = 'gym-tracker:rest-prefs';

function load<T>(key: string, parse: (raw: unknown) => T, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? fallback : parse(JSON.parse(raw));
  } catch {
    return fallback;
  }
}

function store(key: string, value: unknown) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Private mode or full storage: keep working in memory.
  }
}

interface State {
  timer: RestTimer | null;
  prefs: RestPrefs;
}

// Kept outside React so the timer survives navigation (and reloads, via localStorage).
let state: State = {
  timer: load(TIMER_KEY, parseTimer, null),
  prefs: load(PREFS_KEY, parsePrefs, DEFAULT_PREFS),
};
const listeners = new Set<() => void>();

function set(next: Partial<State>) {
  state = { ...state, ...next };
  if ('timer' in next) store(TIMER_KEY, state.timer);
  if ('prefs' in next) store(PREFS_KEY, state.prefs);
  listeners.forEach((l) => l());
}

export const restTimer = {
  /** Starts a rest. Call it from a tap so the end beep can play on iOS. */
  start(exerciseId?: number, label?: string) {
    if (state.prefs.sound) unlockAudio();
    set({ timer: startRest(Date.now(), restFor(state.prefs, exerciseId), exerciseId, label) });
  },
  /** After logging a set: starts only if auto-start is on. */
  afterSet(exerciseId: number, label?: string) {
    if (state.prefs.auto) restTimer.start(exerciseId, label);
  },
  /** ±seconds; remembered as this exercise's rest. */
  adjust(deltaSeconds: number) {
    const { timer, prefs } = state;
    if (!timer) return;
    const next = adjustRest(timer, deltaSeconds, Date.now());
    const update: Partial<State> = { timer: next };
    if (next.exerciseId !== undefined) {
      update.prefs = {
        ...prefs,
        perExercise: { ...prefs.perExercise, [String(next.exerciseId)]: next.duration },
      };
    }
    set(update);
  },
  stop() {
    set({ timer: null });
  },
  setPrefs(patch: Partial<RestPrefs>) {
    set({ prefs: { ...state.prefs, ...patch } });
  },
};

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
const snapshot = () => state;

export function useRestTimer(): State {
  return useSyncExternalStore(subscribe, snapshot);
}

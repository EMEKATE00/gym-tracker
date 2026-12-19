import { describe, expect, it } from 'vitest';
import {
  DEFAULT_PREFS,
  DONE_VISIBLE_MS,
  adjustRest,
  isStale,
  parsePrefs,
  parseTimer,
  remainingSeconds,
  restFor,
  startRest,
} from './restTimer';

describe('rest timer', () => {
  it('counts down from the end time, rounding up', () => {
    const t = startRest(1000, 90, 7, 'Press banca');
    expect(t).toEqual({ endsAt: 91_000, duration: 90, exerciseId: 7, label: 'Press banca' });
    expect(remainingSeconds(t, 1000)).toBe(90);
    expect(remainingSeconds(t, 1500)).toBe(90);
    expect(remainingSeconds(t, 90_001)).toBe(1);
    expect(remainingSeconds(t, 200_000)).toBe(0);
  });

  it('clamps the length between 15 s and 15 min', () => {
    expect(startRest(0, 5).duration).toBe(15);
    expect(startRest(0, 5000).duration).toBe(900);
  });

  it('adds and removes time, moving the total too', () => {
    const t = startRest(0, 90);
    const more = adjustRest(t, 15, 10_000);
    expect(more).toMatchObject({ duration: 105, endsAt: 105_000 });
    const less = adjustRest(t, -15, 10_000);
    expect(less).toMatchObject({ duration: 75, endsAt: 75_000 });
  });

  it('never leaves a running timer at 0 nor goes under the minimum', () => {
    const t = startRest(0, 30);
    const late = adjustRest(t, -15, 20_000); // 10 s left, remove 15
    expect(late.duration).toBe(15);
    expect(late.endsAt).toBe(21_000);
    expect(adjustRest(startRest(0, 15), -15, 0).duration).toBe(15);
  });

  it('goes stale a while after it ends', () => {
    const t = startRest(0, 60);
    expect(isStale(t, 60_000 + DONE_VISIBLE_MS)).toBe(false);
    expect(isStale(t, 60_001 + DONE_VISIBLE_MS)).toBe(true);
  });
});

describe('rest prefs', () => {
  it('uses the exercise rest, else the default', () => {
    const prefs = { ...DEFAULT_PREFS, perExercise: { '3': 180 } };
    expect(restFor(prefs, 3)).toBe(180);
    expect(restFor(prefs, 4)).toBe(90);
    expect(restFor(prefs)).toBe(90);
  });

  it('parses stored values defensively', () => {
    expect(parsePrefs(null)).toEqual(DEFAULT_PREFS);
    expect(
      parsePrefs({ defaultSeconds: 120, auto: false, sound: 'x', perExercise: { 1: 60, 2: 'no' } }),
    ).toEqual({ defaultSeconds: 120, auto: false, sound: true, perExercise: { '1': 60 } });
    expect(parseTimer({ endsAt: 5, duration: 60, label: 'A' })).toEqual({
      endsAt: 5,
      duration: 60,
      label: 'A',
    });
    expect(parseTimer({ endsAt: '5' })).toBeNull();
  });
});

import { describe, expect, it } from 'vitest';
import { dayProgress, daySteps, missingText, sheetDay, type DayFacts } from './dayClose';

const empty: DayFacts = {
  workouts: 0,
  activeWorkout: false,
  rest: false,
  foods: 0,
  transactions: 0,
  noSpend: false,
  tasks: 0,
  openTasks: 0,
};
const done = (f: Partial<DayFacts>) =>
  Object.fromEntries(daySteps({ ...empty, ...f }).map((s) => [s.id, s.done]));

describe('daySteps', () => {
  it('starts with nothing answered and no tasks step', () => {
    const steps = daySteps(empty);
    expect(steps.map((s) => s.id)).toEqual(['entreno', 'comida', 'dinero', 'bienestar']);
    expect(dayProgress(steps)).toEqual({ done: 0, total: 4, complete: false });
  });

  it('counts a workout or a rest day, but not one in progress', () => {
    expect(done({ workouts: 1 }).entreno).toBe(true);
    expect(done({ rest: true }).entreno).toBe(true);
    expect(done({ workouts: 1, activeWorkout: true }).entreno).toBe(false);
  });

  it('counts money as answered with a movement or "nothing spent"', () => {
    expect(done({ transactions: 2 }).dinero).toBe(true);
    expect(done({ noSpend: true }).dinero).toBe(true);
  });

  it('adds tasks only when there are any, done when none is open', () => {
    expect(done({ tasks: 2, openTasks: 1 }).tareas).toBe(false);
    expect(done({ tasks: 2, openTasks: 0 }).tareas).toBe(true);
  });

  it('needs mood, energy and sleep for wellbeing', () => {
    expect(done({ mood: 4, energy: 3 }).bienestar).toBe(false);
    expect(done({ mood: 4, energy: 3, sleepHours: 0 }).bienestar).toBe(true);
  });

  it('is complete when every step is answered', () => {
    const steps = daySteps({
      ...empty,
      rest: true,
      foods: 3,
      noSpend: true,
      tasks: 1,
      mood: 3,
      energy: 3,
      sleepHours: 7,
    });
    expect(dayProgress(steps)).toEqual({ done: 5, total: 5, complete: true });
  });
});

describe('sheetDay', () => {
  it('is today, or yesterday in the small hours', () => {
    expect(sheetDay(new Date(2026, 11, 21, 22, 0).getTime())).toBe('2026-12-21');
    expect(sheetDay(new Date(2026, 11, 22, 1, 30).getTime())).toBe('2026-12-21');
    expect(sheetDay(new Date(2026, 11, 22, 4, 0).getTime())).toBe('2026-12-22');
    expect(sheetDay(new Date(2027, 0, 1, 0, 10).getTime())).toBe('2026-12-31');
  });
});

describe('missingText', () => {
  it('lists what is left', () => {
    expect(missingText(daySteps(empty))).toBe('Faltan: entreno, comida, dinero y bienestar');
    expect(missingText(daySteps({ ...empty, rest: true, foods: 1, noSpend: true }))).toBe(
      'Falta: bienestar',
    );
    expect(
      missingText(
        daySteps({
          ...empty,
          rest: true,
          foods: 1,
          noSpend: true,
          mood: 1,
          energy: 1,
          sleepHours: 6,
        }),
      ),
    ).toBeNull();
  });
});

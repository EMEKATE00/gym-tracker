// Calendar edge cases for a year of real use: New Year, ISO week 53 and daylight-saving changes.
// `npm test` runs with TZ=Europe/Madrid, where the clocks change on 28 Mar and 31 Oct 2027.
import { describe, expect, it } from 'vitest';
import type { Workout, WorkoutSet } from '../db/types';
import { monthGrid, occursOn } from './calendar';
import { sheetDay } from './dayClose';
import { dayKey, dayStart, shiftDay } from './days';
import { periodRange, shiftPeriod } from './money';
import { isoWeek, startOfWeek, trainingCalendar, weekStreak } from './stats';

const at = (y: number, m: number, d: number, h = 12, min = 0) =>
  new Date(y, m - 1, d, h, min).getTime();

describe('new year', () => {
  it('numbers the last week of 2026 as 53 and 4 Jan 2027 as week 1', () => {
    expect(isoWeek(at(2026, 12, 28))).toBe(53);
    expect(isoWeek(at(2027, 1, 3))).toBe(53);
    expect(isoWeek(at(2027, 1, 4))).toBe(1);
    expect(isoWeek(at(2027, 12, 31))).toBe(52);
  });

  it('keeps a week that spans two years together', () => {
    expect(periodRange('week', '2027-01-01')).toEqual({ from: '2026-12-28', to: '2027-01-03' });
    expect(shiftPeriod('month', '2026-12-31', 1)).toBe('2027-01-01');
    expect(shiftPeriod('week', '2026-12-31', 1)).toBe('2027-01-07');
    expect(shiftDay('2026-12-31', 1)).toBe('2027-01-01');
    expect(shiftDay('2027-01-01', -1)).toBe('2026-12-31');
  });

  it('closes New Year’s Eve after midnight', () => {
    expect(sheetDay(at(2027, 1, 1, 0, 30))).toBe('2026-12-31');
  });

  it('repeats items into the new year', () => {
    expect(occursOn({ date: '2026-12-15', repeat: 'monthly' }, '2027-01-15')).toBe(true);
    expect(occursOn({ date: '2026-12-31', repeat: 'weekly' }, '2027-01-07')).toBe(true);
    expect(occursOn({ date: '2026-12-31', repeat: 'monthly' }, '2027-02-28')).toBe(false);
  });
});

describe('daylight saving time', () => {
  it('walks across the 23-hour and 25-hour days one day at a time', () => {
    expect(shiftDay('2027-03-27', 1)).toBe('2027-03-28');
    expect(shiftDay('2027-03-28', 1)).toBe('2027-03-29');
    expect(shiftDay('2027-10-30', 1)).toBe('2027-10-31');
    expect(shiftDay('2027-10-31', 1)).toBe('2027-11-01');
    expect(dayKey(dayStart('2027-03-28'))).toBe('2027-03-28');
    expect(dayKey(dayStart('2027-10-31'))).toBe('2027-10-31');
  });

  it('builds months with every day exactly once', () => {
    for (const month of [2, 9]) {
      const days = monthGrid(2027, month)
        .flat()
        .filter((d) => d.inMonth)
        .map((d) => d.day);
      expect(new Set(days).size).toBe(31);
      expect(days[0]).toBe(`2027-${String(month + 1).padStart(2, '0')}-01`);
    }
  });

  it('keeps weeks and the training grid aligned to Mondays', () => {
    expect(dayKey(startOfWeek(at(2027, 3, 28, 23)))).toBe('2027-03-22');
    expect(dayKey(startOfWeek(at(2027, 3, 29, 1)))).toBe('2027-03-29');
    const grid = trainingCalendar([], [], at(2027, 4, 7), 4);
    const days = grid.flat().map((d) => dayKey(d.date));
    expect(new Set(days).size).toBe(28);
    expect(days[0]).toBe('2027-03-15');
  });

  it('counts a weekly streak through the clock change', () => {
    const workouts: Workout[] = [
      at(2027, 3, 15),
      at(2027, 3, 24),
      at(2027, 3, 28, 22),
      at(2027, 4, 1),
    ].map(
      (date, i) => ({ id: i + 1, date, finishedAt: date + 3_600_000, exerciseIds: [1] }) as Workout,
    );
    const sets = workouts.map(
      (w, i) => ({ id: i + 1, workoutId: w.id, exerciseId: 1, order: 0, reps: 5 }) as WorkoutSet,
    );
    expect(weekStreak(workouts, sets, at(2027, 4, 2))).toBe(3);
  });

  it('closes the right day after midnight on clock-change nights', () => {
    expect(sheetDay(at(2027, 3, 28, 1, 30))).toBe('2027-03-27');
    expect(sheetDay(at(2027, 10, 31, 3, 30))).toBe('2027-10-30');
  });
});

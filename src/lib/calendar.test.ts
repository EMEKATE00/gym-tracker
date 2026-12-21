import { describe, expect, it } from 'vitest';
import type { CalendarEvent } from '../db/types';
import { monthGrid, occurrencesByDay, occursOn, timeRange } from './calendar';

const ev = (over: Partial<CalendarEvent>): CalendarEvent => ({
  id: 1,
  title: 'X',
  date: '2026-12-21',
  category: 'otro',
  createdAt: 0,
  ...over,
});

describe('monthGrid', () => {
  it('covers the month in Monday-first weeks', () => {
    const dec = monthGrid(2026, 11); // 1 Dec 2026 is a Tuesday
    expect(dec[0]![0]).toEqual({ day: '2026-11-30', inMonth: false });
    expect(dec[0]![1]).toEqual({ day: '2026-12-01', inMonth: true });
    expect(dec.at(-1)!.at(-1)).toEqual({ day: '2027-01-03', inMonth: false });
    expect(dec).toHaveLength(5);
    expect(monthGrid(2027, 1)).toHaveLength(4); // Feb 2027 starts on Monday, 28 days
    expect(monthGrid(2026, 7)).toHaveLength(6); // Aug 2026: Saturday 1st, 31 days
  });
});

describe('occursOn', () => {
  it('handles single days and repetitions', () => {
    expect(occursOn(ev({}), '2026-12-21')).toBe(true);
    expect(occursOn(ev({}), '2026-12-22')).toBe(false);
    expect(occursOn(ev({ repeat: 'daily' }), '2026-12-25')).toBe(true);
    expect(occursOn(ev({ repeat: 'daily' }), '2026-12-20')).toBe(false); // before it starts
    expect(occursOn(ev({ repeat: 'weekly' }), '2026-12-28')).toBe(true);
    expect(occursOn(ev({ repeat: 'weekly' }), '2026-12-29')).toBe(false);
    expect(occursOn(ev({ repeat: 'monthly' }), '2027-01-21')).toBe(true);
    // The 31st skips months that do not have it.
    expect(occursOn(ev({ date: '2026-12-31', repeat: 'monthly' }), '2027-02-28')).toBe(false);
    expect(occursOn(ev({ date: '2026-12-31', repeat: 'monthly' }), '2027-03-31')).toBe(true);
  });
});

describe('occurrencesByDay', () => {
  it('sorts all-day items first, then by time, and tracks done per day', () => {
    const events = [
      ev({ id: 1, title: 'Gym', time: '18:00' }),
      ev({
        id: 2,
        title: 'Comprar avena',
        task: true,
        repeat: 'weekly',
        doneDates: ['2026-12-21'],
      }),
      ev({ id: 3, title: 'Médico', time: '09:30', endTime: '10:00' }),
    ];
    const map = occurrencesByDay(events, ['2026-12-21', '2026-12-28']);
    expect(map.get('2026-12-21')!.map((o) => o.event.title)).toEqual([
      'Comprar avena',
      'Médico',
      'Gym',
    ]);
    expect(map.get('2026-12-21')![0]!.done).toBe(true);
    expect(map.get('2026-12-28')!.map((o) => [o.event.title, o.done])).toEqual([
      ['Comprar avena', false],
    ]);
  });
  it('formats time ranges', () => {
    expect(timeRange({ time: '09:30', endTime: '10:00' })).toBe('09:30–10:00');
    expect(timeRange({ time: '18:00' })).toBe('18:00');
    expect(timeRange({})).toBe('');
  });
});

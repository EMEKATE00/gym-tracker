import { describe, expect, it } from 'vitest';
import { dayKey, dayLabel, dayStart, matchesQuery, shiftDay } from './days';

describe('days', () => {
  it('converts between timestamps and day keys', () => {
    const ts = new Date(2026, 11, 18, 23, 30).getTime();
    expect(dayKey(ts)).toBe('2026-12-18');
    expect(dayStart('2026-12-18')).toBe(new Date(2026, 11, 18).getTime());
  });
  it('shifts across months and years', () => {
    expect(shiftDay('2026-12-31', 1)).toBe('2027-01-01');
    expect(shiftDay('2026-03-01', -1)).toBe('2026-02-28');
  });
  it('labels days relative to today', () => {
    expect(dayLabel('2026-12-18', '2026-12-18')).toBe('Hoy');
    expect(dayLabel('2026-12-17', '2026-12-18')).toBe('Ayer');
    expect(dayLabel('2026-12-15', '2026-12-18')).toBe('Martes, 15 de diciembre');
  });
  it('matches queries ignoring accents and word order', () => {
    expect(matchesQuery('Plátano', 'platano')).toBe(true);
    expect(matchesQuery('Pechuga de pollo (cruda)', 'pollo pech')).toBe(true);
    expect(matchesQuery('Pechuga de pavo', 'pollo')).toBe(false);
  });
});

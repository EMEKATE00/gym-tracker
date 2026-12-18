import { describe, expect, it } from 'vitest';
import { formatDuration, fromDateInputValue, parseDecimal, toDateInputValue } from './format';

describe('parseDecimal', () => {
  it('accepts dot and comma decimals', () => {
    expect(parseDecimal('82.5')).toBe(82.5);
    expect(parseDecimal('82,5')).toBe(82.5);
    expect(parseDecimal(' 100 ')).toBe(100);
    expect(parseDecimal('7.')).toBe(7);
  });
  it('rejects invalid input', () => {
    expect(parseDecimal('')).toBeNull();
    expect(parseDecimal('abc')).toBeNull();
    expect(parseDecimal('1,2,3')).toBeNull();
  });
});

describe('date input helpers', () => {
  it('round-trips a local date keeping the time', () => {
    const ts = new Date(2026, 4, 9, 18, 30).getTime();
    expect(toDateInputValue(ts)).toBe('2026-05-09');
    const moved = fromDateInputValue('2026-06-01', ts)!;
    expect(new Date(moved).getHours()).toBe(18);
    expect(toDateInputValue(moved)).toBe('2026-06-01');
    expect(fromDateInputValue('nope')).toBeNull();
  });
});

describe('formatDuration', () => {
  it('formats minutes and hours', () => {
    expect(formatDuration(45 * 60_000)).toBe('45 min');
    expect(formatDuration(65 * 60_000)).toBe('1 h 05 min');
  });
});

describe('text helpers', () => {
  it('pluralises', async () => {
    const { plural } = await import('./format');
    expect(plural(1, 'serie')).toBe('1 serie');
    expect(plural(3, 'serie')).toBe('3 series');
  });
  it('capitalises only the first letter of dates', async () => {
    const { formatDate } = await import('./format');
    const s = formatDate(new Date(2026, 11, 18).getTime());
    expect(s[0]).toBe(s[0]!.toUpperCase());
    expect(s).toMatch(/dic/);
  });
  it('formats sets', async () => {
    const { formatSet } = await import('./format');
    expect(formatSet({ reps: 8, weightKg: 82.5, rpe: 8 })).toBe('82,5 × 8 @8');
    expect(formatSet({ reps: 12, weightKg: 0 })).toBe('12 reps');
  });
});

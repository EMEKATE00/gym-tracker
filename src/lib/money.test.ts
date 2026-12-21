import { describe, expect, it } from 'vitest';
import {
  dailyExpenses,
  expensesByCategory,
  formatEuros,
  parseEuros,
  periodRange,
  shiftPeriod,
  totals,
} from './money';

describe('parseEuros', () => {
  it('accepts Spanish and English decimals', () => {
    expect(parseEuros('3,15')).toBe(315);
    expect(parseEuros('3.15')).toBe(315);
    expect(parseEuros('14')).toBe(1400);
    expect(parseEuros(' 14 € ')).toBe(1400);
    expect(parseEuros('0,1')).toBe(10);
    expect(parseEuros('1.234,50')).toBe(123450);
    expect(parseEuros('1.234')).toBe(123400); // Spanish thousands
    expect(parseEuros('12.500')).toBe(1250000);
    expect(parseEuros('1.5')).toBe(150); // a decimal, not thousands
    expect(parseEuros('0,29')).toBe(29); // no float error (0.29 * 100 = 28.999…)
  });
  it('rejects bad amounts', () => {
    for (const bad of ['', 'abc', '0', '0,00', '3,155', '-3', '3,1,5']) {
      expect(parseEuros(bad)).toBeNull();
    }
  });
});

describe('formatEuros', () => {
  // Intl joins the € with a no-break space, so it never wraps alone.
  it('formats with comma and optional sign', () => {
    expect(formatEuros(315)).toBe('3,15\u00a0€');
    expect(formatEuros(123450)).toBe('1.234,50\u00a0€');
    expect(formatEuros(-315)).toBe('−3,15\u00a0€');
    expect(formatEuros(315, true)).toBe('+3,15\u00a0€');
    expect(formatEuros(-315, true)).toBe('−3,15\u00a0€');
    expect(formatEuros(0, true)).toBe('0,00\u00a0€');
  });
});

describe('periods', () => {
  it('finds the day, Monday-first week and month', () => {
    expect(periodRange('day', '2026-12-23')).toEqual({ from: '2026-12-23', to: '2026-12-23' });
    expect(periodRange('week', '2026-12-23')).toEqual({ from: '2026-12-21', to: '2026-12-27' });
    expect(periodRange('week', '2026-12-27')).toEqual({ from: '2026-12-21', to: '2026-12-27' });
    expect(periodRange('month', '2027-02-10')).toEqual({ from: '2027-02-01', to: '2027-02-28' });
  });
  it('moves between periods across years', () => {
    expect(shiftPeriod('day', '2026-12-31', 1)).toBe('2027-01-01');
    expect(shiftPeriod('week', '2026-12-23', -1)).toBe('2026-12-16');
    expect(shiftPeriod('month', '2026-12-31', 2)).toBe('2027-02-01');
    expect(shiftPeriod('month', '2027-01-15', -1)).toBe('2026-12-01');
  });
});

describe('totals and breakdowns', () => {
  const txs = [
    { kind: 'expense', cents: 315, category: 'comida', day: '2026-12-21' },
    { kind: 'expense', cents: 1400, category: 'super', day: '2026-12-21' },
    { kind: 'expense', cents: 500, category: 'comida', day: '2026-12-23' },
    { kind: 'income', cents: 5000, category: 'extra', day: '2026-12-21' },
  ] as const;
  it('adds income and expenses', () => {
    expect(totals(txs)).toEqual({ income: 5000, expense: 2215, balance: 2785 });
    expect(totals([])).toEqual({ income: 0, expense: 0, balance: 0 });
  });
  it('groups expenses by category and by day', () => {
    expect(expensesByCategory(txs)).toEqual([
      { category: 'super', cents: 1400 },
      { category: 'comida', cents: 815 },
    ]);
    expect(dailyExpenses(txs, { from: '2026-12-21', to: '2026-12-23' })).toEqual([
      { day: '2026-12-21', cents: 1715 },
      { day: '2026-12-22', cents: 0 },
      { day: '2026-12-23', cents: 500 },
    ]);
  });
});

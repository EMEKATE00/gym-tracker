import type { MoneyCategory, MoneyKind, Transaction } from '../db/types';
import { dayStart, shiftDay } from './days';

export const MONEY_LABELS: Record<MoneyKind, Partial<Record<MoneyCategory, string>>> = {
  expense: {
    comida: 'Comida fuera',
    super: 'Súper',
    transporte: 'Transporte',
    ocio: 'Ocio',
    casa: 'Casa',
    salud: 'Salud y gym',
    ropa: 'Ropa',
    otro: 'Otro',
  },
  income: {
    nomina: 'Nómina',
    extra: 'Extra',
    regalo: 'Regalo',
    otro: 'Otro',
  },
};

export const categoryLabel = (kind: MoneyKind, c: MoneyCategory) => MONEY_LABELS[kind][c] ?? 'Otro';

/**
 * "3,15", "3.15", "14", "14 €", "1.234,50" → cents. Null when it is not a positive amount
 * with at most two decimals.
 */
export function parseEuros(input: string): number | null {
  let s = input.replace(/[\s€]/g, '');
  // With both separators, the dot groups thousands (Spanish style).
  if (s.includes(',') && s.includes('.')) s = s.replace(/\./g, '');
  // Only dots in groups of three ("1.234", "12.500"): thousands, not decimals.
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  s = s.replace(',', '.');
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
  const cents = Math.round(Number(s) * 100);
  return cents > 0 ? cents : null;
}

const eur = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  // Group thousands even below 10.000 ("1.234,50 €"), which es-ES skips by default.
  useGrouping: 'always',
});

/** "3,15 €"; with `sign`, "+3,15 €" / "−3,15 €" (a true minus sign). */
export function formatEuros(cents: number, sign = false): string {
  const text = eur.format(Math.abs(cents) / 100);
  if (!sign || cents === 0) return cents < 0 ? `−${text}` : text;
  return `${cents > 0 ? '+' : '−'}${text}`;
}

export type Period = 'day' | 'week' | 'month';

export interface Range {
  from: string;
  to: string;
}

/** The day, Monday–Sunday week or month that contains `anchor`. */
export function periodRange(period: Period, anchor: string): Range {
  if (period === 'day') return { from: anchor, to: anchor };
  if (period === 'week') {
    const back = (new Date(dayStart(anchor)).getDay() + 6) % 7;
    const from = shiftDay(anchor, -back);
    return { from, to: shiftDay(from, 6) };
  }
  const [y, m] = anchor.split('-').map(Number) as [number, number];
  const last = new Date(y, m, 0).getDate();
  const mm = String(m).padStart(2, '0');
  return { from: `${y}-${mm}-01`, to: `${y}-${mm}-${String(last).padStart(2, '0')}` };
}

/** Same kind of period, `delta` steps away (months clamp to their last day). */
export function shiftPeriod(period: Period, anchor: string, delta: number): string {
  if (period === 'day') return shiftDay(anchor, delta);
  if (period === 'week') return shiftDay(anchor, 7 * delta);
  const [y, m] = anchor.split('-').map(Number) as [number, number];
  const d = new Date(y, m - 1 + delta, 1);
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-01`;
}

/** Every day of a range, in order. */
export function daysOf({ from, to }: Range): string[] {
  const out: string[] = [];
  for (let d = from; d <= to; d = shiftDay(d, 1)) out.push(d);
  return out;
}

export interface Totals {
  income: number;
  expense: number;
  /** income − expense. */
  balance: number;
}

export function totals(txs: readonly Pick<Transaction, 'kind' | 'cents'>[]): Totals {
  let income = 0;
  let expense = 0;
  for (const t of txs) {
    if (t.kind === 'income') income += t.cents;
    else expense += t.cents;
  }
  return { income, expense, balance: income - expense };
}

/** Expenses per category, largest first. */
export function expensesByCategory(
  txs: readonly Pick<Transaction, 'kind' | 'cents' | 'category'>[],
): { category: MoneyCategory; cents: number }[] {
  const map = new Map<MoneyCategory, number>();
  for (const t of txs) {
    if (t.kind === 'expense') map.set(t.category, (map.get(t.category) ?? 0) + t.cents);
  }
  return [...map]
    .map(([category, cents]) => ({ category, cents }))
    .sort((a, b) => b.cents - a.cents);
}

/** Spending per day of a range (0 for days without expenses). */
export function dailyExpenses(
  txs: readonly Pick<Transaction, 'kind' | 'cents' | 'day'>[],
  range: Range,
): { day: string; cents: number }[] {
  const map = new Map<string, number>();
  for (const t of txs) if (t.kind === 'expense') map.set(t.day, (map.get(t.day) ?? 0) + t.cents);
  return daysOf(range).map((day) => ({ day, cents: map.get(day) ?? 0 }));
}

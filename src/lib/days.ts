import { toDateInputValue } from './format';

/** Local calendar day "YYYY-MM-DD" of a timestamp. */
export const dayKey = (ts: number) => toDateInputValue(ts);

/** Local midnight of a "YYYY-MM-DD" day. */
export function dayStart(day: string): number {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y!, m! - 1, d!).getTime();
}

/** Day `n` days after (or before, if negative) `day`. Safe across DST changes. */
export function shiftDay(day: string, n: number): string {
  const [y, m, d] = day.split('-').map(Number);
  return dayKey(new Date(y!, m! - 1, d! + n).getTime());
}

const longFmt = new Intl.DateTimeFormat('es-ES', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
});

/** "Hoy", "Ayer", "Mañana" or "Martes, 15 de diciembre". */
export function dayLabel(day: string, today: string): string {
  if (day === today) return 'Hoy';
  if (day === shiftDay(today, -1)) return 'Ayer';
  if (day === shiftDay(today, 1)) return 'Mañana';
  const s = longFmt.format(dayStart(day));
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** A "YYYY-MM-DD" string, e.g. from a `?dia=` URL parameter. */
export const isDayString = (v: unknown): v is string =>
  typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(dayStart(v));

/** Lowercase, without accents: for forgiving search. */
export const normalize = (s: string) =>
  s
    .toLocaleLowerCase('es')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

/** Every word of the query appears in the text (any order, accents ignored). */
export function matchesQuery(text: string, query: string): boolean {
  const t = normalize(text);
  return normalize(query)
    .split(/\s+/)
    .filter(Boolean)
    .every((w) => t.includes(w));
}

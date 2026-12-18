import type { WorkoutSet } from '../db/types';

const dateFmt = new Intl.DateTimeFormat('es-ES', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});
const shortDateFmt = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short' });
const timeFmt = new Intl.DateTimeFormat('es-ES', { hour: '2-digit', minute: '2-digit' });
const numberFmt = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 });
const intFmt = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 0 });

const capitalizeFirst = (s: string) => s.charAt(0).toLocaleUpperCase('es') + s.slice(1);

/** "Lun, 3 nov 2026" */
export const formatDate = (ts: number) => capitalizeFirst(dateFmt.format(ts));
/** "3 nov" */
export const formatShortDate = (ts: number) => shortDateFmt.format(ts);
/** "18:05" */
export const formatTime = (ts: number) => timeFmt.format(ts);
/** "82,5" */
export const formatNumber = (n: number) => numberFmt.format(n);
/** "82,5 kg" */
export const formatKg = (n: number) => `${numberFmt.format(n)} kg`;
/** "12.340 kg" — for volumes, rounded */
export const formatVolume = (n: number) => `${intFmt.format(n)} kg`;

/** "1 h 05 min" */
export function formatDuration(ms: number): string {
  const totalMin = Math.max(0, Math.round(ms / 60_000));
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return h > 0 ? `${h} h ${String(m).padStart(2, '0')} min` : `${m} min`;
}

/**
 * Parses user input that may use a comma as decimal separator (Spanish iOS
 * keyboard). Returns null if the value is not a finite number.
 */
export function parseDecimal(input: string): number | null {
  const normalized = input.trim().replace(',', '.');
  if (normalized === '' || !/^-?\d*\.?\d+$|^-?\d+\.$/.test(normalized)) return null;
  const n = Number(normalized);
  return Number.isFinite(n) ? n : null;
}

/** Value for <input type="date"> in local time: "2026-12-18". */
export function toDateInputValue(ts: number): string {
  const d = new Date(ts);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Parses "YYYY-MM-DD" as a local date, keeping the time of `keepTimeFrom` if given. */
export function fromDateInputValue(value: string, keepTimeFrom?: number): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!m) return null;
  const d = keepTimeFrom === undefined ? new Date(0, 0, 1, 12) : new Date(keepTimeFrom);
  d.setFullYear(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return d.getTime();
}

/** "80 × 8" (or "8 reps" for bodyweight) with optional "@8" RPE. */
export function formatSet(s: Pick<WorkoutSet, 'reps' | 'weightKg' | 'rpe'>): string {
  const main = s.weightKg > 0 ? `${numberFmt.format(s.weightKg)} × ${s.reps}` : `${s.reps} reps`;
  return s.rpe !== undefined ? `${main} @${numberFmt.format(s.rpe)}` : main;
}

/** "1 serie", "3 series" */
export function plural(n: number, singular: string, pluralForm = `${singular}s`): string {
  return `${n} ${n === 1 ? singular : pluralForm}`;
}

/** Whole number, Spanish grouping ("1.240"). */
export const formatInt = (n: number) => intFmtGrouped.format(Math.round(n));
const intFmtGrouped = new Intl.NumberFormat('es-ES', {
  maximumFractionDigits: 0,
  useGrouping: 'always',
});

const eurFmt = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' });
/** "1,25 €" */
export const formatEur = (n: number) => eurFmt.format(n);

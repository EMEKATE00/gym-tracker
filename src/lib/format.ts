import type { Measure, WorkoutSet } from '../db/types';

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
const weekdayFmt = new Intl.DateTimeFormat('es-ES', { weekday: 'long' });
/** "Sábado" */
export const formatWeekday = (ts: number) => capitalizeFirst(weekdayFmt.format(ts));
const dayMonthYearFmt = new Intl.DateTimeFormat('es-ES', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});
/** "19 de diciembre de 2026" */
export const formatLongDate = (ts: number) => dayMonthYearFmt.format(ts);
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

/** "45 s", "1:30", "20 min", "1:05:00" */
export function formatClock(seconds: number): string {
  const t = Math.round(seconds);
  if (t < 60) return `${t} s`;
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const sec = t % 60;
  if (h === 0 && sec === 0) return `${m} min`;
  const pad = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(sec)}` : `${m}:${pad(sec)}`;
}

/** "400 m", "5 km", "1,5 km" */
export function formatDistance(meters: number): string {
  return meters >= 1000 ? `${numberFmt.format(meters / 1000)} km` : `${intFmt.format(meters)} m`;
}

/**
 * Parses a time typed as seconds ("45"), "m:ss" ("1:30") or "h:mm:ss".
 * Returns whole seconds, or null.
 */
export function parseClock(input: string): number | null {
  const parts = input.trim().split(':');
  if (parts.length > 3 || parts.some((p) => !/^\d+$/.test(p))) return null;
  const nums = parts.map(Number);
  if (nums.slice(1).some((n) => n >= 60)) return null;
  return nums.reduce((acc, n) => acc * 60 + n, 0);
}

/** "m:ss" for an input field (or plain seconds under a minute). */
export const clockInputValue = (seconds: number | undefined) =>
  seconds === undefined
    ? ''
    : seconds < 60
      ? String(seconds)
      : formatClock(seconds).replace(' min', ':00');

type SetText = Pick<WorkoutSet, 'reps' | 'weightKg' | 'rpe' | 'seconds' | 'meters'>;

/** One set as text, e.g. "80 × 5 @8", "12 reps", "45 s", "400 m · 1:32", "40 m · 32 kg". */
export function formatSet(s: SetText, measure: Measure = 'reps'): string {
  let main: string;
  if (measure === 'time') {
    main = formatClock(s.seconds ?? 0);
    if (s.weightKg > 0) main += ` · ${numberFmt.format(s.weightKg)} kg`;
  } else if (measure === 'distance') {
    main = formatDistance(s.meters ?? 0);
    if (s.seconds) main += ` · ${formatClock(s.seconds)}`;
    if (s.weightKg > 0) main += ` · ${numberFmt.format(s.weightKg)} kg`;
  } else {
    main = s.weightKg > 0 ? `${numberFmt.format(s.weightKg)} × ${s.reps}` : `${s.reps} reps`;
  }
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

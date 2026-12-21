import type { CalendarEvent, EventCategory } from '../db/types';
import { dayKey, dayStart } from './days';

/**
 * Category colours, checked with the dataviz palette validator on the dark surface (#111):
 * orange, blue and aqua pass every all-pairs check; training uses the app's lime accent, far
 * lighter than the rest; "otro" is neutral grey. Colour is never the only cue: chips always
 * carry their title and lists name the category.
 */
export const CATEGORY_META: Record<EventCategory, { label: string; color: string }> = {
  entreno: { label: 'Entreno', color: '#c6f432' },
  comida: { label: 'Comida', color: '#e76624' },
  compras: { label: 'Compras', color: '#338ced' },
  personal: { label: 'Personal', color: '#00a888' },
  otro: { label: 'Otro', color: '#8a8a8a' },
};

export const REPEAT_LABELS = {
  none: 'No se repite',
  daily: 'Cada día',
  weekly: 'Cada semana',
  monthly: 'Cada mes',
} as const;

export interface GridDay {
  day: string;
  inMonth: boolean;
}

/** Monday-first weeks covering a month (`month` 0–11), 4 to 6 rows. */
export function monthGrid(year: number, month: number): GridDay[][] {
  const first = new Date(year, month, 1);
  const start = new Date(first);
  start.setDate(1 - ((first.getDay() + 6) % 7));
  const weeks: GridDay[][] = [];
  const d = new Date(start);
  do {
    const week: GridDay[] = [];
    for (let i = 0; i < 7; i++) {
      week.push({ day: dayKey(d.getTime()), inMonth: d.getMonth() === month });
      d.setDate(d.getDate() + 1);
    }
    weeks.push(week);
  } while (d.getMonth() === month);
  return weeks;
}

const parts = (day: string) => day.split('-').map(Number) as [number, number, number];

/** Whether an event (or one of its repetitions) falls on `day`. */
export function occursOn(e: Pick<CalendarEvent, 'date' | 'repeat'>, day: string): boolean {
  if (day === e.date) return true;
  if (!e.repeat || e.repeat === 'none' || day < e.date) return false;
  if (e.repeat === 'daily') return true;
  if (e.repeat === 'weekly') {
    return new Date(dayStart(day)).getDay() === new Date(dayStart(e.date)).getDay();
  }
  // Monthly: same day of the month (months without that day are skipped).
  return parts(day)[2] === parts(e.date)[2];
}

export interface Occurrence {
  event: CalendarEvent;
  day: string;
  done: boolean;
}

/** All-day items first, then by time, then by title. */
const order = (a: Occurrence, b: Occurrence) =>
  (a.event.time ?? '') < (b.event.time ?? '')
    ? -1
    : (a.event.time ?? '') > (b.event.time ?? '')
      ? 1
      : a.event.title.localeCompare(b.event.title, 'es');

/** Occurrences per day for the days given, each list sorted. */
export function occurrencesByDay(
  events: readonly CalendarEvent[],
  days: readonly string[],
): Map<string, Occurrence[]> {
  const out = new Map<string, Occurrence[]>();
  for (const day of days) {
    const list = events
      .filter((e) => occursOn(e, day))
      .map((event) => ({ event, day, done: event.doneDates?.includes(day) ?? false }))
      .sort(order);
    out.set(day, list);
  }
  return out;
}

/** "10:00", "10:00–11:30" or "" for all-day items. */
export function timeRange(e: Pick<CalendarEvent, 'time' | 'endTime'>): string {
  if (!e.time) return '';
  return e.endTime ? `${e.time}–${e.endTime}` : e.time;
}

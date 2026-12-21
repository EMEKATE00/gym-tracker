import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import type { CalendarEvent, Transaction, Workout } from '../db/types';
import { totals, type Totals } from '../lib/money';
import { dayKey, dayStart, shiftDay } from '../lib/days';

/**
 * All calendar items plus the workouts logged and the money totals between `from` and `to`
 * (inclusive days).
 */
export function useCalendarData(from: string, to: string) {
  return useLiveQuery(async () => {
    const [events, workouts, txs] = await Promise.all([
      db.events.toArray() as Promise<CalendarEvent[]>,
      db.workouts
        .where('date')
        .between(dayStart(from), dayStart(shiftDay(to, 1)), true, false)
        .toArray() as Promise<Workout[]>,
      db.transactions.where('day').between(from, to, true, true).toArray() as Promise<
        Transaction[]
      >,
    ]);
    const txByDay = new Map<string, Transaction[]>();
    for (const t of txs) txByDay.set(t.day, [...(txByDay.get(t.day) ?? []), t]);
    const moneyByDay = new Map<string, Totals>([...txByDay].map(([d, l]) => [d, totals(l)]));
    const workoutsByDay = new Map<string, Workout[]>();
    for (const w of workouts.sort((a, b) => a.date - b.date)) {
      const k = dayKey(w.date);
      workoutsByDay.set(k, [...(workoutsByDay.get(k) ?? []), w]);
    }
    return { events, workoutsByDay, moneyByDay };
  }, [from, to]);
}

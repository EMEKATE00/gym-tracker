import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import type { CalendarEvent, Workout } from '../db/types';
import { dayKey, dayStart, shiftDay } from '../lib/days';

/** All calendar items plus the workouts logged between `from` and `to` (inclusive days). */
export function useCalendarData(from: string, to: string) {
  return useLiveQuery(async () => {
    const [events, workouts] = await Promise.all([
      db.events.toArray() as Promise<CalendarEvent[]>,
      db.workouts
        .where('date')
        .between(dayStart(from), dayStart(shiftDay(to, 1)), true, false)
        .toArray() as Promise<Workout[]>,
    ]);
    const workoutsByDay = new Map<string, Workout[]>();
    for (const w of workouts.sort((a, b) => a.date - b.date)) {
      const k = dayKey(w.date);
      workoutsByDay.set(k, [...(workoutsByDay.get(k) ?? []), w]);
    }
    return { events, workoutsByDay };
  }, [from, to]);
}

import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import type {
  BodyLog,
  CalendarEvent,
  JournalEntry,
  MealEntry,
  Transaction,
  Workout,
} from '../db/types';
import { occurrencesByDay } from '../lib/calendar';
import { daySteps, type DayFacts } from '../lib/dayClose';
import { dayStart, shiftDay } from '../lib/days';

/** Everything logged on one day, plus the day-sheet steps. Undefined while loading. */
export function useDayData(day: string) {
  const res = useLiveQuery(async () => {
    const from = dayStart(day);
    const to = dayStart(shiftDay(day, 1));
    const [workouts, foods, transactions, journal, weights, events] = await Promise.all([
      db.workouts.where('date').between(from, to, true, false).sortBy('date') as Promise<Workout[]>,
      db.mealEntries.where('day').equals(day).sortBy('createdAt') as Promise<MealEntry[]>,
      db.transactions.where('day').equals(day).sortBy('createdAt') as Promise<Transaction[]>,
      db.journal.get(day) as Promise<JournalEntry | undefined>,
      db.bodyLogs.where('date').between(from, to, true, false).sortBy('date') as Promise<BodyLog[]>,
      db.events.toArray() as Promise<CalendarEvent[]>,
    ]);
    const setCounts = new Map<number, number>();
    await Promise.all(
      workouts.map(async (w) =>
        setCounts.set(w.id, await db.sets.where('workoutId').equals(w.id).count()),
      ),
    );
    const occurrences = occurrencesByDay(events, [day]).get(day) ?? [];
    return { day, workouts, setCounts, foods, transactions, journal, weights, occurrences };
  }, [day]);
  // Right after switching days the hook still returns the previous day: treat it as loading.
  if (!res || res.day !== day) return undefined;

  const tasks = res.occurrences.filter((o) => o.event.task);
  const facts: DayFacts = {
    workouts: res.workouts.filter((w) => w.finishedAt !== undefined).length,
    activeWorkout: res.workouts.some((w) => w.finishedAt === undefined),
    rest: res.journal?.rest ?? false,
    foods: res.foods.length,
    transactions: res.transactions.length,
    noSpend: res.journal?.noSpend ?? false,
    tasks: tasks.length,
    openTasks: tasks.filter((o) => !o.done).length,
    mood: res.journal?.mood,
    energy: res.journal?.energy,
    sleepHours: res.journal?.sleepHours,
  };
  return { ...res, facts, steps: daySteps(facts) };
}

export type DayData = NonNullable<ReturnType<typeof useDayData>>;

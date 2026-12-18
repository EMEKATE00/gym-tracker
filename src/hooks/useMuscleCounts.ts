import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { muscleSetCounts } from '../lib/muscles';

const DAY_MS = 86_400_000;

/** Effective sets per muscle over the last `days` days (live). */
export function useMuscleCounts(days: number) {
  return useLiveQuery(async () => {
    const since = Date.now() - days * DAY_MS;
    const workouts = await db.workouts.where('date').aboveOrEqual(since).toArray();
    const sets = await db.sets
      .where('workoutId')
      .anyOf(workouts.map((w) => w.id))
      .toArray();
    const exercises = await db.exercises.toArray();
    return muscleSetCounts(sets, workouts, exercises, since);
  }, [days]);
}

import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';

/** Workouts, sets, routines and body logs in one query (home tiles). */
export function useTrainingData() {
  return useLiveQuery(async () => {
    const [workouts, sets, routines, bodyLogs] = await Promise.all([
      db.workouts.toArray(),
      db.sets.toArray(),
      db.routines.orderBy('name').toArray(),
      db.bodyLogs.toArray(),
    ]);
    return { workouts, sets, routines, bodyLogs };
  }, []);
}

export type TrainingData = NonNullable<ReturnType<typeof useTrainingData>>;

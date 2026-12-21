import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import type { Exercise, Goal, Transaction } from '../db/types';

/** Goals plus everything their progress is computed from. */
export function useGoals() {
  return useLiveQuery(async () => {
    const [goals, workouts, sets, bodyLogs, transactions, exercises] = await Promise.all([
      db.goals.toArray() as Promise<Goal[]>,
      db.workouts.toArray(),
      db.sets.toArray(),
      db.bodyLogs.toArray(),
      db.transactions.toArray() as Promise<Transaction[]>,
      db.exercises.toArray() as Promise<Exercise[]>,
    ]);
    return {
      goals: goals.sort((a, b) => a.createdAt - b.createdAt),
      data: { workouts, sets, bodyLogs, transactions },
      exercises: new Map(exercises.map((e) => [e.id, e])),
    };
  }, []);
}

export type GoalsData = NonNullable<ReturnType<typeof useGoals>>;

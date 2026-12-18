import { db } from './db';
import type { Exercise, Workout, WorkoutSet } from './types';
import { lastSessionForExercise, type LastSession } from '../lib/calculations';

/** Previous session (before `workout`) in which the exercise was done. */
export async function fetchLastSession(
  exerciseId: number,
  workout: Pick<Workout, 'id' | 'date'>,
): Promise<LastSession | null> {
  const sets = await db.sets.where('exerciseId').equals(exerciseId).toArray();
  const workoutIds = [...new Set(sets.map((s) => s.workoutId))];
  const workouts = (await db.workouts.bulkGet(workoutIds)).filter(
    (w): w is Workout => w !== undefined,
  );
  return lastSessionForExercise(exerciseId, workout.id, workouts, sets, workout.date);
}

export async function fetchWorkoutSets(workoutId: number) {
  return (await db.sets.where('workoutId').equals(workoutId).sortBy('order')) as WorkoutSet[];
}

export async function fetchExerciseMap() {
  const all = (await db.exercises.toArray()) as Exercise[];
  return new Map(all.map((e) => [e.id, e]));
}

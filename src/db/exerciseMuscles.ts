import type { Exercise } from './types';
import { seedMusclesFor } from './seed';
import { defaultMusclesForGroup, type MuscleTargets } from '../lib/muscles';

/**
 * Muscles for an exercise that predates them (v1 data or an old backup):
 * the seed definition if it is a built-in exercise, otherwise the group default.
 */
export function musclesForExercise(e: Pick<Exercise, 'name' | 'muscleGroup'>): MuscleTargets {
  return seedMusclesFor(e.name) ?? defaultMusclesForGroup(e.muscleGroup);
}

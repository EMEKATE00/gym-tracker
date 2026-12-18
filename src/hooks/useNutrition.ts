import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { NUTRITION_KEY, resolveTargets, type NutritionSettings } from '../lib/nutrition';

/** Saved nutrition settings and the resulting daily targets (null = not set up). */
export function useNutrition() {
  // Wrapped in an object: useLiveQuery returns undefined while loading.
  const result = useLiveQuery(async () => ({ row: await db.settings.get(NUTRITION_KEY) }), []);
  const settings = result?.row?.value as NutritionSettings | undefined;
  return { settings, targets: resolveTargets(settings), loaded: result !== undefined };
}

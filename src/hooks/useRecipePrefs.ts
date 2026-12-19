import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import type { RecipeCustomizations } from '../data/recipes';

export interface RecipeRating {
  /** 1–5 */
  stars: number;
  note?: string;
}
export type RecipeRatings = Record<string, RecipeRating>;

export const RATINGS_KEY = 'recipeRatings';
export const CUSTOM_KEY = 'recipeCustom';

const asRecord = <T>(v: unknown): Record<string, T> =>
  v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, T>) : {};

/** Your ratings, notes and recipe changes (empty while loading). */
export function useRecipePrefs() {
  const rows = useLiveQuery(async () => {
    const [ratings, custom] = await Promise.all([
      db.settings.get(RATINGS_KEY),
      db.settings.get(CUSTOM_KEY),
    ]);
    return { ratings: ratings?.value, custom: custom?.value };
  }, []);
  return {
    loaded: rows !== undefined,
    ratings: asRecord<RecipeRating>(rows?.ratings),
    custom: asRecord<RecipeCustomizations[string]>(rows?.custom) as RecipeCustomizations,
  };
}

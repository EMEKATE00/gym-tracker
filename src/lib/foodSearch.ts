import type { Food, Macros, MealEntry } from '../db/types';
import { BASE_FOODS, type BaseFood } from '../data/foods';
import { RECIPES, recipePer100, servingGrams, type Recipe } from '../data/recipes';
import { matchesQuery } from './days';
import type { OffProduct } from './openFoodFacts';

/** Anything that can be logged: a built-in food, one of yours, a product or a recipe. */
export interface FoodChoice {
  ref: string;
  name: string;
  brand?: string;
  per100: Macros;
  servingG?: number;
  servingLabel?: string;
  /** Source shown as a small tag. */
  tag?: string;
}

const macros = ({ kcal, protein, carbs, fat }: Macros): Macros => ({ kcal, protein, carbs, fat });

export const choiceFromBase = (f: BaseFood): FoodChoice => ({
  ref: `base:${f.key}`,
  name: f.name,
  per100: macros(f),
  servingG: f.servingG,
  servingLabel: f.servingLabel,
});

export const choiceFromFood = (f: Food): FoodChoice => ({
  ref: `food:${f.id}`,
  name: f.name,
  brand: f.brand,
  per100: macros(f),
  servingG: f.servingG,
  servingLabel: f.servingG ? '1 ración' : undefined,
  tag: f.source === 'off' ? 'Producto' : 'Mío',
});

export const choiceFromOff = (p: OffProduct): FoodChoice => ({
  ref: `off:${p.barcode}`,
  name: p.name,
  brand: p.brand,
  per100: macros(p),
  servingG: p.servingG,
  servingLabel: p.servingG ? '1 ración' : undefined,
  tag: 'Open Food Facts',
});

export const choiceFromRecipe = (r: Recipe): FoodChoice => ({
  ref: `recipe:${r.key}`,
  name: r.name,
  per100: recipePer100(r),
  servingG: Math.round(servingGrams(r)),
  servingLabel: '1 ración',
  tag: 'Receta',
});

/** Snapshot of a logged entry, so "recents" work even if the source changes or goes away. */
export const choiceFromEntry = (e: MealEntry): FoodChoice => ({
  ref: e.ref ?? `entry:${e.name}`,
  name: e.name,
  brand: e.brand,
  per100: e.per100,
  servingG: e.servingG,
  servingLabel: e.servingG ? '1 ración' : undefined,
});

/** Most recently logged distinct foods, newest first, with the last amount used. */
export function recentChoices(
  entries: readonly MealEntry[],
  limit = 15,
): (FoodChoice & { lastGrams: number })[] {
  const seen = new Set<string>();
  const out: (FoodChoice & { lastGrams: number })[] = [];
  for (const e of [...entries].sort((a, b) => b.createdAt - a.createdAt)) {
    const c = choiceFromEntry(e);
    if (seen.has(c.ref)) continue;
    seen.add(c.ref);
    out.push({ ...c, lastGrams: e.grams });
    if (out.length >= limit) break;
  }
  return out;
}

/** Searches your foods, the recipes and the built-in database (in that order). */
export function searchLocal(query: string, myFoods: readonly Food[], limit = 40): FoodChoice[] {
  if (!query.trim()) return [];
  const mine = myFoods
    .filter((f) => matchesQuery(`${f.name} ${f.brand ?? ''}`, query))
    .map(choiceFromFood);
  const recipes = RECIPES.filter((r) => matchesQuery(r.name, query)).map(choiceFromRecipe);
  const base = BASE_FOODS.filter((f) => matchesQuery(f.name, query))
    // Names that start with the query first ("Arroz…" before "Leche de arroz").
    .sort(
      (a, b) =>
        Number(!matchesQuery(a.name.split(' ')[0]!, query.split(' ')[0]!)) -
        Number(!matchesQuery(b.name.split(' ')[0]!, query.split(' ')[0]!)),
    )
    .map(choiceFromBase);
  return [...mine, ...base, ...recipes].slice(0, limit);
}

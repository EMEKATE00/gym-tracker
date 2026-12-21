import type { Macros, MealEntry } from '../db/types';

export const ZERO: Macros = { kcal: 0, protein: 0, carbs: 0, fat: 0 };

/** Macros of `grams` of a food whose values are per 100 g. */
export function macrosFor(per100: Macros, grams: number): Macros {
  const f = grams / 100;
  return {
    kcal: per100.kcal * f,
    protein: per100.protein * f,
    carbs: per100.carbs * f,
    fat: per100.fat * f,
  };
}

export function addMacros(a: Macros, b: Macros): Macros {
  return {
    kcal: a.kcal + b.kcal,
    protein: a.protein + b.protein,
    carbs: a.carbs + b.carbs,
    fat: a.fat + b.fat,
  };
}

export function sumMacros(items: readonly Macros[]): Macros {
  return items.reduce(addMacros, ZERO);
}

export const entryMacros = (e: Pick<MealEntry, 'per100' | 'grams'>) => macrosFor(e.per100, e.grams);

export function totalOf(entries: readonly Pick<MealEntry, 'per100' | 'grams'>[]): Macros {
  return sumMacros(entries.map(entryMacros));
}

/** target − eaten, never below zero. */
export function remaining(target: Macros, eaten: Macros): Macros {
  return {
    kcal: Math.max(0, target.kcal - eaten.kcal),
    protein: Math.max(0, target.protein - eaten.protein),
    carbs: Math.max(0, target.carbs - eaten.carbs),
    fat: Math.max(0, target.fat - eaten.fat),
  };
}

// ---- Targets ----

export const ACTIVITY_LEVELS = {
  sedentario: { factor: 1.2, label: 'Sedentario', hint: 'Trabajo sentado, poco movimiento' },
  ligero: { factor: 1.375, label: 'Ligero', hint: 'Entrenas 1–3 días por semana' },
  moderado: { factor: 1.55, label: 'Moderado', hint: 'Entrenas 3–5 días por semana' },
  alto: { factor: 1.725, label: 'Alto', hint: 'Entrenas 6–7 días o trabajo físico' },
  muyAlto: { factor: 1.9, label: 'Muy alto', hint: 'Doble sesión o trabajo muy físico' },
} as const;
export type ActivityLevel = keyof typeof ACTIVITY_LEVELS;

export const GOALS = {
  perder: { kcalFactor: 0.8, proteinPerKg: 2.2, label: 'Perder grasa', hint: '−20% de calorías' },
  mantener: {
    kcalFactor: 1,
    proteinPerKg: 1.8,
    label: 'Mantener',
    hint: 'Mismas calorías que gastas',
  },
  ganar: { kcalFactor: 1.1, proteinPerKg: 2, label: 'Ganar músculo', hint: '+10% de calorías' },
} as const;
export type Goal = keyof typeof GOALS;

export interface NutritionProfile {
  sex: 'hombre' | 'mujer';
  age: number;
  heightCm: number;
  weightKg: number;
  activity: ActivityLevel;
  goal: Goal;
}

/** Basal metabolic rate, Mifflin–St Jeor. */
export function bmr(p: Pick<NutritionProfile, 'sex' | 'age' | 'heightCm' | 'weightKg'>): number {
  return 10 * p.weightKg + 6.25 * p.heightCm - 5 * p.age + (p.sex === 'hombre' ? 5 : -161);
}

/** Total daily energy expenditure. */
export const tdee = (p: NutritionProfile) => bmr(p) * ACTIVITY_LEVELS[p.activity].factor;

/** Fraction of calories from fat. */
export const FAT_SHARE = 0.25;

/**
 * Daily targets: calories from TDEE and goal (rounded to 10), protein per kg
 * of body weight, 25% of calories from fat and the rest from carbohydrates.
 */
export function computeTargets(p: NutritionProfile): Macros {
  const goal = GOALS[p.goal];
  const kcal = Math.round((tdee(p) * goal.kcalFactor) / 10) * 10;
  const protein = Math.round(p.weightKg * goal.proteinPerKg);
  const fat = Math.round((kcal * FAT_SHARE) / 9);
  const carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));
  return { kcal, protein, carbs, fat };
}

/** kcal implied by the macros (4/4/9), to check manual targets. */
export const kcalFromMacros = (m: Omit<Macros, 'kcal'>) => m.protein * 4 + m.carbs * 4 + m.fat * 9;

// ---- Recipe suggestions ----

export interface Suggestible {
  key: string;
  perServing: Macros;
  meals: readonly string[];
}

/**
 * Ranks recipes for what is left of the day: they should fit the remaining
 * calories, and the more protein per kcal the better when protein is still
 * missing. Recipes for the given meal come first.
 */
export function suggestRecipes<T extends Suggestible>(
  recipes: readonly T[],
  left: Macros,
  meal?: string,
  limit = 3,
): T[] {
  const proteinNeed = left.kcal > 0 ? Math.min(1, (left.protein * 4) / left.kcal) : 0;
  const scored = recipes
    .filter((r) => r.perServing.kcal <= Math.max(left.kcal * 1.1, 150))
    .map((r) => {
      const proteinShare = (r.perServing.protein * 4) / Math.max(1, r.perServing.kcal);
      // Use the remaining calories well, but don't need to fill them exactly.
      const fit = 1 - Math.abs(left.kcal * 0.6 - r.perServing.kcal) / Math.max(left.kcal, 300);
      const score =
        fit + proteinShare * (1 + 2 * proteinNeed) + (meal && r.meals.includes(meal) ? 1 : 0);
      return { r, score };
    })
    .sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((s) => s.r);
}

/** Meal that fits the time of day. */
export function mealForHour(hour: number): 'desayuno' | 'comida' | 'merienda' | 'cena' {
  if (hour < 11) return 'desayuno';
  if (hour < 16) return 'comida';
  if (hour < 20) return 'merienda';
  return 'cena';
}

// ---- Settings ----

export const NUTRITION_KEY = 'nutrition';

export interface NutritionSettings {
  mode: 'auto' | 'manual';
  profile?: NutritionProfile;
  manual?: Macros;
}

const isPositive = (n: unknown): n is number =>
  typeof n === 'number' && Number.isFinite(n) && n > 0;

/** Daily targets from the saved settings, or null if not configured (or invalid). */
export function resolveTargets(s: NutritionSettings | undefined): Macros | null {
  if (!s) return null;
  if (s.mode === 'manual') {
    const m = s.manual;
    return m && isPositive(m.kcal) ? m : null;
  }
  const p = s.profile;
  if (!p || !isPositive(p.age) || !isPositive(p.heightCm) || !isPositive(p.weightKg)) return null;
  if (!(p.activity in ACTIVITY_LEVELS) || !(p.goal in GOALS)) return null;
  return computeTargets(p);
}

/** Macro colours, validated as a set (incl. colour-blind checks) on the dark surface. */
export const MACRO_COLORS = { protein: '#338ced', carbs: '#e76624', fat: '#00a888' } as const;

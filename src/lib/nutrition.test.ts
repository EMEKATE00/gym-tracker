import { describe, expect, it } from 'vitest';
import {
  bmr,
  computeTargets,
  kcalFromMacros,
  macrosFor,
  mealForHour,
  remaining,
  suggestRecipes,
  totalOf,
} from './nutrition';
import { parseOffProduct } from './openFoodFacts';
import { BASE_FOODS, FOOD_CATEGORIES } from '../data/foods';
import {
  applyCustomization,
  RECIPES,
  recipesWithMacros,
  recipeCost,
  recipePer100,
  recipePerServing,
  roundGrams,
  scaleIngredients,
  servingGrams,
} from '../data/recipes';

describe('macros', () => {
  it('scales per-100 g values', () => {
    expect(macrosFor({ kcal: 110, protein: 23, carbs: 0, fat: 1.5 }, 150)).toEqual({
      kcal: 165,
      protein: 34.5,
      carbs: 0,
      fat: 2.25,
    });
  });
  it('totals entries and clamps what is left', () => {
    const per100 = { kcal: 100, protein: 10, carbs: 10, fat: 2 };
    const total = totalOf([
      { per100, grams: 50 },
      { per100, grams: 250 },
    ]);
    expect(total).toEqual({ kcal: 300, protein: 30, carbs: 30, fat: 6 });
    expect(remaining({ kcal: 2000, protein: 20, carbs: 200, fat: 60 }, total)).toEqual({
      kcal: 1700,
      protein: 0,
      carbs: 170,
      fat: 54,
    });
  });
});

describe('targets', () => {
  const profile = {
    sex: 'hombre' as const,
    age: 30,
    heightCm: 180,
    weightKg: 80,
    activity: 'moderado' as const,
    goal: 'mantener' as const,
  };
  it('uses Mifflin–St Jeor', () => {
    expect(bmr(profile)).toBe(1780);
    expect(bmr({ ...profile, sex: 'mujer' })).toBe(1614);
  });
  it('derives calories and macros from the goal', () => {
    const t = computeTargets(profile); // 1780 × 1.55 = 2759 → 2760
    expect(t).toEqual({ kcal: 2760, protein: 144, carbs: 373, fat: 77 });
    expect(Math.abs(kcalFromMacros(t) - t.kcal)).toBeLessThan(10);
    expect(computeTargets({ ...profile, goal: 'perder' }).kcal).toBe(2210);
    expect(computeTargets({ ...profile, goal: 'perder' }).protein).toBe(176);
  });
});

describe('food database', () => {
  it('has unique keys and sane values', () => {
    expect(BASE_FOODS.length).toBeGreaterThan(120);
    expect(new Set(BASE_FOODS.map((f) => f.key)).size).toBe(BASE_FOODS.length);
    for (const f of BASE_FOODS) {
      expect(FOOD_CATEGORIES).toContain(f.category);
      // Energy should roughly match the macros (4/4/9 kcal per gram); alcohol is the exception.
      if (!['Cerveza', 'Vino tinto'].includes(f.name)) {
        expect(Math.abs(kcalFromMacros(f) - f.kcal), f.name).toBeLessThan(
          Math.max(25, f.kcal * 0.2),
        );
      }
      expect(f.protein + f.carbs + f.fat, f.name).toBeLessThanOrEqual(101);
    }
  });
});

describe('recipes', () => {
  it('reference existing foods and have sensible servings', () => {
    expect(new Set(RECIPES.map((r) => r.key)).size).toBe(RECIPES.length);
    for (const r of RECIPES) {
      const m = recipePerServing(r); // throws on unknown ingredients
      expect(m.kcal, r.name).toBeGreaterThan(150);
      expect(m.kcal, r.name).toBeLessThan(1000);
      const per100 = recipePer100(r);
      expect(per100.kcal * (servingGrams(r) / 100)).toBeCloseTo(m.kcal);
      // Every ingredient has a price, and a serving costs something plausible.
      const cost = recipeCost(r);
      expect(cost, `${r.name}: missing price`).not.toBeNull();
      expect(cost!, r.name).toBeGreaterThan(0.2);
      expect(cost!, r.name).toBeLessThan(6);
    }
    expect(RECIPES.length).toBeGreaterThanOrEqual(50);
  });

  it('scales ingredients per person with kitchen rounding', () => {
    const r = RECIPES.find((x) => x.key === 'lentejas-guisadas')!; // 4 servings
    expect(scaleIngredients(r, 1)[0]).toEqual(['Lentejas (secas)', 75]);
    expect(scaleIngredients(r, 2)[0]).toEqual(['Lentejas (secas)', 150]);
    expect(scaleIngredients(r, 1).find(([n]) => n === 'Aceite de oliva')![1]).toBe(5);
    expect([3.4, 47, 212, 0.2].map(roundGrams)).toEqual([3, 45, 210, 1]);
  });

  it('suggests recipes that fit what is left, favouring protein and the meal', () => {
    const recipes = [
      {
        key: 'big',
        meals: ['comida'],
        perServing: { kcal: 900, protein: 30, carbs: 100, fat: 40 },
      },
      { key: 'lean', meals: ['cena'], perServing: { kcal: 400, protein: 45, carbs: 30, fat: 8 } },
      { key: 'sweet', meals: ['cena'], perServing: { kcal: 400, protein: 8, carbs: 70, fat: 10 } },
    ];
    const left = { kcal: 600, protein: 50, carbs: 50, fat: 20 };
    expect(suggestRecipes(recipes, left, 'cena', 3).map((r) => r.key)).toEqual(['lean', 'sweet']);
    expect(suggestRecipes(recipes, { ...left, kcal: 2000 }, 'comida', 1)[0]!.key).toBe('big');
  });

  it('maps the time of day to a meal', () => {
    expect([8, 14, 18, 22].map(mealForHour)).toEqual(['desayuno', 'comida', 'merienda', 'cena']);
  });
});

describe('parseOffProduct', () => {
  it('normalises a product', () => {
    expect(
      parseOffProduct({
        code: '8480000160072',
        product_name: 'Gazpacho',
        brands: 'Hacendado,Mercadona',
        nutriments: {
          'energy-kcal_100g': 26,
          proteins_100g: 0.8,
          carbohydrates_100g: 5.1,
          fat_100g: 0.1,
        },
        serving_quantity: 250,
      }),
    ).toEqual({
      barcode: '8480000160072',
      name: 'Gazpacho',
      brand: 'Hacendado',
      kcal: 26,
      protein: 0.8,
      carbs: 5.1,
      fat: 0.1,
      servingG: 250,
    });
  });
  it('handles search hits: brand lists with language prefix, Spanish name, kJ only', () => {
    expect(
      parseOffProduct({
        code: '1',
        product_name: 'Greek yogurt',
        product_name_es: 'Yogur griego',
        brands: ['xx:danone'],
        nutriments: { 'energy-kj_100g': 418.4, proteins_100g: '4.5' },
      }),
    ).toMatchObject({ name: 'Yogur griego', brand: 'Danone', kcal: 100, protein: 4.5, carbs: 0 });
  });
  it('rejects products without name or energy', () => {
    expect(parseOffProduct({ code: '1', product_name: 'X', nutriments: {} })).toBeNull();
    expect(parseOffProduct({ code: '1', nutriments: { 'energy-kcal_100g': 10 } })).toBeNull();
    expect(parseOffProduct(null)).toBeNull();
  });
});

describe('your version of a recipe', () => {
  it('applies valid changes and recalculates macros and cost', () => {
    const r = RECIPES.find((x) => x.key === 'bol-pollo-arroz-brocoli')!;
    const lessOil = r.ingredients.map(([n, g]): [string, number] =>
      n === 'Aceite de oliva' ? [n, 2] : [n, g],
    );
    const custom = { [r.key]: lessOil };
    const mine = applyCustomization(r, custom);
    expect(mine).not.toBe(r);
    const oil = BASE_FOODS.find((f) => f.name === 'Aceite de oliva')!.kcal;
    expect(recipePerServing(mine).kcal).toBeCloseTo(recipePerServing(r).kcal - (8 * oil) / 100, 5);
    const card = recipesWithMacros(custom).find((x) => x.key === r.key)!;
    expect(card.customized).toBe(true);
    expect(card.cost!).toBeLessThan(recipeCost(r)!);
    expect(recipesWithMacros().find((x) => x.key === r.key)!.customized).toBe(false);
  });
  it('ignores empty or broken changes', () => {
    const r = RECIPES[0]!;
    expect(applyCustomization(r, { [r.key]: [] })).toBe(r);
    expect(applyCustomization(r, { [r.key]: [['No existe', 10]] })).toBe(r);
    expect(applyCustomization(r, undefined)).toBe(r);
  });
});

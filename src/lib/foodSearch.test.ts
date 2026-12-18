import { describe, expect, it } from 'vitest';
import type { Food, MealEntry } from '../db/types';
import { recentChoices, searchLocal } from './foodSearch';
import { resolveTargets } from './nutrition';

const per100 = { kcal: 100, protein: 10, carbs: 10, fat: 2 };
const entry = (
  id: number,
  name: string,
  ref: string | undefined,
  createdAt: number,
): MealEntry => ({
  id,
  day: '2026-12-18',
  meal: 'comida',
  name,
  ref,
  grams: id * 10,
  per100,
  createdAt,
});

describe('food search', () => {
  it('lists recent foods once, newest first, with the last amount', () => {
    const recents = recentChoices([
      entry(1, 'Arroz', 'base:arroz', 1),
      entry(2, 'Pollo', 'base:pollo', 2),
      entry(3, 'Arroz', 'base:arroz', 3),
      entry(4, 'Tarta', undefined, 0),
    ]);
    expect(recents.map((r) => [r.name, r.lastGrams])).toEqual([
      ['Arroz', 30],
      ['Pollo', 20],
      ['Tarta', 40],
    ]);
  });

  it('finds your foods first, then the database, ignoring accents', () => {
    const mine: Food[] = [
      { id: 7, name: 'Plátano de Canarias', source: 'custom', createdAt: 1, ...per100 },
    ];
    const results = searchLocal('platano', mine);
    expect(results[0]).toMatchObject({ ref: 'food:7', tag: 'Mío' });
    expect(results.some((r) => r.name === 'Plátano')).toBe(true);
    expect(searchLocal('arroz', [])[0]!.name.startsWith('Arroz')).toBe(true);
    expect(searchLocal('  ', mine)).toEqual([]);
  });
});

describe('resolveTargets', () => {
  const profile = {
    sex: 'mujer' as const,
    age: 28,
    heightCm: 165,
    weightKg: 60,
    activity: 'ligero' as const,
    goal: 'perder' as const,
  };
  it('uses the profile or the manual values depending on the mode', () => {
    expect(resolveTargets(undefined)).toBeNull();
    expect(resolveTargets({ mode: 'auto', profile })?.protein).toBe(132);
    const manual = { kcal: 1800, protein: 120, carbs: 200, fat: 55 };
    expect(resolveTargets({ mode: 'manual', profile, manual })).toEqual(manual);
    expect(resolveTargets({ mode: 'manual', profile })).toBeNull();
    expect(resolveTargets({ mode: 'auto', profile: { ...profile, age: 0 } })).toBeNull();
  });
});

import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { Meal } from '../db/types';
import { CHEAP_MAX_EUR, recipesWithMacros } from '../data/recipes';
import { formatEur, formatInt, plural } from '../lib/format';
import BackLink from '../components/BackLink';
import { PageHeader, Segmented } from '../components/ui';
import { ChevronRightIcon } from '../components/icons';

type MealFilter = 'todas' | Meal;
const MEAL_FILTERS: { value: MealFilter; label: string }[] = [
  { value: 'todas', label: 'Todas' },
  { value: 'desayuno', label: 'Desayuno' },
  { value: 'comida', label: 'Comida' },
  { value: 'cena', label: 'Cena' },
  { value: 'snacks', label: 'Snacks' },
];

type Recipe = ReturnType<typeof recipesWithMacros>[number];
const TOGGLES = [
  { key: 'barata', label: 'Baratas', test: (r: Recipe) => (r.cost ?? Infinity) <= CHEAP_MAX_EUR },
  { key: 'proteina', label: 'Proteicas', test: (r: Recipe) => r.perServing.protein >= 30 },
  { key: 'rapida', label: 'Rápidas', test: (r: Recipe) => r.minutes <= 15 },
  { key: 'veg', label: 'Vegetarianas', test: (r: Recipe) => r.tags.includes('Vegetariana') },
  {
    key: 'batch',
    label: 'Para varios días',
    test: (r: Recipe) => r.tags.includes('Para varios días'),
  },
] as const;
type Toggle = (typeof TOGGLES)[number]['key'];

export default function RecipesPage() {
  const [meal, setMeal] = useState<MealFilter>('todas');
  const [on, setOn] = useState<Set<Toggle>>(new Set());
  const toggle = (k: Toggle) =>
    setOn((s) => {
      const next = new Set(s);
      if (next.has(k)) next.delete(k);
      else next.add(k);
      return next;
    });

  const recipes = recipesWithMacros()
    .filter(
      (r) =>
        // "Snacks" also includes afternoon snacks.
        (meal === 'todas' ||
          r.meals.includes(meal) ||
          (meal === 'snacks' && r.meals.includes('merienda'))) &&
        TOGGLES.every((t) => !on.has(t.key) || t.test(r)),
    )
    // Cheapest first when looking for cheap recipes.
    .sort((a, b) => (on.has('barata') ? (a.cost ?? 0) - (b.cost ?? 0) : 0));

  return (
    <>
      <BackLink to="/dieta" label="Dieta" />
      <PageHeader title="Recetas fit" />
      <div className="mb-3">
        <Segmented value={meal} onChange={setMeal} options={MEAL_FILTERS} />
      </div>
      <div className="-mx-4 mb-3 flex gap-2 overflow-x-auto px-4 pb-1">
        {TOGGLES.map((t) => (
          <button
            key={t.key}
            type="button"
            aria-pressed={on.has(t.key)}
            onClick={() => toggle(t.key)}
            className={`min-h-11 shrink-0 rounded-full px-4 text-sm ${
              on.has(t.key)
                ? 'bg-accent font-semibold text-neutral-950'
                : 'bg-surface-2 text-neutral-300'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <p className="mb-3 text-sm text-neutral-400" aria-live="polite">
        {plural(recipes.length, 'receta')}
      </p>
      <ul className="flex flex-col gap-2">
        {recipes.map((r) => (
          <li key={r.key}>
            <Link
              to={`/dieta/recetas/${r.key}`}
              className="flex min-h-16 items-center gap-3 rounded-2xl bg-surface px-4 py-3 active:bg-surface-2"
            >
              <span className="min-w-0 flex-1">
                <span className="block font-medium">{r.name}</span>
                <span className="block text-sm text-neutral-400 tabular-nums">
                  {formatInt(r.perServing.kcal)} kcal · {formatInt(r.perServing.protein)} g proteína
                  · {r.minutes} min
                </span>
                {r.cost !== null && (
                  <span className="mt-0.5 block text-sm text-neutral-300 tabular-nums">
                    ≈ {formatEur(r.cost)} por persona
                  </span>
                )}
              </span>
              <ChevronRightIcon className="size-5 shrink-0 text-neutral-500" />
            </Link>
          </li>
        ))}
      </ul>
      {recipes.length === 0 && (
        <p className="py-8 text-center text-neutral-400">
          Ninguna receta cumple todos los filtros.
        </p>
      )}
      <p className="mt-6 text-xs text-neutral-500">
        Precios estimados con supermercados en España (marca blanca); cambian según tienda y
        temporada.
      </p>
    </>
  );
}

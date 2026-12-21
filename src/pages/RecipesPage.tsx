import SectionHeader from '../components/SectionHeader';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { Meal } from '../db/types';
import { CHEAP_MAX_EUR, recipesWithMacros, type RecipeCard } from '../data/recipes';
import { useRecipePrefs, type RecipeRatings } from '../hooks/useRecipePrefs';
import { StarsDisplay } from '../components/diet/Stars';
import { formatEur, formatInt, plural } from '../lib/format';
import { Segmented } from '../components/ui';
import { ChevronRightIcon } from '../components/icons';

type MealFilter = 'todas' | Meal;
const MEAL_FILTERS: { value: MealFilter; label: string }[] = [
  { value: 'todas', label: 'Todas' },
  { value: 'desayuno', label: 'Desayuno' },
  { value: 'comida', label: 'Comida' },
  { value: 'cena', label: 'Cena' },
  { value: 'snacks', label: 'Snacks' },
];

type Recipe = RecipeCard;
const TOGGLES = [
  {
    key: 'fav',
    label: 'Favoritas',
    test: (r: Recipe, ratings: RecipeRatings) => (ratings[r.key]?.stars ?? 0) >= 4,
  },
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

type Sort = 'normal' | 'rating' | 'price' | 'protein';
const SORTS: { value: Sort; label: string }[] = [
  { value: 'normal', label: 'Todas' },
  { value: 'rating', label: 'Valoradas' },
  { value: 'price', label: 'Precio' },
  { value: 'protein', label: 'Proteína' },
];

export default function RecipesPage() {
  const { ratings, custom } = useRecipePrefs();
  const [sort, setSort] = useState<Sort>('normal');
  const [meal, setMeal] = useState<MealFilter>('todas');
  const [on, setOn] = useState<Set<Toggle>>(new Set());
  const toggle = (k: Toggle) =>
    setOn((s) => {
      const next = new Set(s);
      if (next.has(k)) next.delete(k);
      else next.add(k);
      return next;
    });

  const stars = (r: Recipe) => ratings[r.key]?.stars ?? 0;
  const recipes = recipesWithMacros(custom)
    .filter(
      (r) =>
        // "Snacks" also includes afternoon snacks.
        (meal === 'todas' ||
          r.meals.includes(meal) ||
          (meal === 'snacks' && r.meals.includes('merienda'))) &&
        TOGGLES.every((t) => !on.has(t.key) || t.test(r, ratings)),
    )
    .sort((a, b) => {
      if (sort === 'rating') return stars(b) - stars(a);
      if (sort === 'protein') return b.perServing.protein - a.perServing.protein;
      // Cheapest first when sorting by price or looking for cheap recipes.
      if (sort === 'price' || on.has('barata')) return (a.cost ?? 0) - (b.cost ?? 0);
      return 0;
    });

  return (
    <>
      <SectionHeader section="dieta" />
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
            className={`label min-h-10 shrink-0 rounded-sm border px-3 ${
              on.has(t.key)
                ? 'border-accent bg-accent text-ink'
                : 'border-line-strong text-neutral-400'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div className="mb-3 flex items-center justify-between gap-2">
        <p className="label text-neutral-500" aria-live="polite">
          {plural(recipes.length, 'receta')}
        </p>
        <label className="label flex items-center gap-2 text-neutral-500">
          Ordenar
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as Sort)}
            className="min-h-10 rounded-sm border border-line-strong bg-black/40 px-2 font-mono text-base text-neutral-100 uppercase"
          >
            {SORTS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label === 'Todas' ? 'Por defecto' : s.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <ul className="panel flex flex-col divide-y divide-line">
        {recipes.map((r) => (
          <li key={r.key}>
            <Link
              to={`/dieta/recetas/${r.key}`}
              className="flex min-h-16 items-center gap-3 px-4 py-3 active:bg-surface-2"
            >
              <span className="min-w-0 flex-1">
                <span className="font-cond block text-lg leading-tight font-bold">{r.name}</span>
                {(stars(r) > 0 || r.customized) && (
                  <span className="label mt-1 flex items-center gap-2 text-neutral-400">
                    {stars(r) > 0 && <StarsDisplay stars={stars(r)} />}
                    {r.customized && <span>Tu versión</span>}
                  </span>
                )}
                <span className="label mt-1.5 flex flex-wrap gap-x-3 text-neutral-500">
                  <span>{formatInt(r.perServing.kcal)} kcal</span>
                  <span>{formatInt(r.perServing.protein)} g prot.</span>
                  <span>{r.minutes} min</span>
                  {r.cost !== null && (
                    <span className="text-neutral-300">≈ {formatEur(r.cost)}/pers.</span>
                  )}
                </span>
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
      <p className="label mt-8 text-neutral-600">
        Precios estimados con supermercados en España (marca blanca); cambian según tienda y
        temporada.
      </p>
    </>
  );
}

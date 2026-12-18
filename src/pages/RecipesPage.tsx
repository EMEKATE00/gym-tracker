import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { Meal } from '../db/types';
import { recipesWithMacros } from '../data/recipes';
import { formatInt } from '../lib/format';
import BackLink from '../components/BackLink';
import { PageHeader, Segmented } from '../components/ui';
import { ChevronRightIcon } from '../components/icons';

type Filter = 'todas' | Exclude<Meal, 'snacks'>;
const FILTERS: { value: Filter; label: string }[] = [
  { value: 'todas', label: 'Todas' },
  { value: 'desayuno', label: 'Desayuno' },
  { value: 'comida', label: 'Comida' },
  { value: 'merienda', label: 'Merienda' },
  { value: 'cena', label: 'Cena' },
];

export default function RecipesPage() {
  const [filter, setFilter] = useState<Filter>('todas');
  const recipes = recipesWithMacros().filter((r) => filter === 'todas' || r.meals.includes(filter));

  return (
    <>
      <BackLink to="/dieta" label="Dieta" />
      <PageHeader title="Recetas fit" />
      <div className="mb-4">
        <Segmented value={filter} onChange={setFilter} options={FILTERS} />
      </div>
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
                <span className="mt-1 block text-xs text-neutral-500">{r.tags.join(' · ')}</span>
              </span>
              <ChevronRightIcon className="size-5 shrink-0 text-neutral-500" />
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

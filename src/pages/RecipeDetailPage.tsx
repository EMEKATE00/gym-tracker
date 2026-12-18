import { useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { repo } from '../db/repo';
import { findRecipe, recipePerServing } from '../data/recipes';
import { dayKey } from '../lib/days';
import { formatInt, formatNumber, plural } from '../lib/format';
import { choiceFromRecipe } from '../lib/foodSearch';
import { mealForHour } from '../lib/nutrition';
import BackLink from '../components/BackLink';
import Modal from '../components/Modal';
import QuantityForm from '../components/diet/QuantityForm';
import { Button, Card, PageHeader, SectionTitle } from '../components/ui';

export default function RecipeDetailPage() {
  const { key = '' } = useParams();
  const navigate = useNavigate();
  const recipe = findRecipe(key);
  const [adding, setAdding] = useState(false);
  if (!recipe) return <Navigate to="/dieta/recetas" replace />;

  const m = recipePerServing(recipe);
  const choice = choiceFromRecipe(recipe);

  return (
    <>
      <BackLink to="/dieta/recetas" label="Recetas" />
      <PageHeader title={recipe.name} />
      <p className="-mt-2 mb-4 text-sm text-neutral-400">
        {recipe.minutes} min · {plural(recipe.servings, 'ración', 'raciones')} ·{' '}
        {recipe.tags.join(' · ')}
      </p>

      <Card className="mb-4">
        <p className="mb-2 text-sm text-neutral-400">Por ración</p>
        <dl className="grid grid-cols-4 gap-2 text-center">
          {(
            [
              ['kcal', formatInt(m.kcal)],
              ['Proteína', `${formatInt(m.protein)} g`],
              ['Carbos', `${formatInt(m.carbs)} g`],
              ['Grasa', `${formatInt(m.fat)} g`],
            ] as const
          ).map(([label, v]) => (
            <div key={label}>
              <dd className="text-lg font-semibold tabular-nums">{v}</dd>
              <dt className="text-xs text-neutral-400">{label}</dt>
            </div>
          ))}
        </dl>
      </Card>

      <Button variant="primary" className="mb-6 w-full" onClick={() => setAdding(true)}>
        Añadir a hoy
      </Button>

      <SectionTitle>
        Ingredientes{recipe.servings > 1 ? ` (${recipe.servings} raciones)` : ''}
      </SectionTitle>
      <ul className="mb-6 divide-y divide-neutral-800 rounded-2xl bg-surface px-4">
        {recipe.ingredients.map(([name, grams]) => (
          <li key={name} className="flex min-h-11 items-center justify-between gap-3 py-2">
            <span>{name}</span>
            <span className="shrink-0 text-neutral-400 tabular-nums">{formatNumber(grams)} g</span>
          </li>
        ))}
      </ul>

      <SectionTitle>Preparación</SectionTitle>
      <ol className="mb-4 flex flex-col gap-3">
        {recipe.steps.map((s, i) => (
          <li key={i} className="flex gap-3">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-surface-2 text-sm font-semibold">
              {i + 1}
            </span>
            <p className="pt-0.5">{s}</p>
          </li>
        ))}
      </ol>
      <p className="text-xs text-neutral-500">
        Macros calculados a partir de los ingredientes; aproximados.
      </p>

      {adding && (
        <Modal title="Añadir a hoy" onClose={() => setAdding(false)}>
          <QuantityForm
            choice={choice}
            meal={mealForHour(new Date().getHours())}
            submitLabel="Añadir"
            onSubmit={async (grams, meal) => {
              await repo.addMealEntry({
                day: dayKey(Date.now()),
                meal,
                name: choice.name,
                grams,
                per100: choice.per100,
                ref: choice.ref,
                servingG: choice.servingG,
              });
              navigate('/dieta');
            }}
          />
        </Modal>
      )}
    </>
  );
}

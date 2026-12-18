import { useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { repo } from '../db/repo';
import { findBaseFood } from '../data/foods';
import { findRecipe, recipeCost, recipePerServing, scaleIngredients } from '../data/recipes';
import { dayKey } from '../lib/days';
import { formatEur, formatInt, formatNumber, plural } from '../lib/format';
import { choiceFromRecipe } from '../lib/foodSearch';
import { mealForHour } from '../lib/nutrition';
import BackLink from '../components/BackLink';
import Modal from '../components/Modal';
import QuantityForm from '../components/diet/QuantityForm';
import { Button, Card, PageHeader, SectionTitle, Segmented } from '../components/ui';

const PEOPLE_KEY = 'gym-tracker:recipe-people';
const readPeople = () => (localStorage.getItem(PEOPLE_KEY) === '2' ? 2 : 1);

/** "2 huevos", "1 lata" when the amount is close to whole units of the food. */
function unitsHint(name: string, grams: number): string | null {
  const food = findBaseFood(name);
  const label = food?.servingLabel;
  if (!food?.servingG || !label || !/^1 \S+$/.test(label)) return null;
  const units = grams / food.servingG;
  const n = Math.round(units);
  if (n < 1 || Math.abs(units - n) > 0.15) return null;
  const noun = label.slice(2);
  return n === 1 ? label : `${n} ${noun}${/[aeiouáéíóú]$/.test(noun) ? 's' : 'es'}`;
}

export default function RecipeDetailPage() {
  const { key = '' } = useParams();
  const navigate = useNavigate();
  const recipe = findRecipe(key);
  const [adding, setAdding] = useState(false);
  const [people, setPeopleState] = useState(readPeople);
  const setPeople = (n: number) => {
    localStorage.setItem(PEOPLE_KEY, String(n));
    setPeopleState(n);
  };
  if (!recipe) return <Navigate to="/dieta/recetas" replace />;

  const m = recipePerServing(recipe);
  const choice = choiceFromRecipe(recipe);
  const cost = recipeCost(recipe);
  const ingredients = scaleIngredients(recipe, people);

  return (
    <>
      <BackLink to="/dieta/recetas" label="Recetas" />
      <PageHeader title={recipe.name} />
      <p className="-mt-2 mb-4 text-sm text-neutral-400">
        {recipe.minutes} min · {recipe.tags.join(' · ')}
      </p>

      <Card className="mb-4">
        <p className="mb-2 text-sm text-neutral-400">
          Por persona{cost !== null ? ` · ≈ ${formatEur(cost)}` : ''}
        </p>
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

      <SectionTitle>Ingredientes</SectionTitle>
      <div className="mb-3">
        <Segmented
          value={String(people)}
          onChange={(v) => setPeople(Number(v))}
          options={[
            { value: '1', label: '1 persona' },
            { value: '2', label: '2 personas' },
          ]}
        />
      </div>
      <ul className="mb-2 divide-y divide-neutral-800 rounded-2xl bg-surface px-4">
        {ingredients.map(([name, grams]) => {
          const hint = unitsHint(name, grams);
          return (
            <li key={name} className="flex min-h-11 items-center justify-between gap-3 py-2">
              <span>{name}</span>
              <span className="shrink-0 text-right text-neutral-400 tabular-nums">
                {formatNumber(grams)} g{hint && <span className="block text-xs">{hint}</span>}
              </span>
            </li>
          );
        })}
      </ul>
      <p className="mb-6 text-sm text-neutral-400">
        {cost !== null && `Total ≈ ${formatEur(cost * people)} · `}
        {recipe.servings > people
          ? `La receta original es para ${plural(recipe.servings, 'ración', 'raciones')}: puedes hacerla entera y guardar el resto.`
          : 'Cantidades redondeadas.'}
      </p>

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

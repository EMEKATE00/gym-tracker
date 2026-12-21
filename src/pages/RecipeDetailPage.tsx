import { useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { repo } from '../db/repo';
import { findBaseFood } from '../data/foods';
import {
  applyCustomization,
  findRecipe,
  recipeCost,
  recipePerServing,
  scaleIngredients,
} from '../data/recipes';
import { CUSTOM_KEY, RATINGS_KEY, useRecipePrefs } from '../hooks/useRecipePrefs';
import IngredientEditor from '../components/diet/IngredientEditor';
import { StarsInput } from '../components/diet/Stars';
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
  const original = findRecipe(key);
  const { ratings, custom, loaded } = useRecipePrefs();
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState(false);
  const [people, setPeopleState] = useState(readPeople);
  const setPeople = (n: number) => {
    localStorage.setItem(PEOPLE_KEY, String(n));
    setPeopleState(n);
  };
  if (!original) return <Navigate to="/dieta/recetas" replace />;
  if (!loaded) return null;
  const recipe = applyCustomization(original, custom);
  const customized = recipe !== original;
  const rating = ratings[key];

  const m = recipePerServing(recipe);
  const choice = choiceFromRecipe(recipe);
  const cost = recipeCost(recipe);
  const ingredients = scaleIngredients(recipe, people);

  return (
    <>
      <BackLink to="/dieta/recetas" label="Recetas" />
      <PageHeader title={recipe.name} />
      <p className="label -mt-3 mb-5 text-neutral-500">
        {recipe.minutes} min · {recipe.tags.join(' · ')}
        {customized && ' · Tu versión'}
      </p>

      <div className="mb-4">
        <p className="label mb-2 flex justify-between text-neutral-500">
          <span>Por persona</span>
          {cost !== null && <span className="text-neutral-300">≈ {formatEur(cost)}</span>}
        </p>
        <dl className="grid grid-cols-4 gap-px overflow-hidden rounded-md border border-line bg-line">
          {(
            [
              ['kcal', formatInt(m.kcal)],
              ['Proteína', `${formatInt(m.protein)} g`],
              ['Carbos', `${formatInt(m.carbs)} g`],
              ['Grasa', `${formatInt(m.fat)} g`],
            ] as const
          ).map(([label, v]) => (
            <div key={label} className="flex flex-col-reverse bg-surface p-3">
              <dd className="font-display mt-2 text-[1.75rem]">{v}</dd>
              <dt className="label text-neutral-500">{label}</dt>
            </div>
          ))}
        </dl>
      </div>

      <Button variant="primary" className="mb-6 w-full" onClick={() => setAdding(true)}>
        Añadir a hoy
      </Button>

      <Card className="mb-6">
        <p className="label mb-1 text-neutral-500">Tu valoración</p>
        <StarsInput
          stars={rating?.stars ?? 0}
          onChange={(stars) =>
            void repo.updateSettingEntry(
              RATINGS_KEY,
              key,
              stars === 0 && !rating?.note ? null : { ...rating, stars },
            )
          }
        />
        <NoteField
          key={rating?.note ?? ''}
          initial={rating?.note ?? ''}
          onSave={(note) =>
            void repo.updateSettingEntry(
              RATINGS_KEY,
              key,
              !note && !rating?.stars
                ? null
                : { stars: rating?.stars ?? 0, ...(note ? { note } : {}) },
            )
          }
        />
      </Card>

      <div className="mb-2 flex items-center justify-between gap-2">
        <SectionTitle>Ingredientes</SectionTitle>
        {!editing && (
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="label -mt-3 min-h-11 px-2 text-neutral-300 underline underline-offset-4"
          >
            Modificar
          </button>
        )}
      </div>
      {editing ? (
        <Card className="mb-6">
          <IngredientEditor
            servings={recipe.servings}
            initial={recipe.ingredients}
            onCancel={() => setEditing(false)}
            onSave={(ingredients) => {
              void repo.updateSettingEntry(CUSTOM_KEY, key, ingredients);
              setEditing(false);
            }}
          />
        </Card>
      ) : (
        <>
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
          <ul className="mb-2 divide-y divide-line panel px-4">
            {ingredients.map(([name, grams]) => {
              const hint = unitsHint(name, grams);
              return (
                <li key={name} className="flex min-h-11 items-center justify-between gap-3 py-2">
                  <span>{name}</span>
                  <span className="shrink-0 text-right font-mono text-sm text-neutral-300">
                    {formatNumber(grams)} g
                    {hint && <span className="label block text-neutral-500">{hint}</span>}
                  </span>
                </li>
              );
            })}
          </ul>
          <p className="mb-6 text-sm text-neutral-500">
            {cost !== null && `Total ≈ ${formatEur(cost * people)} · `}
            {recipe.servings > people
              ? `La receta original es para ${plural(recipe.servings, 'ración', 'raciones')}: puedes hacerla entera y guardar el resto.`
              : 'Cantidades redondeadas.'}
          </p>
          {customized && (
            <Button
              variant="ghost"
              className="-mt-4 mb-6 w-full text-sm"
              onClick={() => void repo.updateSettingEntry(CUSTOM_KEY, key, null)}
            >
              Volver a la receta original
            </Button>
          )}
        </>
      )}

      <SectionTitle>Preparación</SectionTitle>
      <ol className="mb-4 flex flex-col border-t border-line">
        {recipe.steps.map((s, i) => (
          <li key={i} className="flex gap-4 border-b border-line py-3">
            <span className="font-display w-7 shrink-0 text-2xl text-neutral-600">
              {String(i + 1).padStart(2, '0')}
            </span>
            <p className="pt-0.5 text-neutral-200">{s}</p>
          </li>
        ))}
      </ol>
      <p className="label text-neutral-600">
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

/** Your notes about a recipe; saved when you leave the field. */
function NoteField({ initial, onSave }: { initial: string; onSave: (note: string) => void }) {
  const [text, setText] = useState(initial);
  return (
    <textarea
      value={text}
      onChange={(e) => setText(e.target.value)}
      onBlur={() => text.trim() !== initial && onSave(text.trim())}
      rows={2}
      maxLength={300}
      placeholder="Notas: qué cambiarías, con qué la acompañas…"
      aria-label="Notas de la receta"
      className="mt-2 w-full resize-none rounded-sm border border-line-strong bg-black/40 p-3 text-base text-neutral-100 placeholder:text-neutral-600 focus:border-accent focus:outline-none"
    />
  );
}

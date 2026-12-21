import SectionHeader from '../components/SectionHeader';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { repo } from '../db/repo';
import { MEALS, MEAL_LABELS, type Meal, type MealEntry } from '../db/types';
import { recipesWithMacros } from '../data/recipes';
import { dayKey, dayLabel, shiftDay } from '../lib/days';
import { formatEur, formatInt, formatNumber, plural } from '../lib/format';
import { choiceFromEntry } from '../lib/foodSearch';
import { entryMacros, mealForHour, remaining, suggestRecipes, totalOf } from '../lib/nutrition';
import { useNow } from '../hooks/useNow';
import { useNutrition } from '../hooks/useNutrition';
import { useRecipePrefs } from '../hooks/useRecipePrefs';
import MacroSummary from '../components/diet/MacroSummary';
import AddFoodSheet from '../components/diet/AddFoodSheet';
import QuantityForm from '../components/diet/QuantityForm';
import Modal from '../components/Modal';
import { Button, Card, SectionTitle } from '../components/ui';
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  CookieIcon,
  CupIcon,
  MoonIcon,
  PlusIcon,
  SunIcon,
  SunriseIcon,
} from '../components/icons';

const MEAL_ICONS: Record<Meal, typeof SunIcon> = {
  desayuno: SunriseIcon,
  comida: SunIcon,
  merienda: CupIcon,
  cena: MoonIcon,
  snacks: CookieIcon,
};

export default function DietPage() {
  const now = useNow(60_000);
  const today = dayKey(now);
  const [selected, setSelected] = useState<string | null>(null);
  const day = selected ?? today;
  const [adding, setAdding] = useState<Meal | null>(null);
  const [editing, setEditing] = useState<MealEntry | null>(null);
  const { targets, loaded } = useNutrition();
  const { ratings, custom } = useRecipePrefs();

  const entries = useLiveQuery(
    () => db.mealEntries.where('day').equals(day).sortBy('createdAt'),
    [day],
  );
  const previousCount = useLiveQuery(
    () => db.mealEntries.where('day').equals(shiftDay(day, -1)).count(),
    [day],
  );
  const eaten = useMemo(() => totalOf(entries ?? []), [entries]);

  const goTo = (d: string) => setSelected(d === today ? null : d);
  const isToday = day === today;
  const currentMeal = mealForHour(new Date(now).getHours());

  const suggestions = useMemo(() => {
    if (!targets || !isToday) return [];
    // Recipes you rated 1–2 stars are not suggested.
    const pool = recipesWithMacros(custom).filter((r) => (ratings[r.key]?.stars ?? 3) >= 3);
    return suggestRecipes(pool, remaining(targets, eaten), currentMeal, 3);
  }, [targets, isToday, eaten, currentMeal, custom, ratings]);
  const kcalLeft = targets ? targets.kcal - eaten.kcal : 0;

  return (
    <>
      <SectionHeader section="dieta" />

      <div className="mb-4 flex items-center justify-between gap-2 border-y border-line">
        <button
          type="button"
          onClick={() => goTo(shiftDay(day, -1))}
          className="-ml-2 flex size-11 items-center justify-center text-neutral-400 active:text-white"
          aria-label="Día anterior"
        >
          <ChevronLeftIcon className="size-6" />
        </button>
        <p className="label text-white" aria-live="polite">
          {dayLabel(day, today)}
        </p>
        <button
          type="button"
          onClick={() => goTo(shiftDay(day, 1))}
          disabled={isToday}
          className="-mr-2 flex size-11 items-center justify-center text-neutral-400 active:text-white disabled:opacity-25"
          aria-label="Día siguiente"
        >
          <ChevronRightIcon className="size-6" />
        </button>
      </div>

      {loaded && entries ? (
        <MacroSummary eaten={eaten} target={targets} />
      ) : (
        <div className="panel mb-5 h-64" aria-hidden="true" />
      )}

      {entries?.length === 0 && (previousCount ?? 0) > 0 && (
        <Button className="mb-4 w-full" onClick={() => repo.copyDay(shiftDay(day, -1), day)}>
          Copiar lo del día anterior ({plural(previousCount ?? 0, 'alimento')})
        </Button>
      )}

      <div className="flex flex-col gap-3">
        {MEALS.map((meal) => {
          const items = (entries ?? []).filter((e) => e.meal === meal);
          const kcal = totalOf(items).kcal;
          return (
            <Card key={meal} className="!p-0">
              <div className="flex items-center justify-between gap-3 py-2 pr-2 pl-4">
                <span className="flex size-9 shrink-0 items-center justify-center text-neutral-400">
                  {(() => {
                    const Icon = MEAL_ICONS[meal];
                    return <Icon className="size-5" />;
                  })()}
                </span>
                <h2 className="font-cond flex-1 text-lg leading-tight font-bold uppercase">
                  {MEAL_LABELS[meal]}
                  <span className="label block font-normal text-neutral-500 normal-case">
                    {items.length > 0 ? `${formatInt(kcal)} kcal` : 'Sin registrar'}
                  </span>
                </h2>
                <button
                  type="button"
                  onClick={() => setAdding(meal)}
                  className="flex size-11 items-center justify-center rounded-sm border border-line-strong text-white active:bg-white active:text-ink"
                  aria-label={`Añadir a ${MEAL_LABELS[meal].toLowerCase()}`}
                >
                  <PlusIcon className="size-6" />
                </button>
              </div>
              {items.length > 0 && (
                <ul className="border-t border-line">
                  {items.map((e) => {
                    const m = entryMacros(e);
                    return (
                      <li key={e.id}>
                        <button
                          type="button"
                          onClick={() => setEditing(e)}
                          className="flex min-h-12 w-full items-center gap-3 border-b border-line px-4 py-2 text-left last:border-b-0 active:bg-surface-2"
                        >
                          <span className="min-w-0 flex-1">
                            <span className="block truncate">{e.name}</span>
                            <span className="label block text-neutral-500">
                              {formatNumber(e.grams)} g · P {formatInt(m.protein)} · C{' '}
                              {formatInt(m.carbs)} · G {formatInt(m.fat)}
                            </span>
                          </span>
                          <span className="font-cond shrink-0 text-lg font-bold">
                            {formatInt(m.kcal)}
                            <span className="label ml-1 font-normal text-neutral-500">kcal</span>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Card>
          );
        })}
      </div>

      {isToday && targets && (
        <section className="mt-6">
          <SectionTitle>Ideas para lo que te queda</SectionTitle>
          {kcalLeft < 150 ? (
            <p className="text-sm text-neutral-400">Ya has llegado a tus calorías de hoy.</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {suggestions.map((r) => (
                <li key={r.key}>
                  <Link
                    to={`/dieta/recetas/${r.key}`}
                    className="panel flex min-h-14 items-center gap-3 px-4 py-3 active:bg-surface-2"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="font-cond block text-lg leading-tight font-bold">
                        {r.name}
                      </span>
                      <span className="label mt-1 block text-neutral-500">
                        {formatInt(r.perServing.kcal)} kcal · {formatInt(r.perServing.protein)} g
                        proteína · {r.minutes} min{r.cost !== null && ` · ≈ ${formatEur(r.cost)}`}
                      </span>
                    </span>
                    <ChevronRightIcon className="size-5 shrink-0 text-neutral-500" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <p className="label mt-8 text-neutral-600">
        Valores aproximados: sirven para orientarte, no son un consejo médico.
      </p>

      {adding && <AddFoodSheet day={day} meal={adding} onClose={() => setAdding(null)} />}

      {editing && (
        <Modal title="Editar" onClose={() => setEditing(null)}>
          <QuantityForm
            choice={choiceFromEntry(editing)}
            grams={editing.grams}
            meal={editing.meal}
            submitLabel="Guardar"
            onSubmit={async (grams, meal) => {
              await repo.updateMealEntry(editing.id, { grams, meal });
              setEditing(null);
            }}
            onDelete={async () => {
              await repo.deleteMealEntry(editing.id);
              setEditing(null);
            }}
          />
        </Modal>
      )}
    </>
  );
}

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
import MacroSummary from '../components/diet/MacroSummary';
import AddFoodSheet from '../components/diet/AddFoodSheet';
import QuantityForm from '../components/diet/QuantityForm';
import Modal from '../components/Modal';
import { Button, Card, PageHeader, SectionTitle } from '../components/ui';
import { ChevronLeftIcon, ChevronRightIcon, PlusIcon } from '../components/icons';

export default function DietPage() {
  const now = useNow(60_000);
  const today = dayKey(now);
  const [selected, setSelected] = useState<string | null>(null);
  const day = selected ?? today;
  const [adding, setAdding] = useState<Meal | null>(null);
  const [editing, setEditing] = useState<MealEntry | null>(null);
  const { targets, loaded } = useNutrition();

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
    return suggestRecipes(recipesWithMacros(), remaining(targets, eaten), currentMeal, 3);
  }, [targets, isToday, eaten, currentMeal]);
  const kcalLeft = targets ? targets.kcal - eaten.kcal : 0;

  return (
    <>
      <PageHeader
        title="Dieta"
        action={
          <Link to="/dieta/recetas" className="flex min-h-11 items-center px-2 text-neutral-300">
            Recetas
          </Link>
        }
      />

      <div className="mb-3 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => goTo(shiftDay(day, -1))}
          className="flex size-11 items-center justify-center rounded-full active:bg-surface-2"
          aria-label="Día anterior"
        >
          <ChevronLeftIcon className="size-6" />
        </button>
        <p className="font-semibold" aria-live="polite">
          {dayLabel(day, today)}
        </p>
        <button
          type="button"
          onClick={() => goTo(shiftDay(day, 1))}
          disabled={isToday}
          className="flex size-11 items-center justify-center rounded-full active:bg-surface-2 disabled:opacity-30"
          aria-label="Día siguiente"
        >
          <ChevronRightIcon className="size-6" />
        </button>
      </div>

      {loaded && entries ? (
        <MacroSummary eaten={eaten} target={targets} />
      ) : (
        <div className="mb-4 h-36 rounded-2xl bg-surface" aria-hidden="true" />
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
              <div className="flex items-center justify-between gap-2 py-1 pr-1 pl-4">
                <h2 className="font-semibold">
                  {MEAL_LABELS[meal]}
                  {items.length > 0 && (
                    <span className="ml-2 text-sm font-normal text-neutral-400 tabular-nums">
                      {formatInt(kcal)} kcal
                    </span>
                  )}
                </h2>
                <button
                  type="button"
                  onClick={() => setAdding(meal)}
                  className="flex size-11 items-center justify-center rounded-full text-neutral-200 active:bg-surface-2"
                  aria-label={`Añadir a ${MEAL_LABELS[meal].toLowerCase()}`}
                >
                  <PlusIcon className="size-6" />
                </button>
              </div>
              {items.length > 0 && (
                <ul className="border-t border-neutral-800 pb-1">
                  {items.map((e) => {
                    const m = entryMacros(e);
                    return (
                      <li key={e.id}>
                        <button
                          type="button"
                          onClick={() => setEditing(e)}
                          className="flex min-h-12 w-full items-center gap-3 px-4 py-2 text-left active:bg-surface-2"
                        >
                          <span className="min-w-0 flex-1">
                            <span className="block truncate">{e.name}</span>
                            <span className="block text-sm text-neutral-400 tabular-nums">
                              {formatNumber(e.grams)} g · P {formatInt(m.protein)} · C{' '}
                              {formatInt(m.carbs)} · G {formatInt(m.fat)}
                            </span>
                          </span>
                          <span className="shrink-0 text-sm tabular-nums">
                            {formatInt(m.kcal)} kcal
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
                    className="flex min-h-14 items-center gap-3 rounded-2xl bg-surface px-4 py-3 active:bg-surface-2"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block">{r.name}</span>
                      <span className="block text-sm text-neutral-400 tabular-nums">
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

      <p className="mt-6 text-xs text-neutral-500">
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

import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { repo } from '../../db/repo';
import { MEALS, MEAL_LABELS, type Meal, type MealEntry, type Transaction } from '../../db/types';
import type { DayData } from '../../hooks/useDayData';
import { useNutrition } from '../../hooks/useNutrition';
import { dayStart, shiftDay } from '../../lib/days';
import { formatDuration, formatInt, formatNumber, parseDecimal, plural } from '../../lib/format';
import { choiceFromEntry } from '../../lib/foodSearch';
import { categoryLabel, formatEuros, totals } from '../../lib/money';
import { entryMacros, totalOf } from '../../lib/nutrition';
import EventEditor from '../calendar/EventEditor';
import { TaskCheck } from '../calendar/EventRow';
import DecimalInput from '../DecimalInput';
import AddFoodSheet from '../diet/AddFoodSheet';
import QuantityForm from '../diet/QuantityForm';
import { CheckIcon, ChevronRightIcon, PlusIcon } from '../icons';
import Modal from '../Modal';
import MoneyEditor from '../money/MoneyEditor';
import { Button } from '../ui';
import Checkin from '../wellbeing/Checkin';

/** One numbered part of the sheet; the number turns into a lime tick once it is answered. */
export function Step({
  id,
  n,
  title,
  done,
  status,
  children,
}: {
  id: string;
  n: number | null;
  title: string;
  done: boolean;
  status: string;
  children: ReactNode;
}) {
  return (
    <section id={`paso-${id}`} className="mb-4 scroll-mt-32" aria-labelledby={`paso-${id}-t`}>
      <div className="mb-2 flex items-center gap-3">
        <span
          aria-hidden="true"
          className={`font-cond flex size-7 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
            done ? 'bg-accent text-ink' : 'border border-line-strong text-neutral-400'
          }`}
        >
          {done ? <CheckIcon className="size-4" strokeWidth={3} /> : (n ?? '·')}
        </span>
        <h2 id={`paso-${id}-t`} className="font-cond flex-1 text-xl font-bold uppercase">
          {title}
        </h2>
        <span className={`label ${done ? 'text-accent' : 'text-neutral-500'}`}>{status}</span>
      </div>
      <div className="panel px-4 py-3">{children}</div>
    </section>
  );
}

/** A two-state button for "rest day" and "nothing spent". */
function Toggle({ on, onClick, children }: { on: boolean; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`flex min-h-12 w-full items-center justify-center gap-2 rounded-sm border px-4 font-semibold transition-colors ${
        on ? 'border-accent bg-accent/10 text-accent' : 'border-line-strong text-neutral-200'
      }`}
    >
      {on && <CheckIcon className="size-4" strokeWidth={3} />}
      {children}
    </button>
  );
}

const rowClass = 'flex min-h-12 w-full items-center gap-3 py-2 text-left active:bg-surface-2';

export function TrainingStep({ n, data, isToday }: { n: number; data: DayData; isToday: boolean }) {
  const finished = data.workouts.filter((w) => w.finishedAt !== undefined);
  const active = data.workouts.find((w) => w.finishedAt === undefined);
  const rest = data.facts.rest;
  const done = data.steps.find((s) => s.id === 'entreno')!.done;
  const status = active
    ? 'En curso'
    : finished.length > 0
      ? plural(finished.length, 'entreno')
      : rest
        ? 'Descanso'
        : 'Sin apuntar';
  return (
    <Step id="entreno" n={n} title="Entreno" done={done} status={status}>
      {data.workouts.length > 0 && (
        <ul className="-my-1 divide-y divide-line">
          {data.workouts.map((w) => {
            const sets = data.setCounts.get(w.id) ?? 0;
            const live = w.finishedAt === undefined;
            return (
              <li key={w.id}>
                <Link to={live ? '/' : `/historial/${w.id}`} className={rowClass}>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{w.title ?? 'Entreno libre'}</span>
                    <span className="label mt-0.5 block text-neutral-500">
                      {live
                        ? 'En curso: termínalo en Hoy'
                        : `${formatDuration(w.finishedAt! - w.date)} · ${plural(sets, 'serie')}`}
                    </span>
                  </span>
                  <ChevronRightIcon className="size-5 shrink-0 text-neutral-600" />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      {finished.length === 0 && !active && (
        <div className="flex flex-col gap-2">
          <Toggle on={rest} onClick={() => void repo.saveJournal(data.day, { rest: !rest })}>
            Hoy ha sido día de descanso
          </Toggle>
          {isToday && !rest && (
            <Link
              to="/"
              className="label flex min-h-11 items-center justify-center text-neutral-400"
            >
              ¿Has entrenado? Apúntalo en Hoy →
            </Link>
          )}
        </div>
      )}
    </Step>
  );
}

export function FoodStep({ n, data }: { n: number; data: DayData }) {
  const { targets } = useNutrition();
  const [adding, setAdding] = useState<Meal | null>(null);
  const [editing, setEditing] = useState<MealEntry | null>(null);
  const eaten = totalOf(data.foods);
  const done = data.facts.foods > 0;
  const share = targets ? Math.min(1, eaten.kcal / targets.kcal) : 0;
  return (
    <Step
      id="comida"
      n={n}
      title="Comida"
      done={done}
      status={done ? `${formatInt(eaten.kcal)} kcal` : 'Sin apuntar'}
    >
      {targets && (
        <div className="mb-2">
          <p className="label mb-1 flex justify-between text-neutral-500">
            <span>
              P {formatInt(eaten.protein)} · C {formatInt(eaten.carbs)} · G {formatInt(eaten.fat)}
            </span>
            <span>
              {formatInt(eaten.kcal)} / {formatInt(targets.kcal)} kcal
            </span>
          </p>
          <div className="h-1 overflow-hidden rounded-full bg-line" aria-hidden="true">
            <div className="h-full rounded-full bg-accent" style={{ width: `${share * 100}%` }} />
          </div>
        </div>
      )}
      <ul className="-mb-1 divide-y divide-line">
        {MEALS.map((meal) => {
          const items = data.foods.filter((e) => e.meal === meal);
          const label = MEAL_LABELS[meal];
          return (
            <li key={meal} className="py-1.5">
              <div className="flex items-center gap-2">
                <p className="min-w-0 flex-1">
                  <span className="font-medium">{label}</span>
                  <span className="label ml-2 text-neutral-500">
                    {items.length > 0 ? `${formatInt(totalOf(items).kcal)} kcal` : '—'}
                  </span>
                </p>
                <button
                  type="button"
                  onClick={() => setAdding(meal)}
                  aria-label={`Añadir a ${label.toLowerCase()}`}
                  className="-mr-2 flex size-11 items-center justify-center text-accent"
                >
                  <PlusIcon className="size-5" strokeWidth={2.4} />
                </button>
              </div>
              {items.length > 0 && (
                <ul>
                  {items.map((e) => (
                    <li key={e.id}>
                      <button
                        type="button"
                        onClick={() => setEditing(e)}
                        className="flex min-h-10 w-full items-center gap-3 text-left text-sm active:bg-surface-2"
                      >
                        <span className="min-w-0 flex-1 truncate text-neutral-300">{e.name}</span>
                        <span className="label shrink-0 text-neutral-500">
                          {formatNumber(e.grams)} g · {formatInt(entryMacros(e).kcal)} kcal
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
      {adding && <AddFoodSheet day={data.day} meal={adding} onClose={() => setAdding(null)} />}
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
    </Step>
  );
}

export function MoneyStep({ n, data }: { n: number; data: DayData }) {
  const [editing, setEditing] = useState<{ tx?: Transaction; kind?: 'expense' | 'income' } | null>(
    null,
  );
  const t = totals(data.transactions);
  const noSpend = data.facts.noSpend;
  const has = data.transactions.length > 0;
  return (
    <Step
      id="dinero"
      n={n}
      title="Dinero"
      done={has || noSpend}
      status={has ? formatEuros(t.balance, true) : noSpend ? 'Nada gastado' : 'Sin apuntar'}
    >
      {has && (
        <ul className="-mt-1 mb-2 divide-y divide-line border-b border-line">
          {data.transactions.map((tx) => (
            <li key={tx.id}>
              <button type="button" onClick={() => setEditing({ tx })} className={rowClass}>
                <span className="min-w-0 flex-1">
                  <span className="block truncate">
                    {tx.note ?? categoryLabel(tx.kind, tx.category)}
                  </span>
                  <span className="label block text-neutral-500">
                    {categoryLabel(tx.kind, tx.category)}
                  </span>
                </span>
                <span
                  className={`font-cond shrink-0 text-lg font-bold ${
                    tx.kind === 'income' ? 'text-accent' : ''
                  }`}
                >
                  {formatEuros(tx.kind === 'income' ? tx.cents : -tx.cents, true)}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="grid grid-cols-2 gap-2">
        <Button onClick={() => setEditing({ kind: 'expense' })}>
          <PlusIcon className="size-4 text-accent" strokeWidth={2.4} /> Gasto
        </Button>
        <Button onClick={() => setEditing({ kind: 'income' })}>
          <PlusIcon className="size-4 text-accent" strokeWidth={2.4} /> Ingreso
        </Button>
      </div>
      {!has && (
        <div className="mt-2">
          <Toggle
            on={noSpend}
            onClick={() => void repo.saveJournal(data.day, { noSpend: !noSpend })}
          >
            Hoy no he gastado nada
          </Toggle>
        </div>
      )}
      {editing && (
        <MoneyEditor
          tx={editing.tx}
          kind={editing.kind}
          day={data.day}
          onClose={() => setEditing(null)}
        />
      )}
    </Step>
  );
}

export function TasksStep({ n, data }: { n: number; data: DayData }) {
  const tasks = data.occurrences.filter((o) => o.event.task);
  // Only one-off tasks can move; repeating ones come back anyway.
  const movable = tasks.filter((o) => !o.done && (o.event.repeat ?? 'none') === 'none');
  const open = data.facts.openTasks;
  const tomorrow = shiftDay(data.day, 1);
  return (
    <Step
      id="tareas"
      n={n}
      title="Tareas"
      done={open === 0}
      status={open === 0 ? 'Todo hecho' : `${open} por hacer`}
    >
      <ul className="-my-1 divide-y divide-line">
        {tasks.map((o) => (
          <li key={o.event.id} className="flex min-h-12 items-center gap-3 py-1.5 pl-2">
            <TaskCheck occ={o} />
            <span
              className={`min-w-0 flex-1 truncate ${o.done ? 'text-neutral-500 line-through' : ''}`}
            >
              {o.event.title}
            </span>
          </li>
        ))}
      </ul>
      {movable.length > 0 && (
        <Button
          className="mt-3 w-full"
          onClick={() => void Promise.all(movable.map((o) => repo.moveEvent(o.event.id, tomorrow)))}
        >
          Pasar {movable.length === 1 ? 'la pendiente' : `las ${movable.length} pendientes`} a
          mañana
        </Button>
      )}
    </Step>
  );
}

export function WeightStep({ data, isToday }: { data: DayData; isToday: boolean }) {
  const last = data.weights.at(-1);
  // Keyed by the saved value: after saving, the field shows it again.
  return (
    <Step
      id="peso"
      n={null}
      title="Peso"
      done={!!last}
      status={last ? `${formatNumber(last.bodyWeightKg)} kg` : 'Opcional'}
    >
      <WeightForm
        key={`${data.day}-${last?.id}-${last?.bodyWeightKg}`}
        day={data.day}
        isToday={isToday}
        logId={last?.id}
        saved={last?.bodyWeightKg}
      />
    </Step>
  );
}

function WeightForm({
  day,
  isToday,
  logId,
  saved,
}: {
  day: string;
  isToday: boolean;
  logId?: number;
  saved?: number;
}) {
  const [value, setValue] = useState(saved === undefined ? '' : String(saved).replace('.', ','));
  const kg = parseDecimal(value);
  const valid = kg !== null && kg > 20 && kg < 400;
  const changed = valid && kg !== saved;
  return (
    <form
      className="flex items-end gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (!changed) return;
        if (logId !== undefined) void repo.updateBodyLog(logId, kg);
        // A past day is logged at its midday, so it lands on the right day.
        else
          void repo.addBodyLog({
            date: isToday ? Date.now() : dayStart(day) + 12 * 3600e3,
            bodyWeightKg: kg,
          });
      }}
    >
      <div className="min-w-0 flex-1">
        <DecimalInput
          id={`peso-${day}`}
          label="Peso (kg)"
          value={value}
          onChange={setValue}
          placeholder="75,0"
          invalid={value !== '' && !valid}
        />
      </div>
      <Button type="submit" variant={changed ? 'primary' : 'secondary'} disabled={!changed}>
        {logId !== undefined ? 'Cambiar' : 'Guardar'}
      </Button>
    </form>
  );
}

export function WellbeingStep({ n, data }: { n: number; data: DayData }) {
  const f = data.facts;
  const answered = [f.mood, f.energy, f.sleepHours].filter((v) => v !== undefined).length;
  return (
    <Step
      id="bienestar"
      n={n}
      title="Bienestar"
      done={answered === 3}
      status={answered === 3 ? 'Hecho' : `${answered} de 3`}
    >
      <div className="py-1">
        <Checkin day={data.day} />
      </div>
    </Step>
  );
}

export function TomorrowStep({ day }: { day: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="label flex min-h-12 w-full items-center justify-center gap-1.5 rounded-sm border border-dashed border-line-strong text-neutral-300"
      >
        <PlusIcon className="size-4 text-accent" strokeWidth={2.4} /> Apuntar algo para mañana
      </button>
      {open && <EventEditor day={shiftDay(day, 1)} task onClose={() => setOpen(false)} />}
    </>
  );
}

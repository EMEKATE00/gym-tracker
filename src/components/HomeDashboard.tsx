import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { repo } from '../db/repo';
import { MEAL_LABELS, type Meal } from '../db/types';
import { recipesWithMacros } from '../data/recipes';
import { useMuscleCounts } from '../hooks/useMuscleCounts';
import { useNutrition } from '../hooks/useNutrition';
import { useRecipePrefs } from '../hooks/useRecipePrefs';
import { workoutSummary } from '../lib/calculations';
import { dayKey } from '../lib/days';
import { formatInt, formatNumber, formatShortDate, formatVolume, plural } from '../lib/format';
import { MUSCLES, MUSCLE_LABELS } from '../lib/muscles';
import { mealForHour, remaining, suggestRecipes, totalOf } from '../lib/nutrition';
import { trainingCalendar, weekStreak, weightTrend } from '../lib/stats';
import BodyMap from './BodyMap';
import AddFoodSheet from './diet/AddFoodSheet';
import { KcalDial, MacroBar } from './diet/MacroSummary';
import { MACRO_COLORS } from '../lib/nutrition';
import { ChevronRightIcon, PlusIcon } from './icons';
import { SectionTitle } from './ui';

const WEEKDAY_LETTERS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];

/** One query for the training widgets. */
function useTrainingData() {
  return useLiveQuery(async () => {
    const [workouts, sets, routines, bodyLogs] = await Promise.all([
      db.workouts.toArray(),
      db.sets.toArray(),
      db.routines.orderBy('name').toArray(),
      db.bodyLogs.toArray(),
    ]);
    return { workouts, sets, routines, bodyLogs };
  }, []);
}
type TrainingData = NonNullable<ReturnType<typeof useTrainingData>>;

/** Mon–Sun strip of the current week, with the weekly goal and the streak. */
function WeekStrip({ data, now }: { data: TrainingData; now: number }) {
  const week = trainingCalendar(data.workouts, data.sets, now, 1)[0]!;
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  const trainedDays = week.filter((d) => d.sets > 0).length;
  // The weekly goal is the number of days of your (first) routine; 3 without routines.
  const goal = data.routines[0]?.days.length ?? 3;
  const weekSets = week.reduce((n, d) => n + d.sets, 0);
  const streak = weekStreak(data.workouts, data.sets, now);

  return (
    <section className="mb-6">
      <SectionTitle>Esta semana</SectionTitle>
      <div className="panel overflow-hidden">
        <ol className="grid grid-cols-7 gap-px bg-line" aria-label="Días de esta semana">
          {week.map((d, i) => {
            const isToday = d.date === today.getTime();
            const future = !d.inRange;
            const trained = d.sets > 0;
            return (
              <li
                key={d.date}
                className="flex flex-col items-center gap-1.5 bg-surface py-2.5"
                aria-label={`${WEEKDAY_LETTERS[i]} ${new Date(d.date).getDate()}: ${
                  trained ? plural(d.sets, 'serie') : future ? 'por llegar' : 'descanso'
                }`}
              >
                <span className={`label ${isToday ? 'text-white' : 'text-neutral-600'}`}>
                  {WEEKDAY_LETTERS[i]}
                </span>
                <span
                  aria-hidden="true"
                  className={`font-cond flex size-9 items-center justify-center rounded-xs text-[0.95rem] font-bold ${
                    trained
                      ? 'bg-accent text-ink'
                      : isToday
                        ? 'border border-white text-white'
                        : future
                          ? 'border border-dashed border-line-strong text-neutral-700'
                          : 'bg-line text-neutral-600'
                  }`}
                >
                  {new Date(d.date).getDate()}
                </span>
              </li>
            );
          })}
        </ol>
        <dl className="grid grid-cols-3 divide-x divide-line border-t border-line">
          <div className="px-3 py-2.5">
            <dt className="label text-neutral-500">Entrenos</dt>
            <dd className="font-display mt-1 text-[1.75rem]">
              {trainedDays}
              <span className="text-neutral-600">/{goal}</span>
            </dd>
          </div>
          <div className="px-3 py-2.5">
            <dt className="label text-neutral-500">Series</dt>
            <dd className="font-display mt-1 text-[1.75rem]">{weekSets}</dd>
          </div>
          <div className="px-3 py-2.5">
            <dt className="label text-neutral-500">Racha</dt>
            <dd className="font-display mt-1 text-[1.75rem]">
              {streak}
              <span className="label ml-1 text-neutral-500">sem</span>
            </dd>
          </div>
        </dl>
      </div>
    </section>
  );
}

/** Today's food: calories, macros, the current meal and a recipe idea. */
function FoodToday({ now }: { now: number }) {
  const day = dayKey(now);
  const entries = useLiveQuery(() => db.mealEntries.where('day').equals(day).toArray(), [day]);
  const { targets, loaded } = useNutrition();
  const { ratings, custom } = useRecipePrefs();
  const [adding, setAdding] = useState<Meal | null>(null);
  if (!entries || !loaded) return <div className="panel mb-6 h-72" aria-hidden="true" />;

  const eaten = totalOf(entries);
  const meal = mealForHour(new Date(now).getHours());
  const mealKcal = totalOf(entries.filter((e) => e.meal === meal)).kcal;
  const idea = targets
    ? suggestRecipes(
        recipesWithMacros(custom).filter((r) => (ratings[r.key]?.stars ?? 3) >= 3),
        remaining(targets, eaten),
        meal,
        1,
      )[0]
    : undefined;

  return (
    <section className="mb-6">
      <SectionTitle>Hoy comes</SectionTitle>
      <div className="panel">
        {targets ? (
          <Link to="/dieta" className="flex items-center gap-4 p-4 active:bg-surface-2">
            <KcalDial value={eaten.kcal} target={targets.kcal} small />
            <div className="flex min-w-0 flex-1 flex-col gap-2.5">
              {(
                [
                  ['Proteína', 'protein'],
                  ['Carbos', 'carbs'],
                  ['Grasa', 'fat'],
                ] as const
              ).map(([label, key]) => (
                <div key={key}>
                  <p className="label mb-1 flex justify-between text-neutral-500">
                    <span className="flex items-center gap-1.5">
                      <span className="size-2" style={{ background: MACRO_COLORS[key] }} />
                      {label}
                    </span>
                    <span className="text-neutral-300">
                      {formatInt(eaten[key])}/{formatInt(targets[key])} g
                    </span>
                  </p>
                  <MacroBar value={eaten[key]} target={targets[key]} color={MACRO_COLORS[key]} />
                </div>
              ))}
            </div>
          </Link>
        ) : (
          <div className="p-4">
            <p className="flex items-baseline gap-2">
              <span className="font-display text-[2.75rem]">{formatInt(eaten.kcal)}</span>
              <span className="label text-neutral-500">kcal hoy</span>
            </p>
            <Link
              to="/dieta/objetivos"
              className="label mt-2 inline-block text-white underline underline-offset-4"
            >
              Calcula tus objetivos
            </Link>
          </div>
        )}

        <div className="border-t border-line px-4 pt-3 pb-4">
          <div className="flex items-center justify-between gap-2">
            <p className="label text-neutral-500">
              Toca · <span className="text-white">{MEAL_LABELS[meal]}</span>
              {mealKcal > 0 && <span> · {formatInt(mealKcal)} kcal apuntadas</span>}
            </p>
            <button
              type="button"
              onClick={() => setAdding(meal)}
              className="label -mr-2 flex min-h-11 items-center gap-1 px-2 text-white"
              aria-label={`Añadir a ${MEAL_LABELS[meal].toLowerCase()}`}
            >
              <PlusIcon className="size-4" /> Añadir
            </button>
          </div>
          {idea && (
            <Link
              to={`/dieta/recetas/${idea.key}`}
              className="mt-1 flex items-center gap-3 rounded-sm border border-line-strong px-3 py-2.5 active:bg-surface-2"
            >
              <span className="min-w-0 flex-1">
                <span className="label block text-neutral-500">Idea</span>
                <span className="font-cond block truncate text-lg leading-tight font-bold">
                  {idea.name}
                </span>
                <span className="label mt-0.5 block text-neutral-500">
                  {formatInt(idea.perServing.kcal)} kcal · {formatInt(idea.perServing.protein)} g
                  prot. · {idea.minutes} min
                </span>
              </span>
              <ChevronRightIcon className="size-5 shrink-0 text-neutral-500" />
            </Link>
          )}
        </div>
      </div>
      {adding && <AddFoodSheet day={day} meal={adding} onClose={() => setAdding(null)} />}
    </section>
  );
}

/** Weekly body map with the most trained muscles. */
function BodyWeek() {
  const counts = useMuscleCounts(7);
  if (!counts) return <div className="panel mb-6 h-64" aria-hidden="true" />;
  const top = [...MUSCLES]
    .filter((m) => counts[m] > 0)
    .sort((a, b) => counts[b] - counts[a])
    .slice(0, 5);
  const max = top.length ? counts[top[0]!] : 1;

  return (
    <section className="mb-6">
      <SectionTitle>Tu cuerpo · 7 días</SectionTitle>
      <Link to="/progreso" className="panel grid grid-cols-[1.15fr_1fr] active:bg-surface-2">
        <div className="border-r border-line p-3">
          <BodyMap counts={counts} compact />
        </div>
        <div className="flex flex-col p-3">
          <p className="label text-neutral-500">Más trabajado</p>
          {top.length === 0 ? (
            <p className="mt-2 text-sm text-neutral-500">Aún nada esta semana.</p>
          ) : (
            <ol className="mt-2 flex flex-col gap-2.5">
              {top.map((m) => (
                <li key={m}>
                  <p className="mb-1 flex items-baseline justify-between gap-2 text-sm">
                    <span className="truncate">{MUSCLE_LABELS[m]}</span>
                    <span className="font-cond font-bold">{formatNumber(counts[m])}</span>
                  </p>
                  <span className="block h-1 bg-line-strong">
                    <span
                      className="block h-full bg-accent"
                      style={{ width: `${(counts[m] / max) * 100}%` }}
                    />
                  </span>
                </li>
              ))}
            </ol>
          )}
          <span className="label mt-auto flex items-center gap-1 pt-3 text-neutral-400">
            Series por músculo <ChevronRightIcon className="size-3.5" />
          </span>
        </div>
      </Link>
    </section>
  );
}

/** Tiny line of the last month's body weight. */
function Sparkline({ points }: { points: { date: number; kg: number }[] }) {
  if (points.length < 2) return null;
  const w = 100;
  const h = 28;
  const xs = points.map((p) => p.date);
  const ys = points.map((p) => p.kg);
  const [x0, x1] = [Math.min(...xs), Math.max(...xs)];
  const [y0, y1] = [Math.min(...ys), Math.max(...ys)];
  const px = (x: number) => ((x - x0) / (x1 - x0 || 1)) * w;
  const py = (y: number) => h - 2 - ((y - y0) / (y1 - y0 || 1)) * (h - 4);
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${px(p.date)},${py(p.kg)}`).join(' ');
  const last = points.at(-1)!;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="mt-2 h-7 w-full" aria-hidden="true">
      <path
        d={d}
        fill="none"
        stroke="#c6f432"
        strokeWidth="1.5"
        vectorEffect="non-scaling-stroke"
      />
      <circle cx={px(last.date)} cy={py(last.kg)} r="2.5" fill="#c6f432" />
    </svg>
  );
}

/** Last workout and body weight, side by side. */
function LastAndWeight({ data }: { data: TrainingData }) {
  const last = [...data.workouts]
    .filter((w) => w.finishedAt !== undefined)
    .sort((a, b) => b.date - a.date)[0];
  const summary = last ? workoutSummary(data.sets.filter((s) => s.workoutId === last.id)) : null;
  const weight = weightTrend(data.bodyLogs);

  return (
    <section className="mb-6 grid grid-cols-2 gap-px overflow-hidden rounded-md border border-line bg-line">
      <div className="flex flex-col bg-surface">
        {last && summary ? (
          <>
            <Link to={`/historial/${last.id}`} className="flex-1 p-3 active:bg-surface-2">
              <p className="label text-neutral-500">Último · {formatShortDate(last.date)}</p>
              <p className="font-cond mt-1.5 truncate text-lg leading-tight font-bold">
                {last.title ?? 'Entreno libre'}
              </p>
              <p className="label mt-1 text-neutral-500">
                {plural(summary.setCount, 'serie')} · {formatVolume(summary.volume)}
              </p>
            </Link>
            <button
              type="button"
              onClick={() => void repo.repeatWorkout(last.id)}
              className="label min-h-11 border-t border-line text-neutral-300 active:bg-surface-2"
            >
              Repetir
            </button>
          </>
        ) : (
          <p className="p-3 text-sm text-neutral-500">Tu primer entreno aparecerá aquí.</p>
        )}
      </div>
      <Link to="/progreso" className="flex flex-col bg-surface p-3 active:bg-surface-2">
        <p className="label text-neutral-500">Peso corporal</p>
        {weight ? (
          <>
            <p className="font-display mt-1.5 text-[1.9rem]">
              {formatNumber(weight.latest.kg)}
              <span className="label ml-1 text-neutral-500">kg</span>
            </p>
            {weight.delta !== null && (
              <p className="label text-neutral-400">
                {weight.delta === 0 ? '=' : weight.delta > 0 ? '▲' : '▼'}{' '}
                {formatNumber(Math.abs(weight.delta))} kg · 30 días
              </p>
            )}
            <Sparkline points={weight.points} />
          </>
        ) : (
          <p className="label mt-2 text-white underline underline-offset-4">Registrar peso</p>
        )}
      </Link>
    </section>
  );
}

export function TrainingWidgets({ now }: { now: number }) {
  const data = useTrainingData();
  if (!data) return <div className="panel mb-6 h-44" aria-hidden="true" />;
  // A brand-new user gets no week full of zeros.
  if (data.workouts.length === 0) return null;
  return <WeekStrip data={data} now={now} />;
}

export function BottomWidgets({ now }: { now: number }) {
  const data = useTrainingData();
  return (
    <>
      <FoodToday now={now} />
      <BodyWeek />
      {data && <LastAndWeight data={data} />}
    </>
  );
}

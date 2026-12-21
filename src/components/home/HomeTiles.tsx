import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db/db';
import { repo } from '../../db/repo';
import type { Transaction } from '../../db/types';
import { useMuscleCounts } from '../../hooks/useMuscleCounts';
import { useNutrition } from '../../hooks/useNutrition';
import { useTrainingData, type TrainingData } from '../../hooks/useTrainingData';
import { workoutSummary } from '../../lib/calculations';
import { dayKey } from '../../lib/days';
import { formatInt, formatNumber, formatShortDate, plural } from '../../lib/format';
import { formatEuros, periodRange, totals } from '../../lib/money';
import { MUSCLES, MUSCLE_LABELS } from '../../lib/muscles';
import { MACRO_COLORS, totalOf } from '../../lib/nutrition';
import { isoWeek, trainingCalendar, weekStreak, weightTrend } from '../../lib/stats';
import BodyMap from '../BodyMap';
import { KcalDial } from '../diet/MacroSummary';
import {
  BasketIcon,
  BookIcon,
  ChartIcon,
  ChevronRightIcon,
  DumbbellIcon,
  HistoryIcon,
  ListIcon,
  SettingsIcon,
  TargetIcon,
} from '../icons';
import { SectionTitle } from '../ui';
import GoalsTile from './GoalsTile';

const WEEKDAY_LETTERS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
const NEGATIVE = '#eb6263';

/** Tile header: mono label and a small arrow, so every tile reads as "tap to open". */
function Head({ children }: { children: ReactNode }) {
  return (
    <span className="label flex items-center justify-between gap-2 text-neutral-500">
      <span className="truncate">{children}</span>
      <ChevronRightIcon className="size-3.5 shrink-0 text-neutral-600" />
    </span>
  );
}

const tile = 'panel flex min-w-0 flex-col p-3 active:bg-surface-2';

function WeekTile({ data, now }: { data: TrainingData; now: number }) {
  const week = trainingCalendar(data.workouts, data.sets, now, 1)[0]!;
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  const trained = week.filter((d) => d.sets > 0).length;
  const goal = data.routines[0]?.days.length ?? 3;
  const streak = weekStreak(data.workouts, data.sets, now);
  return (
    <Link to="/historial" className={`${tile} col-span-2`} aria-label="Esta semana: ver historial">
      <Head>Semana {isoWeek(now)}</Head>
      <div className="mt-2 flex items-end justify-between gap-3">
        <p className="font-display text-[2.6rem] leading-none">
          {trained}
          <span className="text-neutral-600">/{goal}</span>
          <span className="label ml-2 text-neutral-500">entrenos</span>
        </p>
        <p className="label pb-1 text-right text-neutral-400">
          Racha <span className="font-cond text-base font-bold text-white">{streak}</span> sem
        </p>
      </div>
      <ol className="mt-3 grid grid-cols-7 gap-1" aria-hidden="true">
        {week.map((d, i) => {
          const isToday = d.date === today.getTime();
          const done = d.sets > 0;
          return (
            <li key={d.date} className="flex flex-col items-center gap-1">
              <span
                className={`h-2 w-full rounded-[1px] ${
                  done
                    ? 'bg-accent'
                    : isToday
                      ? 'border border-neutral-300'
                      : d.inRange
                        ? 'bg-line-strong'
                        : 'border border-dashed border-line-strong'
                }`}
              />
              <span
                className={`label text-[0.5625rem] ${isToday ? 'text-white' : 'text-neutral-600'}`}
              >
                {WEEKDAY_LETTERS[i]}
              </span>
            </li>
          );
        })}
      </ol>
    </Link>
  );
}

function FoodTile({ now }: { now: number }) {
  const day = dayKey(now);
  const entries = useLiveQuery(() => db.mealEntries.where('day').equals(day).toArray(), [day]);
  const { targets, loaded } = useNutrition();
  if (!entries || !loaded) return <div className={`${tile} h-48`} aria-hidden="true" />;
  const eaten = totalOf(entries);
  return (
    <Link to="/dieta" className={tile} aria-label="Dieta de hoy">
      <Head>Dieta</Head>
      {targets ? (
        <>
          <div className="mt-2 flex justify-center">
            <KcalDial value={eaten.kcal} target={targets.kcal} small />
          </div>
          <div className="mt-2 flex gap-1" aria-hidden="true">
            {(['protein', 'carbs', 'fat'] as const).map((k) => (
              <span key={k} className="h-1 flex-1 bg-line-strong">
                <span
                  className="block h-full"
                  style={{
                    width: `${Math.min(100, (eaten[k] / (targets[k] || 1)) * 100)}%`,
                    background: MACRO_COLORS[k],
                  }}
                />
              </span>
            ))}
          </div>
          <p className="label mt-1.5 text-neutral-500">
            {formatInt(eaten.protein)}/{formatInt(targets.protein)} g prot.
          </p>
        </>
      ) : (
        <>
          <p className="font-display mt-2 text-[2.6rem] leading-none">{formatInt(eaten.kcal)}</p>
          <p className="label mt-1 text-neutral-500">kcal hoy</p>
          <p className="label mt-auto pt-3 text-white underline underline-offset-4">
            Calcula tus objetivos
          </p>
        </>
      )}
    </Link>
  );
}

function MoneyTile({ now }: { now: number }) {
  const today = dayKey(now);
  const month = periodRange('month', today);
  const txs = useLiveQuery(
    () =>
      db.transactions.where('day').between(month.from, month.to, true, true).toArray() as Promise<
        Transaction[]
      >,
    [month.from, month.to],
  );
  if (!txs) return <div className={`${tile} h-48`} aria-hidden="true" />;
  const spentToday = totals(txs.filter((t) => t.day === today)).expense;
  const m = totals(txs);
  return (
    <Link
      to="/calendario/gastos"
      className={tile}
      aria-label={`Gastado hoy ${formatEuros(spentToday)}. Ver gastos`}
    >
      <Head>Gastos</Head>
      <p className="label mt-3 text-neutral-500">Hoy</p>
      <p className="font-display mt-1 text-[2.1rem] leading-none break-all">
        {formatEuros(spentToday)}
      </p>
      <div className="mt-auto border-t border-line pt-2.5">
        <p className="label text-neutral-500">Balance del mes</p>
        <p
          className="font-cond mt-0.5 text-xl font-bold"
          style={{
            color: m.balance > 0 ? 'var(--color-accent)' : m.balance < 0 ? NEGATIVE : undefined,
          }}
        >
          {formatEuros(m.balance, true)}
        </p>
      </div>
    </Link>
  );
}

function BodyTile() {
  const counts = useMuscleCounts(7);
  if (!counts) return <div className={`${tile} row-span-2`} aria-hidden="true" />;
  const top = [...MUSCLES].filter((m) => counts[m] > 0).sort((a, b) => counts[b] - counts[a]);
  return (
    <Link
      to="/progreso?tab=muscles"
      className={`${tile} row-span-2`}
      aria-label="Tu cuerpo esta semana"
    >
      <Head>Cuerpo · 7 días</Head>
      {/* Decorative here: the map's own taps would fight with the link. */}
      <div className="pointer-events-none mt-2 flex-1" aria-hidden="true">
        <BodyMap counts={counts} compact />
      </div>
      <p className="label mt-2 text-neutral-500">Más trabajado</p>
      <p className="font-cond truncate text-lg leading-tight font-bold">
        {top[0] ? MUSCLE_LABELS[top[0]] : 'Aún nada'}
      </p>
    </Link>
  );
}

function Sparkline({ points }: { points: { date: number; kg: number }[] }) {
  if (points.length < 2) return null;
  const w = 100;
  const h = 24;
  const xs = points.map((p) => p.date);
  const ys = points.map((p) => p.kg);
  const [x0, x1] = [Math.min(...xs), Math.max(...xs)];
  const [y0, y1] = [Math.min(...ys), Math.max(...ys)];
  const px = (x: number) => ((x - x0) / (x1 - x0 || 1)) * w;
  const py = (y: number) => h - 2 - ((y - y0) / (y1 - y0 || 1)) * (h - 4);
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${px(p.date)},${py(p.kg)}`).join(' ');
  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      preserveAspectRatio="none"
      className="mt-2 h-6 w-full"
      aria-hidden="true"
    >
      <path
        d={d}
        fill="none"
        stroke="#c6f432"
        strokeWidth="1.5"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

function WeightTile({ data }: { data: TrainingData }) {
  const weight = weightTrend(data.bodyLogs);
  return (
    <Link to="/progreso?tab=body" className={tile} aria-label="Peso corporal">
      <Head>Peso</Head>
      {weight ? (
        <>
          <p className="font-display mt-2 text-[2.1rem] leading-none">
            {formatNumber(weight.latest.kg)}
            <span className="label ml-1 text-neutral-500">kg</span>
          </p>
          {weight.delta !== null && (
            <p className="label mt-1 text-neutral-400">
              {weight.delta === 0 ? '=' : weight.delta > 0 ? '▲' : '▼'}{' '}
              {formatNumber(Math.abs(weight.delta))} kg · 30 d
            </p>
          )}
          <Sparkline points={weight.points} />
        </>
      ) : (
        <p className="mt-2 text-sm text-neutral-400">Apunta tu peso para ver la tendencia.</p>
      )}
    </Link>
  );
}

function LastTile({ data }: { data: TrainingData }) {
  const last = [...data.workouts]
    .filter((w) => w.finishedAt !== undefined)
    .sort((a, b) => b.date - a.date)[0];
  if (!last) {
    return (
      <Link to="/historial" className={tile}>
        <Head>Último entreno</Head>
        <p className="mt-2 text-sm text-neutral-400">Tu primer entreno aparecerá aquí.</p>
      </Link>
    );
  }
  const summary = workoutSummary(data.sets.filter((s) => s.workoutId === last.id));
  return (
    <div className="panel flex min-w-0 flex-col">
      <Link to={`/historial/${last.id}`} className="flex-1 p-3 active:bg-surface-2">
        <Head>Último · {formatShortDate(last.date)}</Head>
        <p className="font-cond mt-1.5 truncate text-lg leading-tight font-bold">
          {last.title ?? 'Entreno libre'}
        </p>
        <p className="label mt-0.5 text-neutral-500">{plural(summary.setCount, 'serie')}</p>
      </Link>
      <button
        type="button"
        onClick={() => void repo.repeatWorkout(last.id)}
        className="label min-h-10 border-t border-line text-neutral-300 active:bg-surface-2"
      >
        Repetir
      </button>
    </div>
  );
}

const SHORTCUTS = [
  { to: '/rutinas', label: 'Rutinas', Icon: ListIcon },
  { to: '/historial', label: 'Historial', Icon: HistoryIcon },
  { to: '/progreso', label: 'Progreso', Icon: ChartIcon },
  { to: '/ajustes/ejercicios', label: 'Ejercicios', Icon: DumbbellIcon },
  { to: '/dieta/recetas', label: 'Recetas', Icon: BookIcon },
  { to: '/dieta/alimentos', label: 'Alimentos', Icon: BasketIcon },
  { to: '/metas', label: 'Metas', Icon: TargetIcon },
  { to: '/ajustes', label: 'Ajustes', Icon: SettingsIcon },
];

/** Summary tiles + every other screen one tap away. */
export default function HomeTiles({ now }: { now: number }) {
  const data = useTrainingData();
  return (
    <>
      <section aria-label="Resumen" className="grid grid-cols-2 gap-2">
        {data ? <WeekTile data={data} now={now} /> : <div className={`${tile} col-span-2 h-32`} />}
        <FoodTile now={now} />
        <MoneyTile now={now} />
        <BodyTile />
        {data && <WeightTile data={data} />}
        {data && <LastTile data={data} />}
        <GoalsTile now={now} />
      </section>

      <section className="mt-8" aria-label="Todo">
        <SectionTitle>Todo</SectionTitle>
        <nav className="grid grid-cols-4 gap-px overflow-hidden rounded-md border border-line bg-line">
          {SHORTCUTS.map(({ to, label, Icon }) => (
            <Link
              key={to}
              to={to}
              className="flex aspect-square flex-col items-center justify-center gap-2 bg-surface active:bg-surface-2"
            >
              <Icon className="size-6 text-neutral-200" strokeWidth={1.7} />
              <span className="label text-[0.625rem] text-neutral-400">{label}</span>
            </Link>
          ))}
        </nav>
      </section>
    </>
  );
}

import { Link } from 'react-router-dom';
import type { Macros } from '../../db/types';
import { formatInt } from '../../lib/format';
import { Card } from '../ui';

function Bar({ value, target }: { value: number; target: number }) {
  const pct = target > 0 ? Math.min(100, (value / target) * 100) : 0;
  return (
    <div className="h-1 overflow-hidden bg-line-strong">
      <div className="h-full bg-white transition-[width]" style={{ width: `${pct}%` }} />
    </div>
  );
}

const TICKS = 60;

/** Calories dial: one tick per 1/60 of the target, lit as you eat; the centre shows what is left. */
function Ring({ value, target }: { value: number; target: number }) {
  const lit = target > 0 ? Math.round(Math.min(1, value / target) * TICKS) : 0;
  const left = target - value;
  return (
    <div className="relative size-40 shrink-0">
      <svg viewBox="0 0 120 120" className="size-full" aria-hidden="true">
        {Array.from({ length: TICKS }, (_, i) => {
          const major = i % 5 === 0;
          return (
            <line
              key={i}
              x1="60"
              y1={major ? 3 : 5}
              x2="60"
              y2="14"
              stroke={i < lit ? '#fafafa' : '#2e2e2e'}
              strokeWidth={major ? 2 : 1.4}
              transform={`rotate(${(i * 360) / TICKS} 60 60)`}
            />
          );
        })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-display text-[2.6rem]">{formatInt(Math.abs(left))}</span>
        <span className="label mt-1 text-neutral-500">
          {left >= 0 ? 'kcal restantes' : 'kcal de más'}
        </span>
      </div>
    </div>
  );
}

const MACROS = [
  { key: 'protein', label: 'Proteína' },
  { key: 'carbs', label: 'Carbohidratos' },
  { key: 'fat', label: 'Grasa' },
] as const;

/** Eaten vs. daily target: calories and the three macros. */
export default function MacroSummary({ eaten, target }: { eaten: Macros; target: Macros | null }) {
  if (!target) {
    return (
      <Card className="mb-5">
        <p className="label text-neutral-500">Hoy llevas</p>
        <p className="mt-2 flex items-baseline gap-2">
          <span className="font-display text-[3.5rem]">{formatInt(eaten.kcal)}</span>
          <span className="label text-neutral-500">kcal</span>
        </p>
        <p className="label mt-2 text-neutral-500">
          Proteína {formatInt(eaten.protein)} g · Carbohidratos {formatInt(eaten.carbs)} g · Grasa{' '}
          {formatInt(eaten.fat)} g
        </p>
        <Link
          to="/dieta/objetivos"
          className="font-cond mt-4 flex min-h-12 items-center justify-center rounded-sm bg-accent text-[1.0625rem] font-bold tracking-[0.06em] text-ink uppercase"
        >
          Calcular mis objetivos
        </Link>
      </Card>
    );
  }

  return (
    <Card className="mb-5">
      <Link
        to="/dieta/objetivos"
        className="flex items-center gap-5"
        aria-label="Calorías del día. Editar objetivos"
      >
        <Ring value={eaten.kcal} target={target.kcal} />
        <dl className="flex min-w-0 flex-1 flex-col gap-3">
          <div className="border-b border-line pb-3">
            <dt className="label text-neutral-500">Comido</dt>
            <dd className="font-cond text-[1.75rem] leading-tight font-bold">
              {formatInt(eaten.kcal)}
              <span className="label ml-1 text-neutral-500">kcal</span>
            </dd>
          </div>
          <div>
            <dt className="label text-neutral-500">Objetivo</dt>
            <dd className="font-cond text-[1.75rem] leading-tight font-bold">
              {formatInt(target.kcal)}
              <span className="label ml-1 text-neutral-500">kcal</span>
            </dd>
          </div>
        </dl>
      </Link>
      <div className="mt-5 grid grid-cols-3 gap-4 border-t border-line pt-4">
        {MACROS.map(({ key, label }) => (
          <div key={key}>
            <p className="label text-neutral-500">{label}</p>
            <p className="font-cond mt-1 mb-2 text-xl font-bold">
              {formatInt(eaten[key])}
              <span className="label ml-1 font-normal text-neutral-500">
                / {formatInt(target[key])} g
              </span>
            </p>
            <Bar value={eaten[key]} target={target[key]} />
          </div>
        ))}
      </div>
    </Card>
  );
}

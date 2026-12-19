import { Link } from 'react-router-dom';
import type { Macros } from '../../db/types';
import { formatInt } from '../../lib/format';
import { Card } from '../ui';

function Bar({ value, target }: { value: number; target: number }) {
  const pct = target > 0 ? Math.min(100, (value / target) * 100) : 0;
  return (
    <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
      <div
        className="h-full rounded-full bg-white transition-[width]"
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

/** Calories ring: fills as you eat; the centre shows what is left. */
function Ring({ value, target }: { value: number; target: number }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  const pct = target > 0 ? Math.min(1, value / target) : 0;
  const left = target - value;
  return (
    <div className="relative size-36 shrink-0">
      <svg viewBox="0 0 120 120" className="size-full -rotate-90" aria-hidden="true">
        <circle
          cx="60"
          cy="60"
          r={r}
          fill="none"
          stroke="rgb(255 255 255 / 0.08)"
          strokeWidth="10"
        />
        <circle
          cx="60"
          cy="60"
          r={r}
          fill="none"
          stroke="white"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={`${c * pct} ${c}`}
          className="transition-[stroke-dasharray] duration-500"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-[1.7rem] leading-none font-bold tabular-nums">
          {formatInt(Math.abs(left))}
        </span>
        <span className="mt-1 text-xs text-neutral-400">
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
        <p className="text-sm text-neutral-400">Hoy llevas</p>
        <p className="text-4xl font-bold tabular-nums">
          {formatInt(eaten.kcal)}{' '}
          <span className="text-base font-normal text-neutral-400">kcal</span>
        </p>
        <p className="mt-1 text-sm text-neutral-400">
          Proteína {formatInt(eaten.protein)} g · Carbohidratos {formatInt(eaten.carbs)} g · Grasa{' '}
          {formatInt(eaten.fat)} g
        </p>
        <Link
          to="/dieta/objetivos"
          className="mt-4 flex min-h-12 items-center justify-center rounded-2xl bg-accent font-semibold text-neutral-950"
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
          <div>
            <dt className="text-xs text-neutral-400">Comido</dt>
            <dd className="text-xl font-semibold tabular-nums">
              {formatInt(eaten.kcal)}{' '}
              <span className="text-sm font-normal text-neutral-400">kcal</span>
            </dd>
          </div>
          <div>
            <dt className="text-xs text-neutral-400">Objetivo</dt>
            <dd className="text-xl font-semibold tabular-nums">
              {formatInt(target.kcal)}{' '}
              <span className="text-sm font-normal text-neutral-400">kcal</span>
            </dd>
          </div>
        </dl>
      </Link>
      <div className="mt-5 grid grid-cols-3 gap-4">
        {MACROS.map(({ key, label }) => (
          <div key={key}>
            <p className="text-xs text-neutral-400">{label}</p>
            <p className="mb-1.5 text-sm font-semibold tabular-nums">
              {formatInt(eaten[key])}
              <span className="font-normal text-neutral-500"> / {formatInt(target[key])} g</span>
            </p>
            <Bar value={eaten[key]} target={target[key]} />
          </div>
        ))}
      </div>
    </Card>
  );
}

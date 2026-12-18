import { Link } from 'react-router-dom';
import type { Macros } from '../../db/types';
import { formatInt } from '../../lib/format';
import { Card } from '../ui';

function Bar({ value, target, thick }: { value: number; target: number; thick?: boolean }) {
  const pct = target > 0 ? Math.min(100, (value / target) * 100) : 0;
  return (
    <div className={`overflow-hidden rounded-full bg-surface-2 ${thick ? 'h-3' : 'h-2'}`}>
      <div className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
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
      <Card className="mb-4">
        <p className="text-3xl font-bold tabular-nums">
          {formatInt(eaten.kcal)}{' '}
          <span className="text-base font-normal text-neutral-400">kcal</span>
        </p>
        <p className="mt-1 text-sm text-neutral-400">
          P {formatInt(eaten.protein)} g · C {formatInt(eaten.carbs)} g · G {formatInt(eaten.fat)} g
        </p>
        <Link
          to="/dieta/objetivos"
          className="mt-3 flex min-h-11 items-center justify-center rounded-xl bg-accent font-semibold text-neutral-950"
        >
          Calcular mis objetivos
        </Link>
      </Card>
    );
  }

  const left = target.kcal - eaten.kcal;
  return (
    <Card className="mb-4">
      <Link to="/dieta/objetivos" className="block" aria-label="Calorías del día. Editar objetivos">
        <div className="mb-2 flex items-end justify-between gap-2">
          <p className="text-3xl font-bold tabular-nums">
            {formatInt(eaten.kcal)}
            <span className="text-base font-normal text-neutral-400">
              {' '}
              / {formatInt(target.kcal)} kcal
            </span>
          </p>
          <p className="pb-1 text-right text-sm text-neutral-300">
            {left >= 0 ? `Quedan ${formatInt(left)}` : `${formatInt(-left)} de más`}
          </p>
        </div>
        <Bar value={eaten.kcal} target={target.kcal} thick />
      </Link>
      <div className="mt-4 grid grid-cols-3 gap-3">
        {MACROS.map(({ key, label }) => (
          <div key={key}>
            <p className="text-xs text-neutral-400">{label}</p>
            <p className="mb-1 text-sm font-semibold tabular-nums">
              {formatInt(eaten[key])}
              <span className="font-normal text-neutral-400"> / {formatInt(target[key])} g</span>
            </p>
            <Bar value={eaten[key]} target={target[key]} />
          </div>
        ))}
      </div>
    </Card>
  );
}

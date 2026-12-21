import { Link } from 'react-router-dom';
import { useGoals } from '../../hooks/useGoals';
import { goalStatus } from '../../lib/goals';
import GoalCard from '../goals/GoalCard';
import { ChevronRightIcon } from '../icons';

/** Up to three goals in progress, with their bars. */
export default function GoalsTile({ now }: { now: number }) {
  const ctx = useGoals();
  if (!ctx) return <div className="panel col-span-2 h-32" aria-hidden="true" />;
  const statuses = ctx.goals.map((g) => goalStatus(g, ctx.data, ctx.exercises, now));
  const active = statuses.filter((s) => !s.done);
  const done = statuses.length - active.length;
  return (
    <Link
      to="/metas"
      aria-label="Metas"
      className="panel col-span-2 flex flex-col p-3 active:bg-surface-2"
    >
      <span className="label flex items-center justify-between text-neutral-500">
        <span>
          Metas{statuses.length > 0 && ` · ${active.length} en marcha`}
          {done > 0 && ` · ${done} conseguida${done === 1 ? '' : 's'}`}
        </span>
        <ChevronRightIcon className="size-3.5 text-neutral-600" />
      </span>
      {active.length === 0 ? (
        <p className="mt-2 text-sm text-neutral-400">
          {statuses.length === 0
            ? 'Ponte una meta: «Press banca 100 kg», «Bajar a 75 kg», «Ahorrar 500 €».'
            : '¡Todas conseguidas! Ponte otra.'}
        </p>
      ) : (
        <div className="mt-3 flex flex-col gap-4">
          {active.slice(0, 3).map((s, i) => (
            <GoalCard key={i} status={s} compact />
          ))}
          {active.length > 3 && <p className="label text-neutral-500">+{active.length - 3} más</p>}
        </div>
      )}
    </Link>
  );
}

import { useState } from 'react';
import BackLink from '../components/BackLink';
import GoalCard from '../components/goals/GoalCard';
import GoalEditor from '../components/goals/GoalEditor';
import { PlusIcon } from '../components/icons';
import { Button, PageHeader, SectionTitle } from '../components/ui';
import type { Goal } from '../db/types';
import { useGoals } from '../hooks/useGoals';
import { useNow } from '../hooks/useNow';
import { dayKey } from '../lib/days';
import { goalStatus } from '../lib/goals';

export default function GoalsPage() {
  const now = useNow(60_000);
  const ctx = useGoals();
  const [editing, setEditing] = useState<{ goal?: Goal } | null>(null);
  if (!ctx) return null;

  const rows = ctx.goals.map((g) => ({
    goal: g,
    status: goalStatus(g, ctx.data, ctx.exercises, now),
  }));
  const active = rows.filter((r) => !r.status.done);
  const done = rows.filter((r) => r.status.done);

  const list = (items: typeof rows) => (
    <ul className="panel divide-y divide-line">
      {items.map(({ goal, status }) => (
        <li key={goal.id}>
          <button
            type="button"
            onClick={() => setEditing({ goal })}
            className="block w-full p-4 text-left active:bg-surface-2"
          >
            <GoalCard status={status} />
          </button>
        </li>
      ))}
    </ul>
  );

  return (
    <>
      <BackLink to="/" label="Hoy" />
      <PageHeader
        title="Metas"
        subtitle="Se rellenan solas con lo que apuntas"
        action={
          <Button variant="primary" onClick={() => setEditing({})} className="min-h-11 px-3">
            <PlusIcon className="size-5" /> Nueva
          </Button>
        }
      />

      {rows.length === 0 ? (
        <div className="rounded-sm border border-dashed border-line-strong px-4 py-8 text-center text-neutral-400">
          <p>
            Ponte una meta: «Press banca 100 kg», «Bajar a 75 kg», «Ahorrar 500 €» o «12 entrenos
            este mes».
          </p>
          <Button variant="primary" className="mt-4" onClick={() => setEditing({})}>
            Crear mi primera meta
          </Button>
        </div>
      ) : (
        <>
          {active.length > 0 && (
            <section>
              <SectionTitle>En marcha · {active.length}</SectionTitle>
              {list(active)}
            </section>
          )}
          {done.length > 0 && (
            <section className="mt-8">
              <SectionTitle>Conseguidas · {done.length}</SectionTitle>
              {list(done)}
            </section>
          )}
        </>
      )}

      {editing && (
        <GoalEditor
          goal={editing.goal}
          ctx={ctx}
          today={dayKey(now)}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}

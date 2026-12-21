import SectionHeader from '../components/SectionHeader';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { repo } from '../db/repo';
import { ROUTINE_TEMPLATES } from '../data/routineTemplates';
import { plural } from '../lib/format';
import { TRAINING_GOALS, type TrainingGoal } from '../lib/routineGenerator';
import { Button, Card, SectionTitle } from '../components/ui';
import { BoltIcon, ChevronRightIcon, PlusIcon } from '../components/icons';

export default function RoutinesPage() {
  const navigate = useNavigate();
  const routines = useLiveQuery(() => db.routines.orderBy('name').toArray(), []);
  const [creating, setCreating] = useState(false);

  const createEmpty = async () => {
    setCreating(true);
    const id = await repo.createRoutine('Mi rutina');
    navigate(`/rutinas/${id}`);
  };

  const hasRoutines = (routines?.length ?? 0) > 0;
  const myRoutines = (
    <>
      <SectionTitle>Mis rutinas</SectionTitle>
      <ul className="mb-3 flex flex-col gap-2">
        {routines?.map((r) => (
          <li key={r.id}>
            <Link to={`/rutinas/${r.id}`} className="block">
              <Card className="flex items-center gap-3 active:bg-surface-2">
                <div className="min-w-0 flex-1">
                  <p className="font-cond text-lg font-bold">{r.name}</p>
                  <p className="line-clamp-1 text-sm text-neutral-400">
                    {plural(r.days.length, 'día')} · {r.days.map((d) => d.name).join(' · ')}
                  </p>
                </div>
                <ChevronRightIcon className="size-5 text-neutral-500" />
              </Card>
            </Link>
          </li>
        ))}
      </ul>
      {routines?.length === 0 && (
        <p className="mb-3 text-sm text-neutral-400">
          Aún no tienes rutinas. Copia una plantilla de abajo y adáptala, o crea una desde cero.
        </p>
      )}
      <Button className="w-full" disabled={creating} onClick={() => void createEmpty()}>
        <PlusIcon className="size-5" /> Crear rutina vacía
      </Button>
    </>
  );

  return (
    <>
      <SectionHeader section="entreno" />

      {/* With routines, yours come first; without, the questionnaire does. */}
      {hasRoutines && <section className="mb-8">{myRoutines}</section>}

      <section className="mb-7">
        <SectionTitle>Rutina a medida</SectionTitle>
        <h2 className="font-display text-[2.1rem]">¿Qué quieres conseguir?</h2>
        <p className="mt-2 text-sm text-neutral-400">
          Elige uno o varios objetivos; te preguntamos días, duración, material y molestias y
          creamos la rutina.
        </p>
        {/* A grid with 1px rules between cells. */}
        <div className="mt-4 grid grid-cols-2 gap-px overflow-hidden rounded-md border border-line bg-line">
          {(Object.keys(TRAINING_GOALS) as TrainingGoal[]).map((g, i) => (
            <Link
              key={g}
              to={`/rutinas/crear?objetivo=${g}`}
              className="flex min-h-20 flex-col justify-between bg-surface p-3 active:bg-surface-2"
            >
              <span aria-hidden="true" className="label text-neutral-600">
                {String(i + 1).padStart(2, '0')}
              </span>
              <span>
                <span className="font-cond block text-lg leading-tight font-bold">
                  {TRAINING_GOALS[g].label}
                </span>
                <span className="line-clamp-1 text-xs text-neutral-500">
                  {TRAINING_GOALS[g].hint}
                </span>
              </span>
            </Link>
          ))}
          <Link
            to="/rutinas/crear"
            className="flex min-h-20 flex-col justify-between bg-accent p-3 text-ink active:bg-accent-strong"
          >
            <BoltIcon className="size-4" />
            <span className="font-cond block text-lg leading-tight font-bold uppercase">
              Combinar objetivos
            </span>
          </Link>
        </div>
      </section>

      {!hasRoutines && <section className="mb-8">{myRoutines}</section>}

      <SectionTitle>Plantillas para gimnasio</SectionTitle>
      <ul className="flex flex-col gap-2">
        {ROUTINE_TEMPLATES.map((t) => (
          <li key={t.key}>
            <Link to={`/rutinas/plantilla/${t.key}`} className="block">
              <Card className="active:bg-surface-2">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="font-cond text-lg font-bold">{t.name}</p>
                  <span className="label shrink-0 text-neutral-500">{t.daysPerWeek}</span>
                </div>
                <p className="label mt-0.5 text-neutral-500">{t.level}</p>
                <p className="mt-1 text-sm text-neutral-300">{t.description}</p>
              </Card>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

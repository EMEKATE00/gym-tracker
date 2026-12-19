import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { repo } from '../db/repo';
import { ROUTINE_TEMPLATES } from '../data/routineTemplates';
import { plural } from '../lib/format';
import { TRAINING_GOALS, type TrainingGoal } from '../lib/routineGenerator';
import { Button, Card, PageHeader, SectionTitle } from '../components/ui';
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

  return (
    <>
      <PageHeader title="Rutinas" />

      <section className="mb-7">
        <Card className="bg-gradient-to-br from-white/[0.12] to-white/[0.03]">
          <p className="text-xs font-semibold tracking-[0.12em] text-neutral-400 uppercase">
            Rutina a medida
          </p>
          <h2 className="mt-1 text-xl font-bold">¿Qué quieres conseguir?</h2>
          <p className="mt-1 text-sm text-neutral-400">
            Elige uno o varios objetivos; te preguntamos días, duración, material y molestias y
            creamos la rutina.
          </p>
          <div className="mt-4 grid grid-cols-2 gap-2">
            {(Object.keys(TRAINING_GOALS) as TrainingGoal[]).map((g) => (
              <Link
                key={g}
                to={`/rutinas/crear?objetivo=${g}`}
                className="flex min-h-16 flex-col justify-center rounded-2xl bg-white/[0.06] px-3 py-2 ring-1 ring-white/10 active:bg-white/15"
              >
                <span className="font-semibold">{TRAINING_GOALS[g].label}</span>
                <span className="line-clamp-1 text-xs text-neutral-400">
                  {TRAINING_GOALS[g].hint}
                </span>
              </Link>
            ))}
            <Link
              to="/rutinas/crear"
              className="flex min-h-16 items-center justify-center gap-1.5 rounded-2xl bg-white px-3 font-semibold text-neutral-950 active:bg-neutral-300"
            >
              <BoltIcon className="size-4" /> Combinar
            </Link>
          </div>
        </Card>
      </section>

      <SectionTitle>Mis rutinas</SectionTitle>
      <ul className="mb-3 flex flex-col gap-2">
        {routines?.map((r) => (
          <li key={r.id}>
            <Link to={`/rutinas/${r.id}`} className="block">
              <Card className="flex items-center gap-3 active:bg-surface-2">
                <div className="flex-1">
                  <p className="font-semibold">{r.name}</p>
                  <p className="text-sm text-neutral-400">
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
      <Button className="mb-6 w-full" disabled={creating} onClick={() => void createEmpty()}>
        <PlusIcon className="size-5" /> Crear rutina vacía
      </Button>

      <SectionTitle>Plantillas para gimnasio</SectionTitle>
      <ul className="flex flex-col gap-2">
        {ROUTINE_TEMPLATES.map((t) => (
          <li key={t.key}>
            <Link to={`/rutinas/plantilla/${t.key}`} className="block">
              <Card className="active:bg-surface-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-semibold">{t.name}</p>
                  <span className="shrink-0 text-sm text-neutral-400">{t.daysPerWeek}</span>
                </div>
                <p className="text-sm text-neutral-400">{t.level}</p>
                <p className="mt-1 text-sm text-neutral-300">{t.description}</p>
              </Card>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

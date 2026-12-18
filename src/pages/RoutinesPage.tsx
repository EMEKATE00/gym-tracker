import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { repo } from '../db/repo';
import { ROUTINE_TEMPLATES } from '../data/routineTemplates';
import { plural } from '../lib/format';
import BackLink from '../components/BackLink';
import { Button, Card, PageHeader, SectionTitle } from '../components/ui';
import { ChevronRightIcon, PlusIcon } from '../components/icons';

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
      <BackLink to="/" label="Entreno" />
      <PageHeader title="Rutinas" />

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

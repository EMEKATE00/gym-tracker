import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { findTemplate } from '../data/routineTemplates';
import { seedMusclesFor } from '../db/seed';
import { repo } from '../db/repo';
import { plannedMuscleSets } from '../lib/muscles';
import { formatTarget } from '../lib/routineText';
import BackLink from '../components/BackLink';
import BodyMap from '../components/BodyMap';
import { Button, Card, EmptyState, SectionTitle } from '../components/ui';

export default function TemplatePage() {
  const template = findTemplate(useParams().key ?? '');
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);

  if (!template) {
    return (
      <>
        <BackLink to="/rutinas" label="Rutinas" />
        <EmptyState>Esta plantilla no existe.</EmptyState>
      </>
    );
  }

  const weekly = plannedMuscleSets(
    template.days.flatMap((d) =>
      d.exercises.map(([name, sets]) => ({
        sets,
        ...(seedMusclesFor(name) ?? { primaryMuscles: [], secondaryMuscles: [] }),
      })),
    ),
  );

  const use = async () => {
    setBusy(true);
    const id = await repo.createRoutineFromTemplate(template.key);
    navigate(`/rutinas/${id}`, { replace: true });
  };

  return (
    <>
      <BackLink to="/rutinas" label="Rutinas" />
      <h1 className="text-2xl font-bold">{template.name}</h1>
      <p className="mb-2 text-neutral-400">
        {template.level} · {template.daysPerWeek}
      </p>
      <p className="mb-4 text-neutral-300">{template.description}</p>

      <Button
        variant="primary"
        className="mb-6 min-h-12 w-full text-lg"
        disabled={busy}
        onClick={() => void use()}
      >
        Usar esta rutina
      </Button>

      <div className="flex flex-col gap-3">
        {template.days.map((day) => (
          <Card key={day.name}>
            <p className="mb-2 font-semibold">{day.name}</p>
            <ul className="flex flex-col gap-1 text-sm">
              {day.exercises.map(([name, sets, min, max]) => (
                <li key={name} className="flex justify-between gap-3">
                  <span>{name}</span>
                  <span className="shrink-0 tabular-nums text-neutral-400">
                    {formatTarget({ sets, repsMin: min, repsMax: max })}
                  </span>
                </li>
              ))}
            </ul>
          </Card>
        ))}
      </div>

      <div className="mt-6">
        <SectionTitle>Series por semana</SectionTitle>
        <Card>
          <BodyMap counts={weekly} />
        </Card>
        <p className="mt-2 text-sm text-neutral-500">
          Haciendo cada día una vez por semana. Puedes cambiar ejercicios, series y repeticiones
          después de copiarla.
        </p>
      </div>
    </>
  );
}

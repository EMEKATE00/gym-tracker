import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { repo } from '../db/repo';
import type { Routine } from '../db/types';
import { nextRoutineDayIndex } from '../lib/calculations';
import { Button, Card, SectionTitle } from './ui';
import { ChevronRightIcon } from './icons';

function RoutineCard({ routine, nextIndex }: { routine: Routine; nextIndex: number }) {
  const [showDays, setShowDays] = useState(false);
  const next = routine.days[nextIndex];
  const start = (i: number) => void repo.startWorkoutFromRoutine(routine.id, i);

  return (
    <Card>
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-semibold">{routine.name}</p>
          {next && <p className="text-sm text-neutral-400">Te toca: {next.name}</p>}
        </div>
        <Link
          to={`/rutinas/${routine.id}`}
          className="-mt-2 -mr-2 flex min-h-11 items-center px-2 text-sm text-neutral-400"
        >
          Editar
        </Link>
      </div>
      {next && (
        <Button
          variant="primary"
          className="mt-3 w-full"
          disabled={next.exercises.length === 0}
          onClick={() => start(nextIndex)}
        >
          Empezar {next.name}
        </Button>
      )}
      {routine.days.length > 1 && (
        <>
          <Button
            variant="ghost"
            className="mt-1 w-full text-sm"
            onClick={() => setShowDays((v) => !v)}
          >
            {showDays ? 'Ocultar días' : 'Hacer otro día'}
          </Button>
          {showDays && (
            <div className="mt-1 flex flex-wrap gap-2">
              {routine.days.map((d, i) => (
                <Button key={i} disabled={d.exercises.length === 0} onClick={() => start(i)}>
                  {d.name}
                </Button>
              ))}
            </div>
          )}
        </>
      )}
    </Card>
  );
}

/** "Rutinas" block of the home screen. */
export default function RoutineStart() {
  const data = useLiveQuery(async () => {
    const [routines, workouts] = await Promise.all([
      db.routines.orderBy('name').toArray(),
      db.workouts.toArray(),
    ]);
    return routines.map((r) => ({ routine: r, nextIndex: nextRoutineDayIndex(r, workouts) }));
  }, []);
  if (!data) return null;

  return (
    <section className="mb-4">
      <SectionTitle>Rutinas</SectionTitle>
      <div className="flex flex-col gap-2">
        {data.map(({ routine, nextIndex }) => (
          <RoutineCard key={routine.id} routine={routine} nextIndex={nextIndex} />
        ))}
        <Link to="/rutinas" className="block">
          <Card className="flex min-h-11 items-center justify-between active:bg-surface-2">
            <span className={data.length ? 'text-neutral-300' : 'font-medium'}>
              {data.length ? 'Gestionar rutinas' : 'Elige una rutina prehecha o crea la tuya'}
            </span>
            <ChevronRightIcon className="size-5 text-neutral-500" />
          </Card>
        </Link>
      </div>
    </section>
  );
}

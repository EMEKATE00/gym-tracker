import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { repo } from '../db/repo';
import type { Workout } from '../db/types';
import { workoutSummary } from '../lib/calculations';
import {
  plural,
  formatDate,
  formatVolume,
  fromDateInputValue,
  toDateInputValue,
} from '../lib/format';
import ConfirmDialog from '../components/ConfirmDialog';
import NotesField from '../components/NotesField';
import WorkoutEditor from '../components/WorkoutEditor';
import { Button, EmptyState, inputClass } from '../components/ui';
import { ChevronLeftIcon } from '../components/icons';

export default function WorkoutDetailPage() {
  const id = Number(useParams().id);
  const navigate = useNavigate();
  const [confirmDelete, setConfirmDelete] = useState(false);

  // null = not found
  const workout = useLiveQuery(
    async () => ((await db.workouts.get(id)) as Workout | undefined) ?? null,
    [id],
  );
  const summary = useLiveQuery(
    async () => workoutSummary(await db.sets.where('workoutId').equals(id).toArray()),
    [id],
  );

  const hasActive = useLiveQuery(async () => (await repo.getActiveWorkout()) !== null, []);

  if (workout === undefined) return null;

  return (
    <>
      <Link
        to="/historial"
        className="-ml-2 mb-2 inline-flex min-h-11 items-center gap-1 px-2 text-neutral-400"
      >
        <ChevronLeftIcon className="size-5" /> Historial
      </Link>

      {workout === null ? (
        <EmptyState>Este entreno no existe o se ha borrado.</EmptyState>
      ) : (
        <>
          <h1 className="text-2xl font-bold">{formatDate(workout.date)}</h1>
          {summary && (
            <p className="mb-4 text-neutral-400">
              {plural(summary.exerciseCount, 'ejercicio')} · {plural(summary.setCount, 'serie')} ·{' '}
              {formatVolume(summary.volume)}
            </p>
          )}

          <label className="mb-4 block">
            <span className="label mb-1.5 block text-neutral-500">Fecha</span>
            <input
              type="date"
              value={toDateInputValue(workout.date)}
              onChange={(e) => {
                const date = fromDateInputValue(e.target.value, workout.date);
                if (date !== null) void repo.updateWorkout(workout.id, { date });
              }}
              className={inputClass}
            />
          </label>

          <WorkoutEditor workout={workout} />

          <div className="mt-4">
            <NotesField
              key={workout.id}
              value={workout.notes ?? ''}
              onSave={(notes) => repo.updateWorkout(workout.id, { notes })}
            />
          </div>

          {workout.finishedAt !== undefined && (
            <Button
              className="mt-6 w-full"
              disabled={hasActive}
              onClick={async () => {
                await repo.repeatWorkout(workout.id);
                navigate('/');
              }}
            >
              {hasActive ? 'Termina el entreno en curso para repetir este' : 'Repetir este entreno'}
            </Button>
          )}

          <Button variant="danger" className="mt-2 w-full" onClick={() => setConfirmDelete(true)}>
            Borrar entreno
          </Button>

          {confirmDelete && (
            <ConfirmDialog
              title="¿Borrar este entreno?"
              confirmLabel="Borrar entreno"
              danger
              onConfirm={async () => {
                await repo.deleteWorkout(workout.id);
                navigate('/historial', { replace: true });
              }}
              onCancel={() => setConfirmDelete(false)}
            >
              Se borrarán el entreno y todas sus series. No se puede deshacer.
            </ConfirmDialog>
          )}
        </>
      )}
    </>
  );
}

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { repo } from '../db/repo';
import type { Workout } from '../db/types';
import { workoutExercises, workoutSummary } from '../lib/calculations';
import { plural, formatDate, formatDuration, formatTime, formatVolume } from '../lib/format';
import { useNow } from '../hooks/useNow';
import BackupReminder from '../components/BackupReminder';
import BodyMap from '../components/BodyMap';
import RoutineStart from '../components/RoutineStart';
import { useMuscleCounts } from '../hooks/useMuscleCounts';
import { restTimer, useRestTimer } from '../hooks/useRestTimer';
import { TimerIcon } from '../components/icons';
import ConfirmDialog from '../components/ConfirmDialog';
import NotesField from '../components/NotesField';
import WorkoutEditor from '../components/WorkoutEditor';
import { Button, Card, PageHeader } from '../components/ui';

function ActiveWorkout({ workout }: { workout: Workout }) {
  const now = useNow();
  const [confirm, setConfirm] = useState<'finish' | 'discard' | null>(null);
  const { timer, prefs } = useRestTimer();

  return (
    <>
      <PageHeader title={workout.title ?? 'Entreno en curso'} />
      <div className="-mt-3 mb-4 flex items-center justify-between gap-2">
        <p className="text-neutral-400">
          Empezado a las {formatTime(workout.date)} · {formatDuration(now - workout.date)}
        </p>
        {!timer && (
          <button
            type="button"
            onClick={() => restTimer.start()}
            className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-full bg-white/[0.07] px-3 text-sm font-medium ring-1 ring-white/10 active:bg-white/15"
          >
            <TimerIcon className="size-4" /> Descanso
          </button>
        )}
      </div>
      {!prefs.auto && (
        <p className="-mt-2 mb-4 text-xs text-neutral-500">
          El descanso automático está desactivado en Ajustes.
        </p>
      )}

      <WorkoutEditor workout={workout} onSetLogged={(id, name) => restTimer.afterSet(id, name)} />

      <div className="mt-4">
        <NotesField
          value={workout.notes ?? ''}
          onSave={(notes) => repo.updateWorkout(workout.id, { notes })}
        />
      </div>

      <div className="mt-6 flex flex-col gap-2">
        <Button variant="primary" className="min-h-14 text-lg" onClick={() => setConfirm('finish')}>
          Finalizar entreno
        </Button>
        <Button variant="ghost" onClick={() => setConfirm('discard')}>
          Descartar entreno
        </Button>
      </div>

      {confirm === 'finish' && (
        <ConfirmDialog
          title="¿Finalizar entreno?"
          confirmLabel="Finalizar"
          onConfirm={() => {
            setConfirm(null);
            void repo.finishWorkout(workout.id);
          }}
          onCancel={() => setConfirm(null)}
        >
          Se guardará en el historial. Podrás editarlo después. Si no has registrado ninguna serie,
          se descartará.
        </ConfirmDialog>
      )}
      {confirm === 'discard' && (
        <ConfirmDialog
          title="¿Descartar entreno?"
          confirmLabel="Descartar y borrar series"
          danger
          onConfirm={() => {
            setConfirm(null);
            void repo.deleteWorkout(workout.id);
          }}
          onCancel={() => setConfirm(null)}
        >
          Se borrarán todas las series de este entreno. No se puede deshacer.
        </ConfirmDialog>
      )}
    </>
  );
}

function WeekBodyMap() {
  const counts = useMuscleCounts(7);
  if (!counts) return null;
  return (
    <Card className="mb-4">
      <div className="mb-2 flex items-center justify-between">
        <p className="font-semibold">Esta semana</p>
        <Link to="/progreso" className="flex min-h-11 items-center px-2 text-sm text-neutral-400">
          Ver detalle
        </Link>
      </div>
      <BodyMap counts={counts} />
    </Card>
  );
}

function LastWorkoutCard() {
  const data = useLiveQuery(async () => {
    const all = await db.workouts.orderBy('date').reverse().toArray();
    const last = all.find((w) => w.finishedAt !== undefined);
    if (!last) return null;
    const sets = await db.sets.where('workoutId').equals(last.id).toArray();
    const names = await Promise.all(
      workoutExercises(last, sets).map(async (id) => (await db.exercises.get(id))?.name),
    );
    return {
      workout: last,
      summary: workoutSummary(sets),
      names: names.filter((n): n is string => n !== undefined),
    };
  }, []);
  if (!data) return null;
  const { workout, summary, names } = data;
  return (
    <Card className="mb-4">
      <Link to={`/historial/${workout.id}`} className="block">
        <p className="text-sm text-neutral-400">Último entreno</p>
        <p className="font-semibold">{formatDate(workout.date)}</p>
        <p className="text-sm text-neutral-400">
          {plural(summary.exerciseCount, 'ejercicio')} · {plural(summary.setCount, 'serie')} ·{' '}
          {formatVolume(summary.volume)}
        </p>
        <p className="mt-1 line-clamp-2 text-sm text-neutral-300">{names.join(' · ')}</p>
      </Link>
      <Button className="mt-3 w-full" onClick={() => void repo.repeatWorkout(workout.id)}>
        Repetir este entreno
      </Button>
    </Card>
  );
}

export default function WorkoutPage() {
  // undefined = loading, null = no active workout
  const active = useLiveQuery(() => repo.getActiveWorkout(), []);
  const now = useNow(60_000);
  if (active === undefined) return null;
  if (active) return <ActiveWorkout workout={active} />;

  return (
    <>
      <PageHeader title="Entreno" subtitle={formatDate(now)} />
      <BackupReminder />
      <RoutineStart />
      <Button
        variant="secondary"
        className="mb-6 min-h-14 w-full text-lg"
        onClick={() => void repo.startWorkout()}
      >
        Empezar entreno libre
      </Button>
      <LastWorkoutCard />
      <WeekBodyMap />
    </>
  );
}

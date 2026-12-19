import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { repo } from '../db/repo';
import type { Workout } from '../db/types';
import { workoutExercises, workoutSummary } from '../lib/calculations';
import {
  formatDate,
  formatDuration,
  formatLongDate,
  formatWeekday,
  formatTime,
  formatVolume,
} from '../lib/format';
import { useNow } from '../hooks/useNow';
import BackupReminder from '../components/BackupReminder';
import BodyMap from '../components/BodyMap';
import RoutineStart from '../components/RoutineStart';
import { useMuscleCounts } from '../hooks/useMuscleCounts';
import { restTimer, useRestTimer } from '../hooks/useRestTimer';
import { PlusIcon, TimerIcon } from '../components/icons';
import ConfirmDialog from '../components/ConfirmDialog';
import NotesField from '../components/NotesField';
import WorkoutEditor from '../components/WorkoutEditor';
import { Button, Card, PageHeader, SectionTitle } from '../components/ui';

function ActiveWorkout({ workout }: { workout: Workout }) {
  const now = useNow();
  const [confirm, setConfirm] = useState<'finish' | 'discard' | null>(null);
  const { timer, prefs } = useRestTimer();

  return (
    <>
      <PageHeader title={workout.title ?? 'Entreno en curso'} />
      <div className="-mt-3 mb-5 flex items-center justify-between gap-2 border-y border-line py-1">
        <p className="label text-neutral-400">
          Inicio {formatTime(workout.date)}
          <span className="mx-2 text-neutral-700">/</span>
          <span className="text-white">{formatDuration(now - workout.date)}</span>
        </p>
        {!timer && (
          <button
            type="button"
            onClick={() => restTimer.start()}
            className="label -mr-1 flex min-h-11 shrink-0 items-center gap-1.5 px-1 text-neutral-300 active:text-white"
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

      <div className="mt-8 flex flex-col gap-2">
        <Button variant="primary" className="min-h-14 text-xl" onClick={() => setConfirm('finish')}>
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
    <section className="mb-6">
      <SectionTitle>Esta semana</SectionTitle>
      <Card>
        <BodyMap counts={counts} />
        <Link
          to="/progreso"
          className="label mt-2 flex min-h-11 items-center justify-center border-t border-line text-neutral-400 active:text-white"
        >
          Ver detalle
        </Link>
      </Card>
    </section>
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
    <section className="mb-6">
      <SectionTitle>Último entreno</SectionTitle>
      <Card className="p-0">
        <Link to={`/historial/${workout.id}`} className="block p-4 active:bg-surface-2">
          <p className="font-cond text-xl font-bold">{formatDate(workout.date)}</p>
          <p className="mt-1 line-clamp-2 text-sm text-neutral-400">{names.join(' · ')}</p>
          <dl className="mt-3 grid grid-cols-3 border-t border-line pt-3">
            {[
              ['Ejercicios', summary.exerciseCount],
              ['Series', summary.setCount],
              ['Volumen', formatVolume(summary.volume)],
            ].map(([k, v]) => (
              <div key={k}>
                <dt className="label text-neutral-500">{k}</dt>
                <dd className="font-cond text-xl font-bold">{v}</dd>
              </div>
            ))}
          </dl>
        </Link>
        <button
          type="button"
          className="label flex min-h-12 w-full items-center justify-center border-t border-line text-neutral-300 active:bg-surface-2"
          onClick={() => void repo.repeatWorkout(workout.id)}
        >
          Repetir este entreno
        </button>
      </Card>
    </section>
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
      <PageHeader title={formatWeekday(now)} subtitle={formatLongDate(now)} />
      <BackupReminder />
      <RoutineStart />
      <Button
        variant="secondary"
        className="mb-8 min-h-14 w-full"
        onClick={() => void repo.startWorkout()}
      >
        <PlusIcon className="size-5" /> Empezar entreno libre
      </Button>
      <LastWorkoutCard />
      <WeekBodyMap />
    </>
  );
}

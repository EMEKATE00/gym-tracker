import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { repo } from '../db/repo';
import type { Workout } from '../db/types';
import { formatDuration, formatLongDate, formatTime, formatWeekday } from '../lib/format';
import { isoWeek } from '../lib/stats';
import { useNow } from '../hooks/useNow';
import { restTimer, useRestTimer } from '../hooks/useRestTimer';
import { useBackupDue } from '../hooks/useBackupDue';
import { Link } from 'react-router-dom';
import BackupReminder from '../components/BackupReminder';
import ConfirmDialog from '../components/ConfirmDialog';
import HomeTiles from '../components/home/HomeTiles';
import QuickActions from '../components/home/QuickActions';
import TodayHero from '../components/home/TodayHero';
import TodayCheckin from '../components/home/TodayCheckin';
import NotesField from '../components/NotesField';
import TodayAgenda from '../components/calendar/TodayAgenda';
import DayCloseCard from '../components/home/DayCloseCard';
import { EVENING_HOUR, LATE_NIGHT_HOUR } from '../lib/dayClose';
import WorkoutEditor from '../components/WorkoutEditor';
import { SearchIcon, SettingsIcon, TimerIcon } from '../components/icons';
import { Button, PageHeader } from '../components/ui';

function ActiveWorkout({ workout }: { workout: Workout }) {
  const now = useNow();
  const [confirm, setConfirm] = useState<'finish' | 'discard' | null>(null);
  const { timer, prefs } = useRestTimer();

  return (
    <>
      <PageHeader title={workout.title ?? 'Entreno en curso'} action={<SettingsLink />} />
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

/** Settings, with a dot when a backup is due. */
function SettingsLink() {
  const due = useBackupDue();
  return (
    <Link
      to="/ajustes"
      aria-label={due ? 'Ajustes (toca hacer copia de seguridad)' : 'Ajustes'}
      className="relative -mr-2 flex size-11 items-center justify-center text-neutral-400 active:text-white"
    >
      <SettingsIcon className="size-6" />
      {due && <span className="absolute top-2 right-2 size-2 rounded-full bg-accent" />}
    </Link>
  );
}

export default function WorkoutPage() {
  // undefined = loading, null = no active workout
  const active = useLiveQuery(() => repo.getActiveWorkout(), []);
  const now = useNow(60_000);
  if (active === undefined) return null;
  if (active) return <ActiveWorkout workout={active} />;
  const hour = new Date(now).getHours();
  // In the evening, closing the day goes first; during the day it waits further down.
  const evening = hour >= EVENING_HOUR || hour < LATE_NIGHT_HOUR;

  return (
    <>
      <PageHeader
        title={formatWeekday(now)}
        subtitle={`${formatLongDate(now)} · semana ${isoWeek(now)}`}
        action={<SettingsLink />}
      />
      <Link
        to="/buscar"
        className="mb-4 -mt-2 flex min-h-11 items-center gap-2 rounded-sm border border-line bg-surface px-3 text-neutral-500 active:bg-surface-2"
      >
        <SearchIcon className="size-[18px]" />
        <span>Buscar en todo…</span>
      </Link>
      {evening && <DayCloseCard now={now} evening />}
      <TodayHero />
      <BackupReminder />
      <QuickActions now={now} />
      <TodayAgenda now={now} />
      <TodayCheckin now={now} />
      {!evening && <DayCloseCard now={now} evening={false} />}
      <HomeTiles now={now} />
    </>
  );
}

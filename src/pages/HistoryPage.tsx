import SectionHeader from '../components/SectionHeader';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import type { Workout, WorkoutSet } from '../db/types';
import { workoutSummary } from '../lib/calculations';
import { plural, formatDate, formatDuration, formatVolume } from '../lib/format';
import { EmptyState } from '../components/ui';
import { ChevronRightIcon } from '../components/icons';

const weekdayShort = new Intl.DateTimeFormat('es-ES', { weekday: 'short' });
const monthShort = new Intl.DateTimeFormat('es-ES', { month: 'short' });

export default function HistoryPage() {
  const data = useLiveQuery(async () => {
    const workouts = (await db.workouts.orderBy('date').reverse().toArray()) as Workout[];
    const sets = await db.sets.toArray();
    const byWorkout = new Map<number, WorkoutSet[]>();
    for (const s of sets) byWorkout.set(s.workoutId, [...(byWorkout.get(s.workoutId) ?? []), s]);
    return workouts.map((w) => ({
      workout: w,
      summary: workoutSummary(byWorkout.get(w.id) ?? []),
    }));
  }, []);

  return (
    <>
      <SectionHeader section="entreno" />
      {data && data.length === 0 && <EmptyState>Aún no has registrado ningún entreno.</EmptyState>}
      <ul className="panel flex flex-col divide-y divide-line">
        {data?.map(({ workout, summary }) => {
          const inProgress = workout.finishedAt === undefined;
          return (
            <li key={workout.id}>
              <Link
                to={inProgress ? '/' : `/historial/${workout.id}`}
                className="flex items-center gap-4 px-4 py-3 active:bg-surface-2"
              >
                <div className="w-11 shrink-0 text-center">
                  <p className="label text-neutral-500">{weekdayShort.format(workout.date)}</p>
                  <p className="font-display text-[2.1rem]">{new Date(workout.date).getDate()}</p>
                  <p className="label text-neutral-500">{monthShort.format(workout.date)}</p>
                </div>
                <div className="min-w-0 flex-1 border-l border-line pl-4">
                  <p className="font-cond truncate text-lg leading-tight font-bold">
                    {workout.title ?? 'Entreno libre'}
                  </p>
                  {inProgress && (
                    <span className="label mt-1 inline-block bg-accent px-1.5 py-px text-ink">
                      En curso
                    </span>
                  )}
                  <p className="label mt-1.5 flex flex-wrap gap-x-3 text-neutral-500">
                    <span>{plural(summary.setCount, 'serie')}</span>
                    <span>{formatVolume(summary.volume)}</span>
                    {workout.finishedAt !== undefined && (
                      <span>{formatDuration(workout.finishedAt - workout.date)}</span>
                    )}
                  </p>
                  <span className="sr-only">{formatDate(workout.date)}</span>
                </div>
                <ChevronRightIcon className="size-5 shrink-0 text-neutral-600" />
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}

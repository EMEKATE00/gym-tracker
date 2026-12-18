import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import type { Workout, WorkoutSet } from '../db/types';
import { workoutSummary } from '../lib/calculations';
import { plural, formatDate, formatDuration, formatVolume } from '../lib/format';
import { Card, EmptyState, PageHeader } from '../components/ui';
import { ChevronRightIcon } from '../components/icons';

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
      <PageHeader title="Historial" />
      {data && data.length === 0 && <EmptyState>Aún no has registrado ningún entreno.</EmptyState>}
      <ul className="flex flex-col gap-2">
        {data?.map(({ workout, summary }) => {
          const inProgress = workout.finishedAt === undefined;
          return (
            <li key={workout.id}>
              <Link to={inProgress ? '/' : `/historial/${workout.id}`} className="block">
                <Card className="flex items-center gap-3 active:bg-surface-2">
                  <div className="flex-1">
                    <p className="font-semibold">
                      {workout.title ? `${workout.title} · ` : ''}
                      {formatDate(workout.date)}
                      {inProgress && (
                        <span className="ml-2 rounded-full bg-white/15 px-2 py-0.5 text-xs text-white">
                          En curso
                        </span>
                      )}
                    </p>
                    <p className="text-sm text-neutral-400">
                      {plural(summary.exerciseCount, 'ejercicio')} ·{' '}
                      {plural(summary.setCount, 'serie')} · {formatVolume(summary.volume)}
                      {workout.finishedAt !== undefined &&
                        ` · ${formatDuration(workout.finishedAt - workout.date)}`}
                    </p>
                  </div>
                  <ChevronRightIcon className="size-5 text-neutral-500" />
                </Card>
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { repo } from '../db/repo';
import type { Exercise, Routine } from '../db/types';
import { fetchExerciseMap } from '../db/queries';
import { formatTarget } from '../lib/routineText';
import { nextRoutineDayIndex } from '../lib/calculations';
import { SectionTitle } from './ui';
import { ArrowRightIcon, ChevronRightIcon } from './icons';

function RoutineCard({
  routine,
  nextIndex,
  exercises,
}: {
  routine: Routine;
  nextIndex: number;
  exercises: Map<number, Exercise>;
}) {
  const [showDays, setShowDays] = useState(false);
  const next = routine.days[nextIndex];
  const start = (i: number) => void repo.startWorkoutFromRoutine(routine.id, i);
  const totalSets = next?.exercises.reduce((n, e) => n + e.sets, 0) ?? 0;
  const shown = next?.exercises.slice(0, 4) ?? [];
  const more = (next?.exercises.length ?? 0) - shown.length;

  return (
    <article className="overflow-hidden rounded-md bg-accent text-ink">
      <div className="flex items-center justify-between gap-2 border-b border-black/10 px-4 py-2.5">
        <p className="label min-w-0 truncate text-neutral-600">{routine.name}</p>
        <Link
          to={`/rutinas/${routine.id}`}
          className="label -my-2 -mr-2 flex min-h-11 shrink-0 items-center px-2 text-neutral-600 underline underline-offset-4"
        >
          Editar
        </Link>
      </div>
      {next && (
        <div className="px-4 pt-4 pb-4">
          <p className="label text-neutral-500">
            Te toca · Día {nextIndex + 1}/{routine.days.length}
          </p>
          <h2 className="font-display mt-1.5 text-[2.75rem]">{next.name}</h2>
          <p className="label mt-2 text-neutral-600">
            {next.exercises.length} ejercicios · {totalSets} series
          </p>
          <button
            type="button"
            aria-label={`Empezar ${next.name}`}
            disabled={next.exercises.length === 0}
            onClick={() => start(nextIndex)}
            className="font-cond mt-4 flex min-h-14 w-full items-center justify-between rounded-sm bg-ink px-4 text-lg font-bold tracking-[0.06em] text-white uppercase active:bg-neutral-800 disabled:opacity-40"
          >
            Empezar <ArrowRightIcon className="size-5" />
          </button>
          {shown.length > 0 && (
            <ol className="mt-4 border-t border-black/10">
              {shown.map((t, i) => {
                const ex = exercises.get(t.exerciseId);
                return (
                  <li
                    key={t.exerciseId}
                    className="flex items-baseline gap-3 border-b border-black/10 py-2 text-[0.95rem]"
                  >
                    <span className="label w-5 text-neutral-400">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <span className="min-w-0 flex-1 truncate font-medium">{ex?.name ?? '—'}</span>
                    <span className="label text-neutral-500">{formatTarget(t, ex?.measure)}</span>
                  </li>
                );
              })}
              {more > 0 && <li className="label py-2 text-neutral-500">+ {more} más</li>}
            </ol>
          )}
        </div>
      )}
      {routine.days.length > 1 && (
        <div className="border-t border-black/10 px-4 py-1">
          <button
            type="button"
            className="label flex min-h-11 w-full items-center justify-center text-neutral-600"
            onClick={() => setShowDays((v) => !v)}
            aria-expanded={showDays}
          >
            {showDays ? 'Ocultar días' : 'Hacer otro día'}
          </button>
          {showDays && (
            <div className="flex flex-col pb-3">
              {routine.days.map((d, i) => (
                <button
                  key={i}
                  type="button"
                  disabled={d.exercises.length === 0}
                  onClick={() => start(i)}
                  className="flex min-h-11 items-center gap-3 border-t border-black/10 text-left font-medium disabled:opacity-40"
                >
                  <span aria-hidden="true" className="label w-5 text-neutral-400">
                    {i + 1}
                  </span>
                  <span className="flex-1">{d.name}</span>
                  <ChevronRightIcon className="size-4 text-neutral-400" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </article>
  );
}

/** "Rutinas" block of the home screen. */
export default function RoutineStart() {
  const data = useLiveQuery(async () => {
    const [routines, workouts, exercises] = await Promise.all([
      db.routines.orderBy('name').toArray(),
      db.workouts.toArray(),
      fetchExerciseMap(),
    ]);
    return {
      exercises,
      items: routines.map((r) => ({ routine: r, nextIndex: nextRoutineDayIndex(r, workouts) })),
    };
  }, []);
  if (!data) return null;

  if (data.items.length === 0) {
    return (
      <section className="mb-3">
        <SectionTitle>Empieza aquí</SectionTitle>
        <div className="rounded-md bg-accent p-4 text-ink">
          <h2 className="font-display text-[2.4rem]">Tu rutina en 1 minuto</h2>
          <p className="mt-2 text-neutral-600">
            Dinos qué buscas, cuántos días puedes y cuánto tiempo tienes. Te la creamos y la puedes
            cambiar cuando quieras.
          </p>
          <Link
            to="/rutinas/crear"
            className="font-cond mt-4 flex min-h-14 items-center justify-between rounded-sm bg-ink px-4 text-lg font-bold tracking-[0.06em] text-white uppercase active:bg-neutral-800"
          >
            Crear mi rutina <ArrowRightIcon className="size-5" />
          </Link>
          <Link
            to="/rutinas"
            className="label mt-1 flex min-h-11 items-center justify-center text-neutral-600 underline underline-offset-4"
          >
            Elige una rutina prehecha o crea la tuya
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="mb-3">
      <SectionTitle>Hoy toca</SectionTitle>
      <div className="flex flex-col gap-2">
        {data.items.map(({ routine, nextIndex }) => (
          <RoutineCard
            key={routine.id}
            routine={routine}
            nextIndex={nextIndex}
            exercises={data.exercises}
          />
        ))}
      </div>
    </section>
  );
}

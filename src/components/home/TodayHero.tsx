import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db/db';
import { repo } from '../../db/repo';
import { fetchExerciseMap } from '../../db/queries';
import { nextRoutineDayIndex } from '../../lib/calculations';
import { ArrowRightIcon, ChevronRightIcon, PlusIcon } from '../icons';

const blackButton =
  'font-cond flex min-h-14 items-center rounded-sm bg-ink text-lg font-bold tracking-[0.06em] text-white uppercase active:bg-neutral-800 disabled:opacity-40';

/** The big lime tile: what to train today, one tap to start. */
export default function TodayHero() {
  const [showDays, setShowDays] = useState(false);
  const data = useLiveQuery(async () => {
    const [routines, workouts, exercises] = await Promise.all([
      db.routines.orderBy('name').toArray(),
      db.workouts.toArray(),
      fetchExerciseMap(),
    ]);
    const routine = routines[0];
    return {
      routine,
      others: routines.length - 1,
      nextIndex: routine ? nextRoutineDayIndex(routine, workouts) : 0,
      exercises,
    };
  }, []);
  if (!data) return <div className="mb-2 h-64 rounded-md bg-accent/10" aria-hidden="true" />;

  const free = (
    <button
      type="button"
      aria-label="Empezar entreno libre"
      onClick={() => void repo.startWorkout()}
      className={`${blackButton} shrink-0 justify-center gap-1.5 px-4`}
    >
      <PlusIcon className="size-5" /> Libre
    </button>
  );

  const { routine, nextIndex, exercises } = data;
  const next = routine?.days[nextIndex];
  if (!routine || !next) {
    return (
      <section className="mb-2 rounded-md bg-accent p-4 text-ink" aria-label="Empieza aquí">
        <p className="label text-neutral-600">Empieza aquí</p>
        <h2 className="font-display mt-1.5 text-[2.6rem]">Tu rutina en 1 minuto</h2>
        <p className="mt-2 text-neutral-700">
          Dinos qué buscas y cuántos días puedes. Te la creamos y la cambias cuando quieras.
        </p>
        <div className="mt-4 flex gap-2">
          <Link to="/rutinas/crear" className={`${blackButton} flex-1 justify-between px-4`}>
            Crear mi rutina <ArrowRightIcon className="size-5" />
          </Link>
          {free}
        </div>
        <Link
          to="/rutinas"
          className="label mt-1 flex min-h-11 items-center justify-center text-neutral-600 underline underline-offset-4"
        >
          Elige una rutina prehecha o crea la tuya
        </Link>
      </section>
    );
  }

  const totalSets = next.exercises.reduce((n, e) => n + e.sets, 0);
  const names = next.exercises.map((t) => exercises.get(t.exerciseId)?.name).filter(Boolean);
  const start = (i: number) => void repo.startWorkoutFromRoutine(routine.id, i);

  return (
    <section className="mb-2 overflow-hidden rounded-md bg-accent text-ink" aria-label="Hoy toca">
      <div className="p-4">
        <div className="flex items-baseline justify-between gap-3">
          <p className="label text-neutral-600">
            Te toca · Día {nextIndex + 1}/{routine.days.length}
          </p>
          <Link
            to={`/rutinas/${routine.id}`}
            className="label -my-3 -mr-2 flex min-h-11 min-w-0 items-center px-2 text-neutral-600"
          >
            <span className="truncate">{routine.name}</span>
            <ChevronRightIcon className="size-3.5 shrink-0" />
          </Link>
        </div>
        <h2 className="font-display mt-1 text-[3.25rem] break-words">{next.name}</h2>
        <p className="label mt-2 text-neutral-700">
          {next.exercises.length} ejercicios · {totalSets} series
        </p>
        {names.length > 0 && (
          <p className="mt-1 line-clamp-2 text-[0.95rem] text-neutral-800">{names.join(' · ')}</p>
        )}
        <div className="mt-4 flex gap-2">
          <button
            type="button"
            aria-label={`Empezar ${next.name}`}
            disabled={next.exercises.length === 0}
            onClick={() => start(nextIndex)}
            className={`${blackButton} flex-1 justify-between px-4`}
          >
            Empezar <ArrowRightIcon className="size-5" />
          </button>
          {free}
        </div>
      </div>
      {(routine.days.length > 1 || data.others > 0) && (
        <div className="border-t border-black/10 px-4">
          <div className="flex">
            {routine.days.length > 1 && (
              <button
                type="button"
                className="label flex min-h-11 flex-1 items-center text-neutral-600"
                onClick={() => setShowDays((v) => !v)}
                aria-expanded={showDays}
              >
                {showDays ? 'Ocultar días' : 'Hacer otro día'}
              </button>
            )}
            {data.others > 0 && (
              <Link to="/rutinas" className="label flex min-h-11 items-center text-neutral-600">
                {data.others === 1 ? 'Otra rutina' : `${data.others} rutinas más`} →
              </Link>
            )}
          </div>
          {showDays && (
            <div className="flex flex-col pb-2">
              {routine.days.map((d, i) => (
                <button
                  key={i}
                  type="button"
                  disabled={d.exercises.length === 0}
                  onClick={() => start(i)}
                  className="flex min-h-11 items-center gap-3 border-t border-black/10 text-left font-medium disabled:opacity-40"
                >
                  <span aria-hidden="true" className="label w-5 text-neutral-500">
                    {i + 1}
                  </span>
                  <span className="flex-1">{d.name}</span>
                  <ChevronRightIcon className="size-4 text-neutral-500" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}

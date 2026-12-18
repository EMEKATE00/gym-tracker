import { useLiveQuery } from 'dexie-react-hooks';
import type { Exercise, Workout, WorkoutSet } from '../db/types';
import { fetchLastSession } from '../db/queries';
import { formatShortDate, formatNumber } from '../lib/format';
import SetChips from './SetChips';
import { Button, Card } from './ui';
import { PlusIcon } from './icons';

interface Props {
  workout: Workout;
  exercise: Exercise | undefined;
  exerciseId: number;
  sets: WorkoutSet[];
  onAddSet: () => void;
  onEditSet: (set: WorkoutSet) => void;
}

function LastTime({ exerciseId, workout }: { exerciseId: number; workout: Workout }) {
  const last = useLiveQuery(
    () => fetchLastSession(exerciseId, workout),
    [exerciseId, workout.id, workout.date],
  );
  if (last === undefined) return null;
  return (
    <div className="mt-3 rounded-xl border border-dashed border-neutral-700 p-3">
      {last ? (
        <>
          <p className="mb-1.5 text-xs font-semibold tracking-wide text-neutral-400 uppercase">
            Última vez · {formatShortDate(last.workout.date)}
          </p>
          <SetChips sets={last.sets} />
        </>
      ) : (
        <p className="text-sm text-neutral-500">Primera vez que haces este ejercicio 💪</p>
      )}
    </div>
  );
}

export default function ExerciseBlock({
  workout,
  exercise,
  exerciseId,
  sets,
  onAddSet,
  onEditSet,
}: Props) {
  return (
    <Card>
      <h3 className="text-lg font-semibold">{exercise?.name ?? 'Ejercicio borrado'}</h3>
      {exercise && <p className="text-sm text-neutral-400">{exercise.muscleGroup}</p>}

      <ol className="mt-3 flex flex-col gap-1.5">
        {sets.map((s, i) => (
          <li key={s.id}>
            <button
              type="button"
              onClick={() => onEditSet(s)}
              className="flex min-h-11 w-full items-center gap-3 rounded-xl bg-surface-2 px-3 text-left tabular-nums active:bg-neutral-700"
              aria-label={`Editar serie ${i + 1}`}
            >
              <span className="w-6 text-sm text-neutral-400">{i + 1}</span>
              <span className="flex-1 text-lg font-semibold">
                {formatNumber(s.weightKg)}{' '}
                <span className="text-sm font-normal text-neutral-400">kg</span>
                {'  ×  '}
                {s.reps} <span className="text-sm font-normal text-neutral-400">reps</span>
              </span>
              {s.rpe !== undefined && (
                <span className="text-sm text-neutral-400">RPE {formatNumber(s.rpe)}</span>
              )}
            </button>
          </li>
        ))}
      </ol>

      <Button
        onClick={onAddSet}
        className="mt-2 w-full"
        aria-label={`Añadir serie a ${exercise?.name ?? 'ejercicio'}`}
      >
        <PlusIcon className="size-5" /> Añadir serie
      </Button>

      <LastTime exerciseId={exerciseId} workout={workout} />
    </Card>
  );
}

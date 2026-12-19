import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { Exercise, ExerciseTarget, Workout, WorkoutSet } from '../db/types';
import { fetchLastSession } from '../db/queries';
import { setValues, suggestNextSet, type SetValues } from '../lib/calculations';
import {
  formatClock,
  formatDistance,
  formatNumber,
  formatSet,
  formatShortDate,
} from '../lib/format';
import { formatTarget } from '../lib/routineText';
import Modal from './Modal';
import SetChips from './SetChips';
import { Button, Card } from './ui';
import { PlusIcon } from './icons';

interface Props {
  workout: Workout;
  exercise: Exercise | undefined;
  exerciseId: number;
  sets: WorkoutSet[];
  /** Planned sets and reps, when the workout comes from a routine. */
  target?: ExerciseTarget;
  isFirst: boolean;
  isLast: boolean;
  /** Add a set with these values right away. */
  onQuickAdd: (values: SetValues) => void;
  /** Open the set editor for a new set, pre-filled with `initial`. */
  onCustomAdd: (initial: Partial<SetValues> | null) => void;
  onEditSet: (set: WorkoutSet) => void;
  onMove: (delta: -1 | 1) => void;
  onRemove: () => void;
}

export default function ExerciseBlock({
  workout,
  exercise,
  exerciseId,
  sets,
  target,
  isFirst,
  isLast,
  onQuickAdd,
  onCustomAdd,
  onEditSet,
  onMove,
  onRemove,
}: Props) {
  const [menuOpen, setMenuOpen] = useState(false);
  const last = useLiveQuery(
    () => fetchLastSession(exerciseId, workout),
    [exerciseId, workout.id, workout.date],
  );
  const suggestion = last === undefined ? null : suggestNextSet(sets, last?.sets, target);
  const done = target !== undefined && sets.length >= target.sets;
  const name = exercise?.name ?? 'Ejercicio borrado';
  const measure = exercise?.measure ?? 'reps';
  const firstSetFromTarget = (): Partial<SetValues> | null => {
    if (!target) return null;
    if (measure === 'time') return { seconds: target.repsMin };
    if (measure === 'distance') return { meters: target.repsMin };
    return { reps: target.repsMin };
  };

  return (
    <Card>
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-lg font-semibold">{name}</h3>
          {target ? (
            <p className="text-sm text-neutral-400">
              Objetivo {formatTarget(target, measure)} ·{' '}
              <span className={done ? 'font-semibold text-white' : ''}>
                {done ? '✓ hecho' : `${sets.length}/${target.sets}`}
              </span>
              {target.note && <span className="block text-neutral-300">{target.note}</span>}
            </p>
          ) : (
            exercise && <p className="text-sm text-neutral-400">{exercise.muscleGroup}</p>
          )}
        </div>
        <button
          type="button"
          onClick={() => setMenuOpen(true)}
          className="-mt-1 -mr-2 flex size-11 shrink-0 items-center justify-center rounded-full text-xl text-neutral-400 active:bg-surface-2"
          aria-label={`Opciones de ${name}`}
        >
          ⋯
        </button>
      </div>

      {sets.length > 0 && (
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
                  {measure === 'reps' ? (
                    <>
                      {formatNumber(s.weightKg)}{' '}
                      <span className="text-sm font-normal text-neutral-400">kg</span>
                      {'  ×  '}
                      {s.reps} <span className="text-sm font-normal text-neutral-400">reps</span>
                    </>
                  ) : (
                    <>
                      {measure === 'distance'
                        ? formatDistance(s.meters ?? 0)
                        : formatClock(s.seconds ?? 0)}
                      {measure === 'distance' && s.seconds ? (
                        <span className="text-sm font-normal text-neutral-400">
                          {' '}
                          en {formatClock(s.seconds)}
                        </span>
                      ) : null}
                      {s.weightKg > 0 && (
                        <span className="text-sm font-normal text-neutral-400">
                          {' '}
                          · {formatNumber(s.weightKg)} kg
                        </span>
                      )}
                    </>
                  )}
                </span>
                {s.rpe !== undefined && (
                  <span className="text-sm text-neutral-400">RPE {formatNumber(s.rpe)}</span>
                )}
              </button>
            </li>
          ))}
        </ol>
      )}

      {suggestion?.increased && sets.length === 0 && (
        <p className="mt-3 rounded-lg border border-neutral-500 px-3 py-2 text-sm text-neutral-200">
          <span className="font-semibold">↑ Toca subir peso.</span> La última vez llegaste a{' '}
          {target?.repsMax} reps en todas las series.
        </p>
      )}

      <div className="mt-2 flex gap-2">
        <Button
          variant={sets.length === 0 || (target && !done) ? 'primary' : 'secondary'}
          className="flex-1"
          // Wait for "last time" to load, so the first tap uses the suggestion.
          disabled={last === undefined}
          onClick={() => {
            if (suggestion) {
              onQuickAdd(setValues(suggestion));
            } else {
              onCustomAdd(firstSetFromTarget());
            }
          }}
          aria-label={`Añadir serie a ${name}`}
        >
          <PlusIcon className="size-5" />
          {suggestion ? (
            <span className="tabular-nums">
              Serie {sets.length + 1} · {formatSet(suggestion, measure)}
            </span>
          ) : (
            'Añadir serie'
          )}
        </Button>
        {suggestion && (
          <Button
            onClick={() => onCustomAdd(suggestion)}
            aria-label={`Añadir serie con otros valores a ${name}`}
            className="px-3"
          >
            ✎
          </Button>
        )}
      </div>

      {last !== undefined && (
        <div className="mt-3 rounded-xl border border-dashed border-neutral-700 p-3">
          {last ? (
            <>
              <p className="mb-1.5 text-xs font-semibold tracking-wide text-neutral-400 uppercase">
                Última vez · {formatShortDate(last.workout.date)}
              </p>
              <SetChips sets={last.sets} measure={measure} />
            </>
          ) : (
            <p className="text-sm text-neutral-500">Primera vez que haces este ejercicio</p>
          )}
        </div>
      )}

      {menuOpen && (
        <Modal title={name} onClose={() => setMenuOpen(false)}>
          <div className="flex flex-col gap-2">
            <Button
              disabled={isFirst}
              onClick={() => {
                onMove(-1);
                setMenuOpen(false);
              }}
            >
              ↑ Subir
            </Button>
            <Button
              disabled={isLast}
              onClick={() => {
                onMove(1);
                setMenuOpen(false);
              }}
            >
              ↓ Bajar
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                setMenuOpen(false);
                onRemove();
              }}
            >
              Quitar del entreno
            </Button>
          </div>
        </Modal>
      )}
    </Card>
  );
}

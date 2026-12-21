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
import { MoreIcon, PencilIcon, PlusIcon } from './icons';

interface Props {
  workout: Workout;
  /** Position in the workout, shown as 01, 02… */
  index?: number;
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
  index,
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

  const unit = (u: string) => <span className="label ml-1 text-neutral-500">{u}</span>;

  return (
    <Card className="p-0">
      <div className="flex items-start gap-3 px-4 pt-4">
        {index !== undefined && (
          <span className="label pt-1.5 text-neutral-600">
            {String(index + 1).padStart(2, '0')}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <h3 className="font-cond text-[1.4rem] leading-tight font-bold">{name}</h3>
          {target ? (
            <>
              <p className="label mt-1 text-neutral-500">
                Objetivo {formatTarget(target, measure)}
                <span className="mx-1.5 text-neutral-700">/</span>
                <span className={done ? 'text-white' : ''}>
                  {done ? 'Hecho' : `${sets.length} de ${target.sets}`}
                </span>
              </p>
              <div className="mt-2 flex gap-1" aria-hidden="true">
                {Array.from({ length: Math.max(target.sets, sets.length) }, (_, i) => (
                  <span
                    key={i}
                    className={`h-1 flex-1 ${i < sets.length ? 'bg-accent' : 'bg-line-strong'}`}
                  />
                ))}
              </div>
              {target.note && <p className="mt-2 text-sm text-neutral-300">{target.note}</p>}
            </>
          ) : (
            exercise && <p className="label mt-1 text-neutral-500">{exercise.muscleGroup}</p>
          )}
        </div>
        <button
          type="button"
          onClick={() => setMenuOpen(true)}
          className="-mt-2 -mr-2 flex size-11 shrink-0 items-center justify-center text-neutral-500 active:text-white"
          aria-label={`Opciones de ${name}`}
        >
          <MoreIcon className="size-5" />
        </button>
      </div>

      {sets.length > 0 && (
        <ol className="mt-3 border-t border-line">
          {sets.map((s, i) => (
            <li key={s.id} className="border-b border-line">
              <button
                type="button"
                onClick={() => onEditSet(s)}
                className="flex min-h-12 w-full items-center gap-3 px-4 text-left active:bg-surface-2"
              >
                <span className="sr-only">Editar serie {i + 1}:</span>
                <span aria-hidden="true" className="label w-6 text-neutral-600">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <span className="font-cond flex flex-1 items-baseline text-[1.4rem] font-bold">
                  {measure === 'reps' ? (
                    <>
                      {formatNumber(s.weightKg)}
                      {unit('kg')}
                      <span className="mx-2.5 text-base font-normal text-neutral-600">×</span>
                      {s.reps}
                      {unit('reps')}
                    </>
                  ) : (
                    <>
                      {measure === 'distance'
                        ? formatDistance(s.meters ?? 0)
                        : formatClock(s.seconds ?? 0)}
                      {measure === 'distance' && s.seconds ? (
                        <span className="label ml-2 text-neutral-500">
                          en {formatClock(s.seconds)}
                        </span>
                      ) : null}
                      {s.weightKg > 0 && (
                        <span className="label ml-2 text-neutral-500">
                          · {formatNumber(s.weightKg)} kg
                        </span>
                      )}
                    </>
                  )}
                </span>
                {s.rpe !== undefined && (
                  <span className="label text-neutral-500">RPE {formatNumber(s.rpe)}</span>
                )}
              </button>
            </li>
          ))}
        </ol>
      )}

      <div className="px-4 pt-3 pb-4">
        {suggestion?.increased && sets.length === 0 && (
          <p className="mb-3 border-l-2 border-white py-1 pl-3 text-sm text-neutral-200">
            <span className="font-semibold">Toca subir peso.</span> La última vez llegaste a{' '}
            {target?.repsMax} reps en todas las series.
          </p>
        )}

        <div className="flex gap-2">
          <Button
            variant={sets.length === 0 || (target && !done) ? 'primary' : 'secondary'}
            className="min-h-14 flex-1 justify-start"
            // Wait for "last time" to load, so the first tap uses the suggestion.
            disabled={last === undefined}
            onClick={() => {
              if (suggestion) {
                onQuickAdd(setValues(suggestion));
              } else {
                onCustomAdd(firstSetFromTarget());
              }
            }}
          >
            <PlusIcon className="size-5 shrink-0" />
            <span className="flex flex-col items-start leading-tight">
              <span>
                {sets.length === 0 ? 'Apuntar primera serie' : `Apuntar serie ${sets.length + 1}`}
                <span className="sr-only"> de {name}</span>
              </span>
              {suggestion && (
                <span className="font-mono text-xs tracking-normal normal-case opacity-60">
                  {measure === 'reps' && suggestion.weightKg > 0
                    ? `${formatNumber(suggestion.weightKg)} kg × ${suggestion.reps} reps`
                    : formatSet(suggestion, measure)}
                </span>
              )}
            </span>
          </Button>
          {suggestion && (
            <Button onClick={() => onCustomAdd(suggestion)} className="w-16 flex-col gap-0.5 px-0">
              <PencilIcon className="size-[18px]" />
              <span className="label text-[0.6rem] text-neutral-400">
                Otros<span className="sr-only"> valores para {name}</span>
              </span>
            </Button>
          )}
        </div>

        {last !== undefined && (
          <div className="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1.5">
            {last ? (
              <>
                <p className="label text-neutral-500">
                  Última vez · {formatShortDate(last.workout.date)}
                </p>
                <SetChips sets={last.sets} measure={measure} />
              </>
            ) : (
              <p className="label text-neutral-600">Primera vez que haces este ejercicio</p>
            )}
          </div>
        )}
      </div>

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

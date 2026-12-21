import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { repo } from '../db/repo';
import { fetchExerciseMap } from '../db/queries';
import type { Exercise, ExerciseTarget, Routine } from '../db/types';
import { moveItem } from '../lib/calculations';
import { plannedMuscleSets } from '../lib/muscles';
import { plural } from '../lib/format';
import BackLink from '../components/BackLink';
import BodyMap from '../components/BodyMap';
import ConfirmDialog from '../components/ConfirmDialog';
import ExercisePicker from '../components/ExercisePicker';
import IntInput from '../components/IntInput';
import Modal from '../components/Modal';
import { Button, Card, EmptyState, SectionTitle, inputClass } from '../components/ui';
import { PlusIcon, MoreIcon } from '../components/icons';

function TargetRow({
  target,
  exercise,
  isFirst,
  isLast,
  onChange,
  onMove,
  onRemove,
}: {
  target: ExerciseTarget;
  exercise: Exercise | undefined;
  isFirst: boolean;
  isLast: boolean;
  onChange: (t: ExerciseTarget) => void;
  onMove: (delta: -1 | 1) => void;
  onRemove: () => void;
}) {
  const [menu, setMenu] = useState(false);
  const name = exercise?.name ?? 'Ejercicio borrado';
  const measure = exercise?.measure ?? 'reps';
  const unit = measure === 'time' ? 'Seg.' : measure === 'distance' ? 'Metros' : 'Reps';
  const max = measure === 'time' ? 7200 : measure === 'distance' ? 100_000 : 100;
  const [note, setNote] = useState(target.note ?? '');
  return (
    <li className="border-t border-line py-3 first:border-t-0">
      <div className="flex items-start justify-between gap-2">
        <p className="font-cond pt-1 text-lg leading-tight font-bold">{name}</p>
        <button
          type="button"
          onClick={() => setMenu(true)}
          className="-mt-1 -mr-2 flex size-11 shrink-0 items-center justify-center text-neutral-500 active:text-white"
          aria-label={`Opciones de ${name}`}
        >
          <MoreIcon className="size-5" />
        </button>
      </div>
      {/* Two groups that wrap as a whole on narrow screens (iPhone SE). */}
      <div className="label mt-1 flex flex-wrap items-center gap-x-4 gap-y-2 text-neutral-500">
        <span className="inline-flex items-center gap-2">
          <span>Series</span>
          <IntInput
            label={`Series de ${name}`}
            value={target.sets}
            max={20}
            onChange={(sets) => onChange({ ...target, sets })}
          />
        </span>
        <span className="inline-flex items-center gap-2">
          <span>{unit}</span>
          <IntInput
            label={`${unit} mínimo de ${name}`}
            value={target.repsMin}
            max={max}
            onChange={(repsMin) =>
              onChange({ ...target, repsMin, repsMax: Math.max(repsMin, target.repsMax) })
            }
          />
          <span>–</span>
          <IntInput
            label={`${unit} máximo de ${name}`}
            value={target.repsMax}
            max={max}
            onChange={(repsMax) =>
              onChange({ ...target, repsMax, repsMin: Math.min(repsMax, target.repsMin) })
            }
          />
        </span>
      </div>
      <input
        type="text"
        value={note}
        maxLength={80}
        placeholder="Nota: RPE, ritmo, descanso…"
        aria-label={`Nota de ${name}`}
        onChange={(e) => setNote(e.target.value)}
        onBlur={() => {
          const trimmed = note.trim();
          if (trimmed === (target.note ?? '')) return;
          const next = { ...target };
          if (trimmed) next.note = trimmed;
          else delete next.note;
          onChange(next);
        }}
        className="mt-2 min-h-11 w-full rounded-sm border border-line bg-black/40 px-3 text-sm text-neutral-200 placeholder:text-neutral-600 focus:border-accent focus:outline-none"
      />
      {menu && (
        <Modal title={name} onClose={() => setMenu(false)}>
          <div className="flex flex-col gap-2">
            <Button disabled={isFirst} onClick={() => (onMove(-1), setMenu(false))}>
              ↑ Subir
            </Button>
            <Button disabled={isLast} onClick={() => (onMove(1), setMenu(false))}>
              ↓ Bajar
            </Button>
            <Button variant="danger" onClick={() => (onRemove(), setMenu(false))}>
              Quitar de este día
            </Button>
          </div>
        </Modal>
      )}
    </li>
  );
}

function RoutineEditor({ initial }: { initial: Routine }) {
  const navigate = useNavigate();
  const exercises = useLiveQuery(fetchExerciseMap, []);
  const hasActive = useLiveQuery(async () => (await repo.getActiveWorkout()) !== null, []);
  const [routine, setRoutine] = useState(initial);
  const [dayIndex, setDayIndex] = useState(0);
  const [picking, setPicking] = useState(false);
  const [confirm, setConfirm] = useState<'day' | 'routine' | null>(null);

  const update = (next: Routine) => {
    setRoutine(next);
    void repo.saveRoutine(next);
  };
  const day = routine.days[dayIndex];
  const updateDay = (changes: Partial<Routine['days'][number]>) =>
    update({
      ...routine,
      days: routine.days.map((d, i) => (i === dayIndex ? { ...d, ...changes } : d)),
    });

  const addDay = () => {
    const days = [...routine.days, { name: `Día ${routine.days.length + 1}`, exercises: [] }];
    update({ ...routine, days });
    setDayIndex(days.length - 1);
  };
  const deleteDay = () => {
    const days = routine.days.filter((_, i) => i !== dayIndex);
    update({ ...routine, days });
    setDayIndex(Math.max(0, dayIndex - 1));
    setConfirm(null);
  };

  if (!exercises) return null;

  const weekly = plannedMuscleSets(
    routine.days.flatMap((d) =>
      d.exercises.flatMap((t) => {
        const e = exercises.get(t.exerciseId);
        return e ? [{ sets: t.sets, ...e }] : [];
      }),
    ),
  );

  return (
    <>
      <label className="mb-4 block">
        <span className="label mb-1.5 block text-neutral-500">Nombre de la rutina</span>
        <input
          defaultValue={routine.name}
          onBlur={(e) =>
            e.target.value.trim() && update({ ...routine, name: e.target.value.trim() })
          }
          className={`${inputClass} text-lg font-semibold`}
        />
      </label>

      <div className="-mx-4 mb-3 flex gap-2 overflow-x-auto px-4 pb-1">
        <div className="flex gap-2" role="tablist" aria-label="Días de la rutina">
          {routine.days.map((d, i) => (
            <button
              key={i}
              type="button"
              role="tab"
              aria-selected={i === dayIndex}
              onClick={() => setDayIndex(i)}
              className={`label min-h-10 shrink-0 rounded-sm border px-3 ${
                i === dayIndex
                  ? 'border-accent bg-accent text-ink'
                  : 'border-line-strong text-neutral-400'
              }`}
            >
              {d.name || `Día ${i + 1}`}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={addDay}
          className="label flex min-h-10 shrink-0 items-center gap-1 rounded-sm border border-dashed border-line-strong px-3 text-neutral-300"
        >
          <PlusIcon className="size-4" /> Día
        </button>
      </div>

      {day ? (
        <Card>
          <label className="mb-3 block">
            <span className="label mb-1.5 block text-neutral-500">Nombre del día</span>
            <input
              key={dayIndex}
              defaultValue={day.name}
              onBlur={(e) => updateDay({ name: e.target.value.trim() || `Día ${dayIndex + 1}` })}
              className={inputClass}
            />
          </label>

          <ul className="flex flex-col border-y border-line">
            {day.exercises.map((t, i) => (
              <TargetRow
                key={t.exerciseId}
                target={t}
                exercise={exercises.get(t.exerciseId)}
                isFirst={i === 0}
                isLast={i === day.exercises.length - 1}
                onChange={(next) =>
                  updateDay({ exercises: day.exercises.map((x) => (x === t ? next : x)) })
                }
                onMove={(delta) => updateDay({ exercises: moveItem(day.exercises, t, delta) })}
                onRemove={() => updateDay({ exercises: day.exercises.filter((x) => x !== t) })}
              />
            ))}
          </ul>
          {day.exercises.length === 0 && (
            <p className="py-2 text-sm text-neutral-400">Este día aún no tiene ejercicios.</p>
          )}

          <Button className="mt-3 w-full border-dashed" onClick={() => setPicking(true)}>
            <PlusIcon className="size-5" /> Añadir ejercicios
          </Button>

          <div className="mt-3 flex flex-col gap-2">
            <Button
              variant="primary"
              disabled={day.exercises.length === 0 || hasActive !== false}
              onClick={async () => {
                await repo.startWorkoutFromRoutine(routine.id, dayIndex);
                navigate('/');
              }}
            >
              {hasActive ? 'Ya tienes un entreno en curso' : `Empezar ${day.name}`}
            </Button>
            {routine.days.length > 1 && (
              <Button
                variant="ghost"
                onClick={() => (day.exercises.length ? setConfirm('day') : deleteDay())}
              >
                Borrar este día
              </Button>
            )}
          </div>
        </Card>
      ) : (
        <EmptyState>Esta rutina no tiene días. Añade uno.</EmptyState>
      )}

      <div className="mt-6">
        <SectionTitle>Series por semana</SectionTitle>
        <Card>
          <BodyMap counts={weekly} />
        </Card>
        <p className="mt-2 text-sm text-neutral-500">Haciendo cada día una vez por semana.</p>
      </div>

      <Button variant="danger" className="mt-6 w-full" onClick={() => setConfirm('routine')}>
        Borrar rutina
      </Button>

      {picking && day && (
        <ExercisePicker
          usedIds={day.exercises.map((t) => t.exerciseId)}
          onConfirm={(ids) => {
            setPicking(false);
            updateDay({
              exercises: [
                ...day.exercises,
                ...ids.map((exerciseId) => ({ exerciseId, sets: 3, repsMin: 8, repsMax: 12 })),
              ],
            });
          }}
          onClose={() => setPicking(false)}
        />
      )}

      {confirm === 'day' && day && (
        <ConfirmDialog
          title={`¿Borrar ${day.name}?`}
          confirmLabel="Borrar día"
          danger
          onConfirm={deleteDay}
          onCancel={() => setConfirm(null)}
        >
          Tiene {plural(day.exercises.length, 'ejercicio')}. Tus entrenos ya hechos no se borran.
        </ConfirmDialog>
      )}
      {confirm === 'routine' && (
        <ConfirmDialog
          title={`¿Borrar «${routine.name}»?`}
          confirmLabel="Borrar rutina"
          danger
          onConfirm={async () => {
            await repo.deleteRoutine(routine.id);
            navigate('/rutinas', { replace: true });
          }}
          onCancel={() => setConfirm(null)}
        >
          Tus entrenos ya hechos con esta rutina no se borran.
        </ConfirmDialog>
      )}
    </>
  );
}

export default function RoutineEditorPage() {
  const id = Number(useParams().id);
  // Read once: the editor keeps its own draft and saves every change.
  const routine = useLiveQuery(async () => (await db.routines.get(id)) ?? null, [id]);
  const [loaded, setLoaded] = useState<Routine | null>(null);
  if (routine && loaded?.id !== routine.id) setLoaded(routine);

  return (
    <>
      <BackLink to="/rutinas" label="Rutinas" />
      {routine === null && <EmptyState>Esta rutina no existe o se ha borrado.</EmptyState>}
      {loaded && <RoutineEditor key={loaded.id} initial={loaded} />}
    </>
  );
}

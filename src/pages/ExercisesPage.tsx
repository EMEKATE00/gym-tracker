import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { repo } from '../db/repo';
import { MUSCLE_GROUPS, type Exercise, type MuscleGroup } from '../db/types';
import ConfirmDialog from '../components/ConfirmDialog';
import MuscleSelector from '../components/MuscleSelector';
import { defaultMusclesForGroup, type MuscleTargets } from '../lib/muscles';
import Modal from '../components/Modal';
import { Button, PageHeader, SectionTitle, inputClass } from '../components/ui';
import { ChevronLeftIcon, PlusIcon } from '../components/icons';

function ExerciseForm({
  initial,
  onSave,
  onDelete,
}: {
  initial?: Exercise;
  onSave: (name: string, group: MuscleGroup, muscles: MuscleTargets) => void;
  onDelete?: () => void;
}) {
  const [name, setName] = useState(initial?.name ?? '');
  const [group, setGroup] = useState<MuscleGroup>(initial?.muscleGroup ?? 'Pecho');
  const [muscles, setMuscles] = useState<MuscleTargets>(() =>
    initial
      ? { primaryMuscles: initial.primaryMuscles, secondaryMuscles: initial.secondaryMuscles }
      : defaultMusclesForGroup('Pecho'),
  );
  // Until the user edits the muscles by hand, follow the selected group's default.
  const [musclesTouched, setMusclesTouched] = useState(initial !== undefined);
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (name.trim()) onSave(name, group, muscles);
      }}
    >
      <label className="block">
        <span className="mb-1 block text-sm text-neutral-400">Nombre</span>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          className={inputClass}
          autoFocus
        />
      </label>
      <label className="block">
        <span className="mb-1 block text-sm text-neutral-400">Grupo muscular</span>
        <select
          value={group}
          onChange={(e) => {
            const g = e.target.value as MuscleGroup;
            setGroup(g);
            if (!musclesTouched) setMuscles(defaultMusclesForGroup(g));
          }}
          className={inputClass}
        >
          {MUSCLE_GROUPS.map((g) => (
            <option key={g}>{g}</option>
          ))}
        </select>
      </label>
      <MuscleSelector
        value={muscles}
        onChange={(m) => {
          setMuscles(m);
          setMusclesTouched(true);
        }}
      />
      <Button type="submit" variant="primary" disabled={!name.trim()}>
        Guardar
      </Button>
      {onDelete && (
        <Button variant="danger" onClick={onDelete}>
          Borrar ejercicio
        </Button>
      )}
    </form>
  );
}

export default function ExercisesPage() {
  const exercises = useLiveQuery(() => db.exercises.toArray() as Promise<Exercise[]>, []);
  const [editing, setEditing] = useState<Exercise | 'new' | null>(null);
  const [deleting, setDeleting] = useState<{ exercise: Exercise; setCount: number } | null>(null);

  const askDelete = async (exercise: Exercise) => {
    setEditing(null);
    setDeleting({ exercise, setCount: await repo.countSetsForExercise(exercise.id) });
  };

  return (
    <>
      <Link
        to="/ajustes"
        className="-ml-2 mb-2 inline-flex min-h-11 items-center gap-1 px-2 text-neutral-400"
      >
        <ChevronLeftIcon className="size-5" /> Ajustes
      </Link>
      <PageHeader
        title="Ejercicios"
        action={
          <Button variant="primary" onClick={() => setEditing('new')}>
            <PlusIcon className="size-5" /> Nuevo
          </Button>
        }
      />

      {MUSCLE_GROUPS.map((group) => {
        const items = (exercises ?? [])
          .filter((e) => e.muscleGroup === group)
          .sort((a, b) => a.name.localeCompare(b.name, 'es'));
        if (items.length === 0) return null;
        return (
          <section key={group} className="mb-4">
            <SectionTitle>{group}</SectionTitle>
            <ul className="divide-y divide-white/[0.06] rounded-3xl bg-white/[0.04] ring-1 ring-white/[0.07]">
              {items.map((e) => (
                <li key={e.id}>
                  <button
                    type="button"
                    onClick={() => setEditing(e)}
                    className="flex min-h-11 w-full items-center justify-between px-4 py-2 text-left active:bg-surface-2"
                  >
                    <span>{e.name}</span>
                    {e.isCustom && <span className="text-xs text-neutral-500">Propio</span>}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        );
      })}

      {editing && (
        <Modal
          title={editing === 'new' ? 'Nuevo ejercicio' : 'Editar ejercicio'}
          onClose={() => setEditing(null)}
        >
          <ExerciseForm
            initial={editing === 'new' ? undefined : editing}
            onSave={async (name, muscleGroup, muscles) => {
              if (editing === 'new') await repo.addExercise(name, muscleGroup, muscles);
              else await repo.updateExercise(editing.id, { name, muscleGroup, ...muscles });
              setEditing(null);
            }}
            onDelete={editing === 'new' ? undefined : () => void askDelete(editing)}
          />
        </Modal>
      )}

      {deleting && (
        <ConfirmDialog
          title={`¿Borrar «${deleting.exercise.name}»?`}
          confirmLabel={
            deleting.setCount > 0 ? `Borrar ejercicio y ${deleting.setCount} series` : 'Borrar'
          }
          danger
          onConfirm={async () => {
            await repo.deleteExercise(deleting.exercise.id);
            setDeleting(null);
          }}
          onCancel={() => setDeleting(null)}
        >
          {deleting.setCount > 0 ? (
            <p className="font-semibold text-red-300">
              Este ejercicio tiene {deleting.setCount} series registradas en tu historial. Se
              borrarán también y no se puede deshacer.
            </p>
          ) : (
            <p>No tiene series registradas.</p>
          )}
        </ConfirmDialog>
      )}
    </>
  );
}

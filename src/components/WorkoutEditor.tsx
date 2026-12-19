import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { repo } from '../db/repo';
import { fetchExerciseMap, fetchWorkoutSets } from '../db/queries';
import type { Workout, WorkoutSet } from '../db/types';
import { workoutExercises, type SetValues } from '../lib/calculations';
import { plural } from '../lib/format';
import ConfirmDialog from './ConfirmDialog';
import ExerciseBlock from './ExerciseBlock';
import ExercisePicker from './ExercisePicker';
import SetEditor from './SetEditor';
import { Button } from './ui';
import { PlusIcon } from './icons';

type Editing =
  | { mode: 'new'; exerciseId: number; initial: Partial<SetValues> | null }
  | { mode: 'edit'; set: WorkoutSet };

/**
 * Exercises and sets of one workout. Shared by the active workout and the history detail.
 * `onSetLogged` runs, inside the tap, when a new set is added (the active workout starts the
 * rest timer with it).
 */
export default function WorkoutEditor({
  workout,
  onSetLogged,
}: {
  workout: Workout;
  onSetLogged?: (exerciseId: number, name: string | undefined) => void;
}) {
  const sets = useLiveQuery(() => fetchWorkoutSets(workout.id), [workout.id]);
  const exercises = useLiveQuery(fetchExerciseMap, []);
  const [picking, setPicking] = useState(false);
  const [editing, setEditing] = useState<Editing | null>(null);
  const [removing, setRemoving] = useState<{ exerciseId: number; setCount: number } | null>(null);

  if (!sets || !exercises) return null;
  const order = workoutExercises(workout, sets);

  const save = async (values: SetValues) => {
    if (!editing) return;
    if (editing.mode === 'new') {
      onSetLogged?.(editing.exerciseId, exercises.get(editing.exerciseId)?.name);
      await repo.addSet({ workoutId: workout.id, exerciseId: editing.exerciseId, ...values });
    } else {
      await repo.updateSet(editing.set.id, values);
    }
    setEditing(null);
  };

  const askRemove = (exerciseId: number) => {
    const setCount = sets.filter((s) => s.exerciseId === exerciseId).length;
    if (setCount === 0) void repo.removeExerciseFromWorkout(workout.id, exerciseId);
    else setRemoving({ exerciseId, setCount });
  };

  const editingExerciseId = editing?.mode === 'new' ? editing.exerciseId : editing?.set.exerciseId;
  const editingName = editingExerciseId ? (exercises.get(editingExerciseId)?.name ?? 'Serie') : '';

  return (
    <div className="flex flex-col gap-3">
      {order.map((exerciseId, i) => (
        <ExerciseBlock
          key={exerciseId}
          workout={workout}
          exerciseId={exerciseId}
          exercise={exercises.get(exerciseId)}
          sets={sets.filter((s) => s.exerciseId === exerciseId)}
          target={workout.targets?.find((t) => t.exerciseId === exerciseId)}
          isFirst={i === 0}
          isLast={i === order.length - 1}
          onQuickAdd={(values) => {
            onSetLogged?.(exerciseId, exercises.get(exerciseId)?.name);
            void repo.addSet({ workoutId: workout.id, exerciseId, ...values });
          }}
          onCustomAdd={(initial) => setEditing({ mode: 'new', exerciseId, initial })}
          onEditSet={(set) => setEditing({ mode: 'edit', set })}
          onMove={(delta) => void repo.moveExerciseInWorkout(workout.id, exerciseId, delta)}
          onRemove={() => askRemove(exerciseId)}
        />
      ))}

      <Button
        variant="secondary"
        onClick={() => setPicking(true)}
        className="min-h-14 border border-dashed border-neutral-600"
      >
        <PlusIcon className="size-5" /> Añadir ejercicios
      </Button>

      {picking && (
        <ExercisePicker
          usedIds={order}
          onConfirm={(ids) => {
            setPicking(false);
            void repo.addExercisesToWorkout(workout.id, ids);
          }}
          onClose={() => setPicking(false)}
        />
      )}

      {editing && (
        <SetEditor
          key={editing.mode === 'edit' ? editing.set.id : `new-${editing.exerciseId}`}
          title={editing.mode === 'edit' ? `Editar · ${editingName}` : editingName}
          measure={editingExerciseId ? exercises.get(editingExerciseId)?.measure : undefined}
          initial={editing.mode === 'edit' ? editing.set : (editing.initial ?? undefined)}
          onSave={save}
          onDelete={
            editing.mode === 'edit'
              ? async () => {
                  await repo.deleteSet(editing.set.id);
                  setEditing(null);
                }
              : undefined
          }
          onClose={() => setEditing(null)}
        />
      )}

      {removing && (
        <ConfirmDialog
          title={`¿Quitar ${exercises.get(removing.exerciseId)?.name ?? 'el ejercicio'}?`}
          confirmLabel={`Quitar y borrar ${plural(removing.setCount, 'serie')}`}
          danger
          onConfirm={() => {
            void repo.removeExerciseFromWorkout(workout.id, removing.exerciseId);
            setRemoving(null);
          }}
          onCancel={() => setRemoving(null)}
        >
          Se borrarán las series de este ejercicio en este entreno.
        </ConfirmDialog>
      )}
    </div>
  );
}

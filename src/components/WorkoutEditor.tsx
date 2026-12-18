import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { repo } from '../db/repo';
import { fetchExerciseMap, fetchLastSession, fetchWorkoutSets } from '../db/queries';
import type { Exercise, Workout, WorkoutSet } from '../db/types';
import { exerciseOrder } from '../lib/calculations';
import ExerciseBlock from './ExerciseBlock';
import ExercisePicker from './ExercisePicker';
import SetEditor, { type SetValues } from './SetEditor';
import { Button } from './ui';
import { PlusIcon } from './icons';

type Editing =
  | { mode: 'new'; exercise: Exercise; initial?: Partial<SetValues> }
  | { mode: 'edit'; set: WorkoutSet };

/** Exercises and sets of one workout. Shared by the active workout and the history detail. */
export default function WorkoutEditor({ workout }: { workout: Workout }) {
  const sets = useLiveQuery(() => fetchWorkoutSets(workout.id), [workout.id]);
  const exercises = useLiveQuery(fetchExerciseMap, []);
  const [picking, setPicking] = useState(false);
  const [editing, setEditing] = useState<Editing | null>(null);

  if (!sets || !exercises) return null;
  const order = exerciseOrder(sets);

  const pickExercise = async (exercise: Exercise) => {
    setPicking(false);
    // Pre-fill with the last set done of this exercise: today, or the previous session.
    const today = sets.filter((s) => s.exerciseId === exercise.id).at(-1);
    const previous = today ?? (await fetchLastSession(exercise.id, workout))?.sets[0];
    setEditing({ mode: 'new', exercise, initial: previous });
  };

  const addCopy = (exerciseId: number) => {
    const last = sets.filter((s) => s.exerciseId === exerciseId).at(-1);
    if (!last) return;
    void repo.addSet({
      workoutId: workout.id,
      exerciseId,
      reps: last.reps,
      weightKg: last.weightKg,
      rpe: last.rpe,
    });
  };

  const save = async (values: SetValues) => {
    if (!editing) return;
    if (editing.mode === 'new') {
      await repo.addSet({ workoutId: workout.id, exerciseId: editing.exercise.id, ...values });
    } else {
      await repo.updateSet(editing.set.id, values);
    }
    setEditing(null);
  };

  const editingTitle =
    editing?.mode === 'new'
      ? editing.exercise.name
      : editing
        ? `Editar · ${exercises.get(editing.set.exerciseId)?.name ?? 'serie'}`
        : '';

  return (
    <div className="flex flex-col gap-3">
      {order.map((exerciseId) => (
        <ExerciseBlock
          key={exerciseId}
          workout={workout}
          exerciseId={exerciseId}
          exercise={exercises.get(exerciseId)}
          sets={sets.filter((s) => s.exerciseId === exerciseId)}
          onAddSet={() => addCopy(exerciseId)}
          onEditSet={(set) => setEditing({ mode: 'edit', set })}
        />
      ))}

      <Button
        variant="secondary"
        onClick={() => setPicking(true)}
        className="min-h-14 border border-dashed border-neutral-600"
      >
        <PlusIcon className="size-5" /> Añadir ejercicio
      </Button>

      {picking && (
        <ExercisePicker usedIds={order} onSelect={pickExercise} onClose={() => setPicking(false)} />
      )}

      {editing && (
        <SetEditor
          key={editing.mode === 'edit' ? editing.set.id : `new-${editing.exercise.id}`}
          title={editingTitle}
          initial={editing.mode === 'edit' ? editing.set : editing.initial}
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
    </div>
  );
}

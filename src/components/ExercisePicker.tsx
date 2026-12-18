import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { repo } from '../db/repo';
import { MUSCLE_GROUPS, type Exercise, type MuscleGroup } from '../db/types';
import Modal from './Modal';
import { Button, inputClass } from './ui';

interface Props {
  onSelect: (exercise: Exercise) => void;
  onClose: () => void;
  /** Exercises already in the workout, shown with a mark. */
  usedIds?: readonly number[];
}

/** Lowercase and strip accents so "biceps" matches "Bíceps". */
const normalize = (s: string) =>
  s
    .toLocaleLowerCase('es')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '');

export default function ExercisePicker({ onSelect, onClose, usedIds = [] }: Props) {
  const exercises = useLiveQuery(() => db.exercises.toArray(), []) as Exercise[] | undefined;
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState<MuscleGroup | null>(null);

  const filtered = useMemo(() => {
    const q = normalize(query.trim());
    return (exercises ?? [])
      .filter((e) => (group ? e.muscleGroup === group : true))
      .filter((e) => (q ? normalize(e.name).includes(q) : true))
      .sort((a, b) => a.name.localeCompare(b.name, 'es'));
  }, [exercises, query, group]);

  const createFromQuery = async () => {
    const name = query.trim();
    const id = await repo.addExercise(name, group ?? 'Otros');
    const created = await db.exercises.get(id);
    if (created) onSelect(created as Exercise);
  };

  return (
    <Modal title="Elegir ejercicio" onClose={onClose} fullHeight>
      <input
        type="search"
        placeholder="Buscar ejercicio…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className={inputClass}
        aria-label="Buscar ejercicio"
      />
      <div className="-mx-4 my-3 flex gap-2 overflow-x-auto px-4 pb-1">
        {[null, ...MUSCLE_GROUPS].map((g) => (
          <button
            key={g ?? 'all'}
            type="button"
            onClick={() => setGroup(g)}
            className={`min-h-11 shrink-0 rounded-full px-4 text-sm font-medium ${
              group === g ? 'bg-accent text-neutral-950' : 'bg-surface-2 text-neutral-300'
            }`}
          >
            {g ?? 'Todos'}
          </button>
        ))}
      </div>
      <ul className="divide-y divide-neutral-800">
        {filtered.map((e) => (
          <li key={e.id}>
            <button
              type="button"
              onClick={() => onSelect(e)}
              className="flex min-h-14 w-full items-center justify-between gap-3 py-2 text-left active:bg-surface-2"
            >
              <span>
                <span className="block font-medium">{e.name}</span>
                <span className="text-sm text-neutral-400">{e.muscleGroup}</span>
              </span>
              {usedIds.includes(e.id) && (
                <span className="text-sm text-neutral-400">En el entreno</span>
              )}
            </button>
          </li>
        ))}
      </ul>
      {exercises && filtered.length === 0 && (
        <div className="py-6 text-center">
          <p className="mb-3 text-neutral-400">No hay ejercicios que coincidan.</p>
          {query.trim() && (
            <Button variant="primary" onClick={createFromQuery}>
              Crear «{query.trim()}» ({group ?? 'Otros'})
            </Button>
          )}
        </div>
      )}
    </Modal>
  );
}

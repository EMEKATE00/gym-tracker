import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { repo } from '../db/repo';
import { MUSCLE_GROUPS, type Exercise, type MuscleGroup } from '../db/types';
import { recentExerciseIds } from '../lib/calculations';
import Modal from './Modal';
import { Button, SectionTitle, inputClass } from './ui';

interface Props {
  /** Called with the chosen exercises, in the order they were tapped. */
  onConfirm: (exerciseIds: number[]) => void;
  onClose: () => void;
  /** Exercises already in the workout: shown as such and not selectable again. */
  usedIds?: readonly number[];
}

/** Lowercase and strip accents so "biceps" matches "Bíceps". */
const normalize = (s: string) =>
  s
    .toLocaleLowerCase('es')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '');

function CheckMark({ checked }: { checked: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`flex size-6 shrink-0 items-center justify-center rounded-xs border text-sm ${
        checked ? 'border-accent bg-accent text-ink' : 'border-neutral-600'
      }`}
    >
      {checked ? '✓' : ''}
    </span>
  );
}

export default function ExercisePicker({ onConfirm, onClose, usedIds = [] }: Props) {
  const data = useLiveQuery(async () => {
    const [exercises, workouts, sets] = await Promise.all([
      db.exercises.toArray(),
      db.workouts.toArray(),
      db.sets.toArray(),
    ]);
    return { exercises, recent: recentExerciseIds(workouts, sets, 8) };
  }, []);
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState<MuscleGroup | null>(null);
  const [selected, setSelected] = useState<number[]>([]);

  const filtered = useMemo(() => {
    const q = normalize(query.trim());
    return (data?.exercises ?? [])
      .filter((e) => (group ? e.muscleGroup === group : true))
      .filter((e) => (q ? normalize(e.name).includes(q) : true))
      .sort((a, b) => a.name.localeCompare(b.name, 'es'));
  }, [data, query, group]);

  const byId = new Map((data?.exercises ?? []).map((e) => [e.id, e]));
  const showRecent = !query.trim() && !group && (data?.recent.length ?? 0) > 0;
  const recent = showRecent
    ? data!.recent.map((id) => byId.get(id)).filter((e): e is Exercise => e !== undefined)
    : [];

  const toggle = (id: number) =>
    setSelected((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));

  const createFromQuery = async () => {
    const id = await repo.addExercise(query.trim(), group ?? 'Otros');
    setSelected((cur) => [...cur, id]);
    setQuery('');
  };

  const row = (e: Exercise) => {
    const used = usedIds.includes(e.id);
    const checked = selected.includes(e.id);
    return (
      <li key={e.id}>
        <button
          type="button"
          disabled={used}
          onClick={() => toggle(e.id)}
          aria-pressed={checked}
          className="flex min-h-14 w-full items-center gap-3 py-2 text-left active:bg-surface-2 disabled:opacity-40"
        >
          <CheckMark checked={checked || used} />
          <span className="flex-1">
            <span className="block font-medium">{e.name}</span>
            <span className="text-sm text-neutral-400">
              {used ? 'Ya está en el entreno' : e.muscleGroup}
            </span>
          </span>
        </button>
      </li>
    );
  };

  return (
    <Modal title="Añadir ejercicios" onClose={onClose} fullHeight>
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
            className={`label min-h-10 shrink-0 rounded-sm border px-3 ${
              group === g
                ? 'border-accent bg-accent text-ink'
                : 'border-line-strong text-neutral-400'
            }`}
          >
            {g ?? 'Todos'}
          </button>
        ))}
      </div>

      {showRecent && (
        <>
          <SectionTitle>Recientes</SectionTitle>
          <ul className="mb-4 divide-y divide-neutral-800">{recent.map(row)}</ul>
          <SectionTitle>Todos</SectionTitle>
        </>
      )}
      <ul className="divide-y divide-neutral-800">{filtered.map(row)}</ul>

      {data && filtered.length === 0 && (
        <div className="py-6 text-center">
          <p className="mb-3 text-neutral-400">No hay ejercicios que coincidan.</p>
          {query.trim() && (
            <Button variant="primary" onClick={() => void createFromQuery()}>
              Crear «{query.trim()}» ({group ?? 'Otros'})
            </Button>
          )}
        </div>
      )}

      {/* Sticky footer: always reachable with the thumb. */}
      <div className="sticky -bottom-4 -mx-4 -mb-4 mt-auto border-t border-line bg-[#131313] px-4 pt-3 pb-4">
        <Button
          variant="primary"
          className="min-h-12 w-full text-lg"
          disabled={selected.length === 0}
          onClick={() => onConfirm(selected)}
        >
          {selected.length === 0
            ? 'Elige uno o varios'
            : `Añadir ${selected.length} ${selected.length === 1 ? 'ejercicio' : 'ejercicios'}`}
        </Button>
      </div>
    </Modal>
  );
}

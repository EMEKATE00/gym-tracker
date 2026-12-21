import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { SearchIcon } from '../components/icons';
import { SectionTitle } from '../components/ui';
import { recipesWithMacros } from '../data/recipes';
import { db } from '../db/db';
import type { CalendarEvent, Exercise, JournalEntry, Transaction } from '../db/types';
import { useRecipePrefs } from '../hooks/useRecipePrefs';
import { buildSearchItems, searchAll } from '../lib/search';

const EXAMPLES = ['press', 'avena', 'súper', 'pollo'];

export default function SearchPage() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const { custom } = useRecipePrefs();
  const sources = useLiveQuery(async () => {
    const [exercises, routines, foods, events, transactions, workouts, journal] = await Promise.all(
      [
        db.exercises.toArray() as Promise<Exercise[]>,
        db.routines.toArray(),
        db.foods.toArray(),
        db.events.toArray() as Promise<CalendarEvent[]>,
        db.transactions.toArray() as Promise<Transaction[]>,
        db.workouts.toArray(),
        db.journal.toArray() as Promise<JournalEntry[]>,
      ],
    );
    const trained = new Set((await db.sets.toArray()).map((s) => s.exerciseId));
    return { exercises, routines, foods, events, transactions, workouts, journal, trained };
  }, []);
  const items = sources && buildSearchItems({ ...sources, recipes: recipesWithMacros(custom) });
  const groups = items ? searchAll(items, query) : [];
  const searching = query.trim().length >= 2;

  return (
    <>
      <div className="sticky top-0 z-20 -mx-4 flex items-center gap-2 border-b border-line bg-ink/95 px-4 pt-2 pb-3 backdrop-blur-xl">
        <label className="flex min-h-12 min-w-0 flex-1 items-center gap-2 rounded-sm border border-line-strong bg-black/40 px-3 focus-within:border-accent">
          <SearchIcon className="size-5 shrink-0 text-neutral-500" />
          <input
            type="search"
            autoFocus
            enterKeyHint="search"
            aria-label="Buscar en toda la app"
            placeholder="Recetas, ejercicios, gastos, notas…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="min-w-0 flex-1 bg-transparent text-base text-white placeholder:text-neutral-600 focus:outline-none"
          />
        </label>
        <button
          type="button"
          onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/'))}
          className="label min-h-12 px-1 text-neutral-300"
        >
          Cerrar
        </button>
      </div>

      {!searching ? (
        <div className="mt-8">
          <p className="text-neutral-400">
            Busca en todo: recetas (también por ingrediente), ejercicios, rutinas, alimentos,
            eventos y notas de la agenda, gastos, entrenos y tu diario.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {EXAMPLES.map((ex) => (
              <button
                key={ex}
                type="button"
                onClick={() => setQuery(ex)}
                className="label min-h-10 rounded-sm border border-line-strong px-3 text-neutral-300"
              >
                {ex}
              </button>
            ))}
          </div>
        </div>
      ) : groups.length === 0 ? (
        <p className="mt-10 text-center text-neutral-400" role="status">
          Nada con «{query.trim()}».
        </p>
      ) : (
        <div className="mt-5 flex flex-col gap-6" role="status" aria-live="polite">
          <p className="sr-only">{groups.reduce((n, g) => n + g.total, 0)} resultados</p>
          {groups.map((g) => (
            <section key={g.group} aria-label={g.label}>
              <SectionTitle>
                {g.label}
                {g.total > g.items.length && ` · ${g.items.length} de ${g.total}`}
              </SectionTitle>
              <ul className="panel divide-y divide-line">
                {g.items.map((it) => (
                  <li key={it.key}>
                    <Link to={it.to} className="block px-4 py-3 active:bg-surface-2">
                      <span className="block truncate font-medium">{it.title}</span>
                      <span className="label mt-0.5 block truncate text-neutral-500">
                        {it.detail}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </>
  );
}

import { useState } from 'react';
import { BASE_FOODS } from '../../data/foods';
import type { Ingredient } from '../../data/recipes';
import { matchesQuery } from '../../lib/days';
import { formatNumber, parseDecimal } from '../../lib/format';
import { Button, inputClass } from '../ui';

interface Props {
  servings: number;
  initial: Ingredient[];
  onSave: (ingredients: Ingredient[]) => void;
  onCancel: () => void;
}

/** Your version of a recipe: change amounts, remove or add ingredients. */
export default function IngredientEditor({ servings, initial, onSave, onCancel }: Props) {
  const [rows, setRows] = useState(() =>
    initial.map(([n, g]) => ({ name: n, text: formatNumber(g) })),
  );
  const [query, setQuery] = useState('');
  const parsed = rows.map((r) => ({ name: r.name, grams: parseDecimal(r.text) }));
  const valid =
    parsed.length > 0 && parsed.every((r) => r.grams !== null && r.grams > 0 && r.grams <= 5000);
  const used = new Set(rows.map((r) => r.name));
  const results = query.trim()
    ? BASE_FOODS.filter((f) => !used.has(f.name) && matchesQuery(f.name, query)).slice(0, 6)
    : [];

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-neutral-400">
        Cantidades de la receta completa ({servings === 1 ? '1 ración' : `${servings} raciones`}).
      </p>
      <ul className="flex flex-col gap-2">
        {rows.map((r, i) => {
          const bad = parsed[i]!.grams === null || parsed[i]!.grams! <= 0;
          return (
            <li key={r.name} className="flex items-center gap-2">
              <span className="min-w-0 flex-1 text-sm">{r.name}</span>
              <input
                type="text"
                inputMode="decimal"
                aria-label={`Gramos de ${r.name}`}
                value={r.text}
                onFocus={(e) => e.target.select()}
                onChange={(e) =>
                  setRows((prev) =>
                    prev.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)),
                  )
                }
                className={`min-h-11 w-20 rounded-xl border bg-white/[0.04] text-center font-semibold tabular-nums focus:outline-none ${bad ? 'border-red-500' : 'border-white/10 focus:border-white'}`}
              />
              <span className="text-sm text-neutral-500">g</span>
              <button
                type="button"
                aria-label={`Quitar ${r.name}`}
                onClick={() => setRows((prev) => prev.filter((_, j) => j !== i))}
                className="flex size-11 items-center justify-center rounded-full text-xl text-neutral-400 active:bg-white/10"
              >
                ×
              </button>
            </li>
          );
        })}
      </ul>
      <input
        type="search"
        className={inputClass}
        placeholder="Añadir ingrediente…"
        aria-label="Buscar ingrediente para añadir"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      {results.length > 0 && (
        <ul className="-mt-1 overflow-hidden rounded-2xl ring-1 ring-white/10">
          {results.map((f) => (
            <li key={f.key}>
              <button
                type="button"
                onClick={() => {
                  setRows((prev) => [
                    ...prev,
                    { name: f.name, text: formatNumber(f.servingG ?? 100) },
                  ]);
                  setQuery('');
                }}
                className="flex min-h-11 w-full items-center justify-between gap-2 px-3 text-left text-sm active:bg-white/10"
              >
                <span>{f.name}</span>
                <span className="text-neutral-500">+</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-2 grid grid-cols-2 gap-2">
        <Button onClick={onCancel}>Cancelar</Button>
        <Button
          variant="primary"
          disabled={!valid}
          onClick={() => onSave(parsed.map((r) => [r.name, r.grams!] as Ingredient))}
        >
          Guardar mi versión
        </Button>
      </div>
    </div>
  );
}

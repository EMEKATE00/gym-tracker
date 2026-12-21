import SectionHeader from '../components/SectionHeader';
import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { repo } from '../db/repo';
import type { Food } from '../db/types';
import { BASE_FOODS, FOOD_CATEGORIES, type FoodCategory } from '../data/foods';
import { matchesQuery } from '../lib/days';
import { formatInt, formatNumber, plural } from '../lib/format';
import ConfirmDialog from '../components/ConfirmDialog';
import Modal from '../components/Modal';
import CustomFoodForm from '../components/diet/CustomFoodForm';
import { Button, Card, SectionTitle, inputClass } from '../components/ui';
import { PlusIcon, SearchIcon } from '../components/icons';

function MacroLine({
  kcal,
  protein,
  carbs,
  fat,
}: Pick<Food, 'kcal' | 'protein' | 'carbs' | 'fat'>) {
  return (
    <span className="block text-sm text-neutral-400 tabular-nums">
      {formatInt(kcal)} kcal · P {formatNumber(protein)} · C {formatNumber(carbs)} · G{' '}
      {formatNumber(fat)} <span className="text-neutral-600">/100 g</span>
    </span>
  );
}

export default function FoodsPage() {
  const myFoods = useLiveQuery(() => db.foods.orderBy('name').toArray(), []);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<FoodCategory | null>(null);
  const [editing, setEditing] = useState<Food | 'new' | null>(null);
  const [deleting, setDeleting] = useState<Food | null>(null);

  const q = query.trim();
  const base = BASE_FOODS.filter(
    (f) => (!category || f.category === category) && (!q || matchesQuery(f.name, q)),
  );
  const mine = (myFoods ?? []).filter((f) => !q || matchesQuery(`${f.name} ${f.brand ?? ''}`, q));

  return (
    <>
      <SectionHeader
        section="dieta"
        action={
          <Button
            variant="primary"
            className="px-3"
            onClick={() => setEditing('new')}
            aria-label="Crear alimento"
          >
            <PlusIcon className="size-5" /> Crear
          </Button>
        }
      />

      <label className="relative mb-4 block">
        <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-neutral-500" />
        <input
          type="search"
          className={`${inputClass} pl-10`}
          placeholder="Buscar alimento"
          aria-label="Buscar alimento"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>

      <SectionTitle>Mis alimentos y productos</SectionTitle>
      {mine.length === 0 ? (
        <p className="mb-6 text-sm text-neutral-400">
          {myFoods?.length
            ? 'Ninguno coincide con la búsqueda.'
            : 'Aquí aparecen los alimentos que creas y los productos que escaneas.'}
        </p>
      ) : (
        <ul className="mb-6 divide-y divide-line panel">
          {mine.map((f) => (
            <li key={f.id} className="flex items-center gap-2 py-1 pr-1 pl-4">
              <button
                type="button"
                onClick={() => setEditing(f)}
                className="min-h-14 min-w-0 flex-1 py-2 text-left"
              >
                <span className="block truncate font-medium">
                  {f.name}
                  {f.brand && <span className="font-normal text-neutral-400"> · {f.brand}</span>}
                </span>
                <MacroLine kcal={f.kcal} protein={f.protein} carbs={f.carbs} fat={f.fat} />
              </button>
              <button
                type="button"
                onClick={() => setDeleting(f)}
                aria-label={`Borrar ${f.name}`}
                className="flex size-11 shrink-0 items-center justify-center text-xl text-neutral-500 active:text-white"
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}

      <SectionTitle>Base de la app · {plural(base.length, 'alimento')}</SectionTitle>
      <div className="-mx-4 mb-3 flex gap-2 overflow-x-auto px-4 pb-1">
        {[null, ...FOOD_CATEGORIES].map((c) => (
          <button
            key={c ?? 'all'}
            type="button"
            aria-pressed={category === c}
            onClick={() => setCategory(c)}
            className={`label min-h-10 shrink-0 rounded-sm border px-3 ${
              category === c
                ? 'border-accent bg-accent text-ink'
                : 'border-line-strong text-neutral-400'
            }`}
          >
            {c ?? 'Todos'}
          </button>
        ))}
      </div>
      <Card className="!p-0">
        <ul className="divide-y divide-line">
          {base.slice(0, 80).map((f) => (
            <li key={f.key} className="px-4 py-2.5">
              <span className="block">{f.name}</span>
              <MacroLine kcal={f.kcal} protein={f.protein} carbs={f.carbs} fat={f.fat} />
            </li>
          ))}
        </ul>
      </Card>
      {base.length > 80 && (
        <p className="mt-2 text-center text-sm text-neutral-500">Busca para ver más.</p>
      )}

      {editing && (
        <Modal
          title={editing === 'new' ? 'Nuevo alimento' : 'Editar alimento'}
          onClose={() => setEditing(null)}
        >
          <CustomFoodForm
            initial={editing === 'new' ? undefined : editing}
            onSave={async (draft) => {
              await repo.saveCustomFood(editing === 'new' ? draft : { ...draft, id: editing.id });
              setEditing(null);
            }}
          />
        </Modal>
      )}
      {deleting && (
        <ConfirmDialog
          title={`¿Borrar ${deleting.name}?`}
          confirmLabel="Borrar"
          danger
          onConfirm={() => {
            void repo.deleteFood(deleting.id);
            setDeleting(null);
          }}
          onCancel={() => setDeleting(null)}
        >
          Lo que ya registraste en tu diario no cambia.
        </ConfirmDialog>
      )}
    </>
  );
}

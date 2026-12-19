import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db/db';
import { repo } from '../../db/repo';
import { MEAL_LABELS, type Meal } from '../../db/types';
import {
  choiceFromFood,
  choiceFromOff,
  recentChoices,
  searchLocal,
  type FoodChoice,
} from '../../lib/foodSearch';
import { formatInt, formatNumber } from '../../lib/format';
import { fetchProduct, OffError, searchProducts, type OffProduct } from '../../lib/openFoodFacts';
import Modal from '../Modal';
import { Button, inputClass, SectionTitle } from '../ui';
import { CameraIcon, PlusIcon, SearchIcon } from '../icons';
import QuantityForm from './QuantityForm';
import BarcodeScanner from './BarcodeScanner';
import CustomFoodForm from './CustomFoodForm';

type Step =
  | { kind: 'search' }
  | { kind: 'scan' }
  | { kind: 'create'; barcode?: string }
  | { kind: 'amount'; choice: FoodChoice; grams?: number; product?: OffProduct };

interface Props {
  day: string;
  meal: Meal;
  onClose: () => void;
}

function FoodRow({
  choice,
  detail,
  onPick,
}: {
  choice: FoodChoice;
  detail?: string;
  onPick: () => void;
}) {
  return (
    <li>
      <button
        type="button"
        onClick={onPick}
        className="flex min-h-14 w-full items-center gap-3 rounded-xl px-2 py-2 text-left active:bg-surface-2"
      >
        <span className="min-w-0 flex-1">
          <span className="block truncate">{choice.name}</span>
          <span className="block truncate text-sm text-neutral-400">
            {[choice.brand, choice.tag, detail].filter(Boolean).join(' · ')}
          </span>
        </span>
        <span className="shrink-0 text-sm text-neutral-400 tabular-nums">
          {formatInt(choice.per100.kcal)} kcal/100 g
        </span>
      </button>
    </li>
  );
}

/** Find a food (yours, built-in, Open Food Facts or by barcode) and log an amount. */
export default function AddFoodSheet({ day, meal, onClose }: Props) {
  const [step, setStep] = useState<Step>({ kind: 'search' });
  const [query, setQuery] = useState('');
  const [off, setOff] = useState<{ query: string; results?: OffProduct[]; error?: string } | null>(
    null,
  );
  const [scanMessage, setScanMessage] = useState('');

  const myFoods = useLiveQuery(() => db.foods.orderBy('name').toArray(), []);
  const recentEntries = useLiveQuery(
    () => db.mealEntries.orderBy('createdAt').reverse().limit(300).toArray(),
    [],
  );
  const recents = useMemo(() => recentChoices(recentEntries ?? []), [recentEntries]);
  const results = useMemo(() => searchLocal(query, myFoods ?? []), [query, myFoods]);

  const searchOff = async () => {
    const q = query.trim();
    if (!q) return;
    setOff({ query: q });
    try {
      setOff({ query: q, results: await searchProducts(q) });
    } catch (e) {
      setOff({ query: q, error: e instanceof OffError ? e.message : 'Error inesperado.' });
    }
  };

  const onCode = async (code: string) => {
    setScanMessage('Buscando el producto…');
    setStep({ kind: 'search' });
    try {
      const saved = await db.foods.where('barcode').equals(code).first();
      if (saved) {
        setScanMessage('');
        setStep({ kind: 'amount', choice: choiceFromFood(saved) });
        return;
      }
      const product = await fetchProduct(code);
      if (product) {
        setScanMessage('');
        setStep({ kind: 'amount', choice: choiceFromOff(product), product });
      } else {
        setScanMessage('');
        setStep({ kind: 'create', barcode: code });
      }
    } catch (e) {
      setScanMessage(e instanceof OffError ? e.message : 'No se pudo buscar el producto.');
    }
  };

  const add = async (choice: FoodChoice, grams: number, toMeal: Meal, product?: OffProduct) => {
    let ref = choice.ref;
    // Products from Open Food Facts are kept on the device for next time.
    if (product) ref = `food:${await repo.upsertOffFood(product)}`;
    await repo.addMealEntry({
      day,
      meal: toMeal,
      name: choice.name,
      brand: choice.brand,
      grams,
      per100: choice.per100,
      ref,
      servingG: choice.servingG,
    });
    onClose();
  };

  const title =
    step.kind === 'scan'
      ? 'Escanear código'
      : step.kind === 'create'
        ? 'Nuevo alimento'
        : `Añadir a ${MEAL_LABELS[meal].toLowerCase()}`;

  return (
    <Modal title={title} onClose={onClose} fullHeight>
      {step.kind !== 'search' && (
        <button
          type="button"
          onClick={() => setStep({ kind: 'search' })}
          className="-ml-2 mb-2 min-h-11 self-start px-2 text-neutral-400"
        >
          ‹ Volver a buscar
        </button>
      )}

      {step.kind === 'amount' && (
        <QuantityForm
          choice={step.choice}
          grams={step.grams}
          meal={meal}
          submitLabel="Añadir"
          onSubmit={(grams, m) => add(step.choice, grams, m, step.product)}
        />
      )}

      {step.kind === 'scan' && <BarcodeScanner onCode={onCode} />}

      {step.kind === 'create' && (
        <>
          {step.barcode && (
            <p className="mb-3 rounded-2xl bg-white/[0.05] p-3 text-sm text-neutral-300">
              Este código no está en Open Food Facts. Créalo con los datos de la etiqueta y la
              próxima vez lo encontrarás al escanearlo.
            </p>
          )}
          <CustomFoodForm
            barcode={step.barcode}
            onSave={async (draft) => {
              const id = await repo.saveCustomFood(draft);
              const food = (await db.foods.get(id))!;
              setStep({ kind: 'amount', choice: choiceFromFood(food) });
            }}
          />
        </>
      )}

      {step.kind === 'search' && (
        <>
          <div className="sticky -top-0 z-10 -mx-4 bg-neutral-900 px-4 pb-2">
            <label className="relative block">
              <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-neutral-500" />
              <input
                type="search"
                className={`${inputClass} pl-10`}
                placeholder="Buscar alimento o receta"
                aria-label="Buscar alimento"
                autoComplete="off"
                enterKeyHint="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setOff(null);
                }}
              />
            </label>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <Button onClick={() => setStep({ kind: 'scan' })}>
                <CameraIcon className="size-5" /> Escanear
              </Button>
              <Button onClick={() => setStep({ kind: 'create' })}>
                <PlusIcon className="size-5" /> Crear
              </Button>
            </div>
          </div>

          {scanMessage && (
            <p
              role="status"
              className="my-2 rounded-2xl bg-white/[0.05] p-3 text-sm text-neutral-300"
            >
              {scanMessage}
            </p>
          )}

          {query.trim() === '' ? (
            <>
              {recents.length > 0 && (
                <section className="mt-3">
                  <SectionTitle>Recientes</SectionTitle>
                  <ul>
                    {recents.map((c) => (
                      <FoodRow
                        key={c.ref}
                        choice={c}
                        detail={`última vez ${formatNumber(c.lastGrams)} g`}
                        onPick={() => setStep({ kind: 'amount', choice: c, grams: c.lastGrams })}
                      />
                    ))}
                  </ul>
                </section>
              )}
              {myFoods && myFoods.length > 0 && (
                <section className="mt-3">
                  <SectionTitle>Mis alimentos y productos</SectionTitle>
                  <ul>
                    {myFoods.map((f) => (
                      <FoodRow
                        key={f.id}
                        choice={choiceFromFood(f)}
                        onPick={() => setStep({ kind: 'amount', choice: choiceFromFood(f) })}
                      />
                    ))}
                  </ul>
                </section>
              )}
              {recents.length === 0 && !myFoods?.length && (
                <p className="py-8 text-center text-neutral-400">
                  Busca entre más de 130 alimentos y recetas, o escanea el código de barras de un
                  producto.
                </p>
              )}
            </>
          ) : (
            <>
              <ul className="mt-2">
                {results.map((c) => (
                  <FoodRow
                    key={c.ref}
                    choice={c}
                    onPick={() => setStep({ kind: 'amount', choice: c })}
                  />
                ))}
              </ul>
              {results.length === 0 && !off && (
                <p className="py-4 text-center text-neutral-400">Nada en la base de la app.</p>
              )}

              {off?.query !== query.trim() ? (
                <Button className="mt-2 w-full" onClick={searchOff}>
                  Buscar «{query.trim()}» en Open Food Facts
                </Button>
              ) : (
                <section className="mt-4">
                  <SectionTitle>Open Food Facts</SectionTitle>
                  {!off.results && !off.error && (
                    <p role="status" className="py-4 text-center text-neutral-400">
                      Buscando productos…
                    </p>
                  )}
                  {off.error && (
                    <p role="alert" className="py-4 text-center text-red-300">
                      {off.error}
                    </p>
                  )}
                  {off.results?.length === 0 && (
                    <p className="py-4 text-center text-neutral-400">
                      Sin resultados. Prueba con la marca o escanea el código.
                    </p>
                  )}
                  <ul>
                    {off.results?.map((p) => (
                      <FoodRow
                        key={p.barcode}
                        choice={choiceFromOff(p)}
                        onPick={() =>
                          setStep({ kind: 'amount', choice: choiceFromOff(p), product: p })
                        }
                      />
                    ))}
                  </ul>
                  {off.results && off.results.length > 0 && (
                    <p className="mt-2 text-xs text-neutral-500">
                      Datos aportados por la comunidad de Open Food Facts: revisa que cuadren con la
                      etiqueta.
                    </p>
                  )}
                </section>
              )}
            </>
          )}
        </>
      )}
    </Modal>
  );
}

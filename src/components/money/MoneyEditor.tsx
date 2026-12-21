import { useState } from 'react';
import Modal from '../Modal';
import { Button, inputClass, Segmented } from '../ui';
import { repo } from '../../db/repo';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  type MoneyCategory,
  type MoneyKind,
  type Transaction,
} from '../../db/types';
import { categoryLabel, parseEuros } from '../../lib/money';

/** Add (no `tx`) or edit an expense or income. */
export default function MoneyEditor({
  tx,
  day,
  kind: initialKind = 'expense',
  onClose,
}: {
  tx?: Transaction;
  day: string;
  kind?: MoneyKind;
  onClose: () => void;
}) {
  const [kind, setKind] = useState<MoneyKind>(tx?.kind ?? initialKind);
  const [amount, setAmount] = useState(tx ? (tx.cents / 100).toFixed(2).replace('.', ',') : '');
  const [category, setCategory] = useState<MoneyCategory>(
    tx?.category ?? (initialKind === 'income' ? 'nomina' : 'comida'),
  );
  const [note, setNote] = useState(tx?.note ?? '');
  const [date, setDate] = useState(tx?.day ?? day);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const cents = parseEuros(amount);
  const categories: readonly MoneyCategory[] =
    kind === 'expense' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;
  const canSave = cents !== null && /^\d{4}-\d{2}-\d{2}$/.test(date);

  function changeKind(k: MoneyKind) {
    setKind(k);
    // Keep the category only if it exists for the other kind ("otro").
    const list: readonly MoneyCategory[] = k === 'expense' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;
    if (!list.includes(category)) setCategory(list[0]!);
  }

  async function save() {
    if (cents === null || !canSave) return;
    const data = { day: date, kind, cents, category, note };
    if (tx) await repo.updateTransaction(tx.id, data);
    else await repo.addTransaction(data);
    onClose();
  }

  return (
    <Modal
      title={tx ? 'Editar movimiento' : kind === 'expense' ? 'Nuevo gasto' : 'Nuevo ingreso'}
      onClose={onClose}
    >
      <form
        className="flex flex-col gap-5"
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        <Segmented
          value={kind}
          onChange={changeKind}
          options={[
            { value: 'expense', label: 'Gasto' },
            { value: 'income', label: 'Ingreso' },
          ]}
        />

        <label className="flex flex-col gap-1.5">
          <span className="label text-neutral-500">Importe</span>
          <span className="flex items-baseline gap-2 border-b-2 border-line-strong focus-within:border-accent">
            <span aria-hidden="true" className="font-display text-[2.75rem] text-neutral-500">
              {kind === 'expense' ? '−' : '+'}
            </span>
            <input
              type="text"
              inputMode="decimal"
              autoComplete="off"
              enterKeyHint="done"
              autoFocus={!tx}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0,00"
              aria-invalid={amount !== '' && cents === null ? true : undefined}
              className="font-display min-w-0 flex-1 bg-transparent py-1 text-[2.75rem] text-white placeholder:text-neutral-700 focus:outline-none"
            />
            <span aria-hidden="true" className="font-display text-[2rem] text-neutral-500">
              €
            </span>
          </span>
          {amount !== '' && cents === null && (
            <span className="text-sm text-red-300">Escribe un importe, por ejemplo 3,15</span>
          )}
        </label>

        <fieldset>
          <legend className="label mb-2 text-neutral-500">Categoría</legend>
          <div className="flex flex-wrap gap-2">
            {categories.map((c) => {
              const on = c === category;
              return (
                <button
                  key={c}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setCategory(c)}
                  className={`label min-h-10 rounded-sm border px-3 transition-colors ${
                    on ? 'border-accent bg-accent text-ink' : 'border-line-strong text-neutral-400'
                  }`}
                >
                  {categoryLabel(kind, c)}
                </button>
              );
            })}
          </div>
        </fieldset>

        <div className="grid grid-cols-[1fr_auto] gap-3">
          <label className="flex min-w-0 flex-col gap-1.5">
            <span className="label text-neutral-500">Concepto (opcional)</span>
            <input
              className={inputClass}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={kind === 'expense' ? 'Menú del día' : 'Me devolvió Álex'}
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="label text-neutral-500">Día</span>
            <input
              type="date"
              className={inputClass}
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </label>
        </div>

        <Button type="submit" variant="primary" disabled={!canSave}>
          Guardar
        </Button>
        {tx &&
          (confirmDelete ? (
            <Button
              variant="danger"
              onClick={() => void repo.deleteTransaction(tx.id).then(onClose)}
            >
              Sí, borrar
            </Button>
          ) : (
            <Button variant="ghost" onClick={() => setConfirmDelete(true)}>
              Borrar
            </Button>
          ))}
      </form>
    </Modal>
  );
}

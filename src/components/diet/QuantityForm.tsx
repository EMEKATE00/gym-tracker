import { useState } from 'react';
import { MEALS, MEAL_LABELS, type Meal } from '../../db/types';
import { formatInt, formatNumber, parseDecimal } from '../../lib/format';
import { macrosFor } from '../../lib/nutrition';
import type { FoodChoice } from '../../lib/foodSearch';
import DecimalInput from '../DecimalInput';
import { Button } from '../ui';

interface Props {
  choice: FoodChoice;
  grams?: number;
  meal: Meal;
  submitLabel: string;
  onSubmit: (grams: number, meal: Meal) => void | Promise<void>;
  onDelete?: () => void;
}

/** Amount and meal for one food, with live calories and macros. */
export default function QuantityForm({
  choice,
  grams,
  meal: initialMeal,
  submitLabel,
  onSubmit,
  onDelete,
}: Props) {
  const [text, setText] = useState(() => formatNumber(grams ?? choice.servingG ?? 100));
  const [meal, setMeal] = useState(initialMeal);
  const [busy, setBusy] = useState(false);
  const value = parseDecimal(text);
  const valid = value !== null && value > 0 && value <= 5000;
  const m = macrosFor(choice.per100, valid ? value : 0);

  const presets: { label: string; grams: number }[] = [];
  if (choice.servingG) {
    const unit = choice.servingLabel ?? '1 ración';
    presets.push({ label: `${unit} (${formatNumber(choice.servingG)} g)`, grams: choice.servingG });
    if (unit === '1 ración') presets.push({ label: '½ ración', grams: choice.servingG / 2 });
  }
  if (choice.servingG !== 100) presets.push({ label: '100 g', grams: 100 });

  const submit = async () => {
    if (!valid) return;
    setBusy(true);
    try {
      await onSubmit(value, meal);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div>
        <p className="text-lg leading-tight font-semibold">{choice.name}</p>
        <p className="text-sm text-neutral-400">
          {choice.brand ? `${choice.brand} · ` : ''}
          {formatInt(choice.per100.kcal)} kcal por 100 g
        </p>
      </div>

      <div>
        <DecimalInput
          id="grams"
          label="Cantidad (gramos o ml)"
          value={text}
          onChange={setText}
          invalid={!valid && text !== ''}
        />
        {presets.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-2">
            {presets.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => setText(formatNumber(p.grams))}
                className="label min-h-10 rounded-sm border border-line-strong px-3 text-neutral-300 active:bg-white active:text-ink"
              >
                {p.label}
              </button>
            ))}
          </div>
        )}
      </div>

      <dl className="grid grid-cols-4 gap-2 rounded-2xl bg-white/[0.05] p-3 text-center">
        {(
          [
            ['kcal', m.kcal],
            ['Prot.', m.protein],
            ['Carb.', m.carbs],
            ['Grasa', m.fat],
          ] as const
        ).map(([label, v], i) => (
          <div key={label}>
            <dd className="text-lg font-semibold tabular-nums">
              {i === 0 ? formatInt(v) : formatNumber(Math.round(v * 10) / 10)}
            </dd>
            <dt className="text-xs text-neutral-400">{i === 0 ? label : `${label} g`}</dt>
          </div>
        ))}
      </dl>

      <fieldset>
        <legend className="mb-1 text-sm text-neutral-400">Comida</legend>
        <div className="flex flex-wrap gap-2">
          {MEALS.map((key) => (
            <button
              key={key}
              type="button"
              aria-pressed={meal === key}
              onClick={() => setMeal(key)}
              className={`label min-h-10 rounded-sm border px-3 ${
                meal === key
                  ? 'border-accent bg-accent text-ink'
                  : 'border-line-strong text-neutral-400'
              }`}
            >
              {MEAL_LABELS[key]}
            </button>
          ))}
        </div>
      </fieldset>

      <Button variant="primary" onClick={submit} disabled={!valid || busy}>
        {submitLabel}
      </Button>
      {onDelete && (
        <Button variant="danger" onClick={onDelete}>
          Eliminar
        </Button>
      )}
    </div>
  );
}

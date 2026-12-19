import { useState } from 'react';
import type { Food } from '../../db/types';
import { formatNumber, parseDecimal } from '../../lib/format';
import { kcalFromMacros } from '../../lib/nutrition';
import DecimalInput from '../DecimalInput';
import { Button, inputClass } from '../ui';

type Draft = Omit<Food, 'id' | 'source' | 'createdAt'>;

/** Create one of your own foods, using the values of its nutrition label. */
export default function CustomFoodForm({
  barcode,
  initial,
  onSave,
}: {
  barcode?: string;
  /** Food being edited. */
  initial?: Draft;
  onSave: (food: Draft) => void | Promise<void>;
}) {
  const t = (n: number | undefined) => (n === undefined ? '' : formatNumber(n));
  const [name, setName] = useState(initial?.name ?? '');
  const [brand, setBrand] = useState(initial?.brand ?? '');
  const [values, setValues] = useState({
    kcal: t(initial?.kcal),
    protein: t(initial?.protein),
    carbs: t(initial?.carbs),
    fat: t(initial?.fat),
    serving: t(initial?.servingG),
  });
  const set = (k: keyof typeof values) => (v: string) => setValues((s) => ({ ...s, [k]: v }));
  const num = (k: keyof typeof values) => parseDecimal(values[k]);

  const macros = { protein: num('protein') ?? 0, carbs: num('carbs') ?? 0, fat: num('fat') ?? 0 };
  const kcal = num('kcal') ?? (values.kcal === '' ? Math.round(kcalFromMacros(macros)) : null);
  const serving = values.serving === '' ? undefined : num('serving');
  const valid =
    name.trim() !== '' &&
    kcal !== null &&
    kcal >= 0 &&
    serving !== null &&
    (['protein', 'carbs', 'fat'] as const).every((k) => values[k] === '' || (num(k) ?? -1) >= 0);

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (!valid) return;
        void onSave({
          name: name.trim(),
          brand: brand.trim() || undefined,
          barcode: barcode ?? initial?.barcode,
          kcal: kcal!,
          ...macros,
          servingG: serving && serving > 0 ? serving : undefined,
        });
      }}
    >
      <label className="block">
        <span className="mb-1 block text-sm text-neutral-400">Nombre</span>
        <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      <label className="block">
        <span className="mb-1 block text-sm text-neutral-400">Marca (opcional)</span>
        <input className={inputClass} value={brand} onChange={(e) => setBrand(e.target.value)} />
      </label>
      <p className="text-sm text-neutral-400">
        Valores por 100 g, como en la etiqueta.
        {barcode ? ` Código ${barcode}.` : ''}
      </p>
      <div className="grid grid-cols-2 gap-3">
        <DecimalInput
          id="f-kcal"
          label="Calorías (kcal)"
          value={values.kcal}
          onChange={set('kcal')}
          placeholder={values.kcal === '' && kcal ? String(kcal) : undefined}
        />
        <DecimalInput
          id="f-protein"
          label="Proteína (g)"
          value={values.protein}
          onChange={set('protein')}
        />
        <DecimalInput
          id="f-carbs"
          label="Carbohidratos (g)"
          value={values.carbs}
          onChange={set('carbs')}
        />
        <DecimalInput id="f-fat" label="Grasa (g)" value={values.fat} onChange={set('fat')} />
      </div>
      <DecimalInput
        id="f-serving"
        label="Ración habitual en g (opcional)"
        value={values.serving}
        onChange={set('serving')}
      />
      <Button type="submit" variant="primary" disabled={!valid}>
        Guardar alimento
      </Button>
    </form>
  );
}

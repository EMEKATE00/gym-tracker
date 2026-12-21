import { useState, type ComponentType, type SVGProps } from 'react';
import { MEAL_LABELS } from '../../db/types';
import { dayKey } from '../../lib/days';
import { mealForHour } from '../../lib/nutrition';
import EventEditor from '../calendar/EventEditor';
import AddFoodSheet from '../diet/AddFoodSheet';
import { CheckIcon, DietIcon, ScaleIcon, WalletIcon } from '../icons';
import MoneyEditor from '../money/MoneyEditor';
import WeightSheet from './WeightSheet';

type Sheet = 'money' | 'food' | 'task' | 'weight';

/** One row of "log it now" buttons: expense, food, task, weight. */
export default function QuickActions({ now }: { now: number }) {
  const [open, setOpen] = useState<Sheet | null>(null);
  const day = dayKey(now);
  const meal = mealForHour(new Date(now).getHours());
  const close = () => setOpen(null);

  const items: {
    id: Sheet;
    label: string;
    aria: string;
    Icon: ComponentType<SVGProps<SVGSVGElement>>;
  }[] = [
    { id: 'money', label: 'Gasto', aria: 'Apuntar gasto', Icon: WalletIcon },
    {
      id: 'food',
      label: MEAL_LABELS[meal],
      aria: `Añadir a ${MEAL_LABELS[meal].toLowerCase()}`,
      Icon: DietIcon,
    },
    { id: 'task', label: 'Tarea', aria: 'Añadir tarea para hoy', Icon: CheckIcon },
    { id: 'weight', label: 'Peso', aria: 'Registrar peso de hoy', Icon: ScaleIcon },
  ];

  return (
    <section className="mb-6" aria-label="Apuntar rápido">
      <div className="grid grid-cols-4 gap-px overflow-hidden rounded-md border border-line bg-line">
        {items.map(({ id, label, aria, Icon }) => (
          <button
            key={id}
            type="button"
            aria-label={aria}
            onClick={() => setOpen(id)}
            className="flex min-h-[4.5rem] flex-col items-center justify-center gap-1.5 bg-surface active:bg-surface-2"
          >
            <Icon className="size-[22px] text-neutral-200" strokeWidth={1.8} />
            <span className="label text-[0.625rem] text-neutral-400">
              <span className="text-accent">+</span> {label}
            </span>
          </button>
        ))}
      </div>
      {open === 'money' && <MoneyEditor day={day} onClose={close} />}
      {open === 'food' && <AddFoodSheet day={day} meal={meal} onClose={close} />}
      {open === 'task' && <EventEditor day={day} task onClose={close} />}
      {open === 'weight' && <WeightSheet onClose={close} />}
    </section>
  );
}

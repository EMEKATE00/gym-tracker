import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useCalendarData } from '../../hooks/useCalendarData';
import type { CalendarEvent } from '../../db/types';
import { occurrencesByDay } from '../../lib/calendar';
import { dayKey } from '../../lib/days';
import { MinusIcon, PlusIcon } from '../icons';
import MoneyEditor from '../money/MoneyEditor';
import { formatEuros } from '../../lib/money';
import { SectionTitle } from '../ui';
import EventEditor from './EventEditor';
import { EventRow } from './EventRow';

/** Home widget: today's events and tasks, tickable in place. */
export default function TodayAgenda({ now }: { now: number }) {
  const today = dayKey(now);
  const data = useCalendarData(today, today);
  const [editing, setEditing] = useState<{ event?: CalendarEvent } | null>(null);
  const [addingMoney, setAddingMoney] = useState(false);
  if (!data) return null;
  const occs = occurrencesByDay(data.events, [today]).get(today) ?? [];
  const pending = occs.filter((o) => o.event.task && !o.done).length;
  const spent = data.moneyByDay.get(today)?.expense ?? 0;

  return (
    <section className="mb-6">
      <SectionTitle>Agenda de hoy{pending > 0 && ` · ${pending} por hacer`}</SectionTitle>
      <div className="panel px-4 py-1">
        {occs.length === 0 ? (
          <p className="py-3 text-sm text-neutral-500">
            Nada apuntado. Recados, la compra, citas: todo cabe aquí.
          </p>
        ) : (
          <ul className="divide-y divide-line">
            {occs.map((o) => (
              <EventRow key={o.event.id} occ={o} onOpen={() => setEditing({ event: o.event })} />
            ))}
          </ul>
        )}
        <div className="flex items-center justify-between gap-3 border-t border-line py-1">
          <button
            type="button"
            onClick={() => setEditing({})}
            className="label flex min-h-11 items-center gap-1.5 text-accent"
          >
            <PlusIcon className="size-4" strokeWidth={2.4} /> Añadir para hoy
          </button>
          <Link to="/calendario" className="label flex min-h-11 items-center text-neutral-400">
            Ver calendario →
          </Link>
        </div>
        <div className="flex items-center justify-between gap-3 border-t border-line py-1">
          <Link
            to="/calendario/gastos"
            className="label flex min-h-11 items-center gap-2 text-neutral-400"
          >
            Gastado hoy
            <span className="font-cond text-base font-bold tracking-normal text-white normal-case">
              {formatEuros(spent)}
            </span>
          </Link>
          <button
            type="button"
            onClick={() => setAddingMoney(true)}
            className="label flex min-h-11 items-center gap-1.5 text-accent"
          >
            <MinusIcon className="size-4" strokeWidth={2.6} /> Apuntar gasto
          </button>
        </div>
      </div>
      {addingMoney && <MoneyEditor day={today} onClose={() => setAddingMoney(false)} />}
      {editing && (
        <EventEditor event={editing.event} day={today} onClose={() => setEditing(null)} />
      )}
    </section>
  );
}

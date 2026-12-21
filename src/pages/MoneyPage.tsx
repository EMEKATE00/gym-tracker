import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import MoneyEditor from '../components/money/MoneyEditor';
import { SectionTabs } from '../components/SectionHeader';
import { ChevronLeftIcon, ChevronRightIcon, MinusIcon, PlusIcon } from '../components/icons';
import { Button, Segmented, SectionTitle } from '../components/ui';
import { db } from '../db/db';
import type { MoneyKind, Transaction } from '../db/types';
import { useNow } from '../hooks/useNow';
import { dayKey, dayLabel, dayStart, isDayString } from '../lib/days';
import {
  categoryLabel,
  dailyExpenses,
  expensesByCategory,
  formatEuros,
  periodRange,
  shiftPeriod,
  totals,
  type Period,
  type Range,
} from '../lib/money';

const NEGATIVE = '#eb6263';
const dayMonth = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short' });
const monthYear = new Intl.DateTimeFormat('es-ES', { month: 'long', year: 'numeric' });
const weekdayLetter = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];

function periodLabel(period: Period, range: Range, today: string): string {
  if (period === 'day') return dayLabel(range.from, today);
  if (period === 'month') {
    const s = monthYear.format(dayStart(range.from));
    return s.charAt(0).toUpperCase() + s.slice(1);
  }
  const [a, b] = [dayMonth.format(dayStart(range.from)), dayMonth.format(dayStart(range.to))];
  return range.from.slice(5, 7) === range.to.slice(5, 7)
    ? `${Number(range.from.slice(8))}–${b}`
    : `${a} – ${b}`;
}

export default function MoneyPage() {
  const now = useNow(60_000);
  const today = dayKey(now);
  // ?dia=YYYY-MM-DD opens that day (search results link here).
  const [params] = useSearchParams();
  const linked = params.get('dia');
  const [period, setPeriod] = useState<Period>(isDayString(linked) ? 'day' : 'month');
  const [anchor, setAnchor] = useState(isDayString(linked) ? linked : today);
  const [editing, setEditing] = useState<{ tx?: Transaction; kind?: MoneyKind } | null>(null);

  const range = periodRange(period, anchor);
  const txs = useLiveQuery(
    () =>
      db.transactions.where('day').between(range.from, range.to, true, true).toArray() as Promise<
        Transaction[]
      >,
    [range.from, range.to],
  );
  const t = totals(txs ?? []);
  const label = periodLabel(period, range, today);
  const isCurrent = range.from <= today && today <= range.to;
  // New movements go on today when it is in view, otherwise on the first day shown.
  const newDay = isCurrent ? today : range.from;

  const byDay = new Map<string, Transaction[]>();
  for (const tx of [...(txs ?? [])].sort(
    (a, b) => b.day.localeCompare(a.day) || b.createdAt - a.createdAt,
  )) {
    byDay.set(tx.day, [...(byDay.get(tx.day) ?? []), tx]);
  }

  return (
    <>
      <SectionTabs section="agenda" className="mt-3" />

      <div className="mt-4">
        <Segmented
          value={period}
          onChange={(p) => {
            setPeriod(p);
            setAnchor(today);
          }}
          options={[
            { value: 'day', label: 'Día' },
            { value: 'week', label: 'Semana' },
            { value: 'month', label: 'Mes' },
          ]}
        />
      </div>

      <div className="mt-2 flex items-center justify-between">
        <button
          type="button"
          onClick={() => setAnchor(shiftPeriod(period, anchor, -1))}
          aria-label="Periodo anterior"
          className="flex size-11 items-center justify-center text-neutral-300 active:text-white"
        >
          <ChevronLeftIcon className="size-5" />
        </button>
        <button
          type="button"
          onClick={() => setAnchor(today)}
          disabled={isCurrent}
          className="label min-h-11 px-2 text-neutral-200 disabled:text-neutral-200"
          aria-label={isCurrent ? label : `${label}. Volver a hoy`}
        >
          {label}
        </button>
        <button
          type="button"
          onClick={() => setAnchor(shiftPeriod(period, anchor, 1))}
          aria-label="Periodo siguiente"
          className="flex size-11 items-center justify-center text-neutral-300 active:text-white"
        >
          <ChevronRightIcon className="size-5" />
        </button>
      </div>

      <section className="panel mt-2" aria-label="Balance">
        <div className="p-4">
          <p className="label text-neutral-500">Balance</p>
          <p
            className="font-display mt-1 text-[3.5rem] leading-none"
            style={{
              color: t.balance > 0 ? 'var(--color-accent)' : t.balance < 0 ? NEGATIVE : undefined,
            }}
          >
            {formatEuros(t.balance, true)}
          </p>
        </div>
        <dl className="grid grid-cols-2 border-t border-line">
          <div className="border-r border-line p-4">
            <dt className="label text-neutral-500">Ingresos</dt>
            <dd className="font-cond mt-1 text-2xl font-bold">{formatEuros(t.income)}</dd>
          </div>
          <div className="p-4">
            <dt className="label text-neutral-500">Gastos</dt>
            <dd className="font-cond mt-1 text-2xl font-bold">{formatEuros(t.expense)}</dd>
          </div>
        </dl>
      </section>

      <div className="mt-3 grid grid-cols-2 gap-3">
        <Button variant="primary" onClick={() => setEditing({ kind: 'expense' })}>
          <MinusIcon className="size-5" strokeWidth={2.6} /> Gasto
        </Button>
        <Button onClick={() => setEditing({ kind: 'income' })}>
          <PlusIcon className="size-5" /> Ingreso
        </Button>
      </div>

      {period !== 'day' && t.expense > 0 && (
        <DailyBars
          txs={txs ?? []}
          range={range}
          period={period}
          today={today}
          onPick={(d) => {
            setPeriod('day');
            setAnchor(d);
          }}
        />
      )}

      {t.expense > 0 && period !== 'day' && <Breakdown txs={txs ?? []} total={t.expense} />}

      <section className="mt-8">
        <SectionTitle>Movimientos</SectionTitle>
        {txs && txs.length === 0 ? (
          <p className="rounded-sm border border-dashed border-line-strong px-4 py-8 text-center text-neutral-400">
            Nada apuntado{' '}
            {period === 'day' ? 'este día' : period === 'week' ? 'esta semana' : 'este mes'}.
            <br />
            Toca «Gasto» cuando pagues algo.
          </p>
        ) : (
          <div className="flex flex-col gap-5">
            {[...byDay].map(([day, list]) => (
              <div key={day}>
                {period !== 'day' && (
                  <h3 className="label mb-1 flex justify-between text-neutral-500">
                    <span>{dayLabel(day, today)}</span>
                    <span>{formatEuros(totals(list).balance, true)}</span>
                  </h3>
                )}
                <ul className="panel divide-y divide-line">
                  {list.map((tx) => (
                    <li key={tx.id}>
                      <button
                        type="button"
                        onClick={() => setEditing({ tx })}
                        className="flex min-h-14 w-full items-center gap-3 px-4 py-2.5 text-left active:bg-surface-2"
                      >
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-medium">
                            {tx.note ?? categoryLabel(tx.kind, tx.category)}
                          </span>
                          <span className="label mt-0.5 block text-neutral-500">
                            {tx.kind === 'income' ? 'Ingreso' : 'Gasto'} ·{' '}
                            {categoryLabel(tx.kind, tx.category)}
                          </span>
                        </span>
                        <span
                          className={`font-cond shrink-0 text-xl font-bold ${
                            tx.kind === 'income' ? 'text-accent' : ''
                          }`}
                        >
                          {formatEuros(tx.kind === 'income' ? tx.cents : -tx.cents, true)}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>

      {editing && (
        <MoneyEditor
          tx={editing.tx}
          kind={editing.kind}
          day={editing.tx?.day ?? newDay}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}

/** Spending per day; tap a bar to see that day. */
function DailyBars({
  txs,
  range,
  period,
  today,
  onPick,
}: {
  txs: Transaction[];
  range: Range;
  period: Period;
  today: string;
  onPick: (day: string) => void;
}) {
  const days = dailyExpenses(txs, range);
  const max = Math.max(...days.map((d) => d.cents));
  const peak = days.find((d) => d.cents === max)!;
  return (
    <section className="mt-8">
      <SectionTitle>Gasto por día</SectionTitle>
      <div className="panel p-4">
        <p className="label mb-3 text-neutral-500">
          Máximo: {formatEuros(max)} · {dayLabel(peak.day, today)}
        </p>
        <div className={`flex h-28 items-end ${period === 'week' ? 'gap-2' : 'gap-[2px]'}`}>
          {days.map((d) => (
            <button
              key={d.day}
              type="button"
              onClick={() => onPick(d.day)}
              aria-label={`${dayLabel(d.day, today)}: ${formatEuros(d.cents)}`}
              className="flex h-full min-w-0 flex-1 items-end"
            >
              <span
                className={`block w-full rounded-t-[1px] ${d.cents ? '' : 'bg-line-strong'}`}
                style={{
                  height: d.cents ? `${Math.max(4, (d.cents / max) * 100)}%` : '2px',
                  background: d.cents
                    ? d.day === today
                      ? 'var(--color-accent)'
                      : '#d4d4d4'
                    : undefined,
                }}
              />
            </button>
          ))}
        </div>
        <div
          aria-hidden="true"
          className={`label mt-1.5 flex text-[0.5625rem] text-neutral-500 ${period === 'week' ? 'gap-2' : 'gap-[2px]'}`}
        >
          {days.map((d) => {
            const n = Number(d.day.slice(8));
            const text =
              period === 'week'
                ? weekdayLetter[new Date(dayStart(d.day)).getDay()]
                : n === 1 || n % 7 === 1
                  ? String(n)
                  : '';
            return (
              <span
                key={d.day}
                className="min-w-0 flex-1 overflow-visible text-center whitespace-nowrap"
              >
                {text}
              </span>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/** Where the money goes: one bar per category, largest first. */
function Breakdown({ txs, total }: { txs: Transaction[]; total: number }) {
  const rows = expensesByCategory(txs);
  return (
    <section className="mt-8">
      <SectionTitle>En qué se va</SectionTitle>
      <ol className="panel flex flex-col gap-3.5 p-4">
        {rows.map((r) => (
          <li key={r.category}>
            <p className="mb-1.5 flex items-baseline justify-between gap-3">
              <span className="truncate">{categoryLabel('expense', r.category)}</span>
              <span className="shrink-0">
                <span className="font-cond text-lg font-bold">{formatEuros(r.cents)}</span>
                <span className="label ml-2 text-neutral-500">
                  {Math.round((r.cents / total) * 100)}%
                </span>
              </span>
            </p>
            <span className="block h-1 bg-line-strong">
              <span
                className="block h-full bg-neutral-300"
                style={{ width: `${(r.cents / rows[0]!.cents) * 100}%` }}
              />
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

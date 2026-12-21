import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import EventEditor from '../components/calendar/EventEditor';
import { SectionTabs } from '../components/SectionHeader';
import MoneyDayRow from '../components/money/MoneyDayRow';
import type { Totals } from '../lib/money';
import { EventRow, WorkoutRow } from '../components/calendar/EventRow';
import { ChevronLeftIcon, ChevronRightIcon, PlusIcon } from '../components/icons';
import { Segmented, Tag } from '../components/ui';
import {
  EVENT_CATEGORIES,
  type CalendarEvent,
  type EventCategory,
  type Workout,
} from '../db/types';
import { useCalendarData } from '../hooks/useCalendarData';
import { useNow } from '../hooks/useNow';
import { CATEGORY_META, monthGrid, occurrencesByDay, type Occurrence } from '../lib/calendar';
import { dayKey, dayLabel, dayStart, isDayString, shiftDay } from '../lib/days';
import { plural } from '../lib/format';

type View = 'month' | 'agenda';
type Filter = EventCategory | 'all';

const WEEKDAYS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
const monthFmt = new Intl.DateTimeFormat('es-ES', { month: 'long' });
const dayFmt = new Intl.DateTimeFormat('es-ES', {
  weekday: 'long',
  day: 'numeric',
  month: 'short',
});
/** Cell names start with the visible number: "21 de diciembre, hoy, 2 cosas". */
const cellFmt = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'long' });
const AGENDA_DAYS = 60;
const MAX_CHIPS = 2;

/** One line inside a month cell. Text stays in text colours; the colour is the bar and tint. */
function Chip({ title, color, done }: { title: string; color: string; done?: boolean }) {
  return (
    <span
      className={`block truncate rounded-xs border-l-2 px-0.5 text-left text-[0.625rem] leading-[1.35] ${
        done ? 'text-neutral-500 line-through' : 'text-neutral-100'
      }`}
      style={{ borderColor: color, background: `${color}2e` }}
    >
      {title}
    </span>
  );
}

export default function CalendarPage() {
  const now = useNow(60_000);
  const today = dayKey(now);
  const [view, setView] = useState<View>('month');
  const [filter, setFilter] = useState<Filter>('all');
  // ?dia=YYYY-MM-DD opens that day (search results link here).
  const [params] = useSearchParams();
  const linked = params.get('dia');
  const [selected, setSelected] = useState(isDayString(linked) ? linked : today);
  const [shown, setShown] = useState(() => {
    const d = new Date(isDayString(linked) ? dayStart(linked) : now);
    return { year: d.getFullYear(), month: d.getMonth() };
  });
  const [editing, setEditing] = useState<{ event?: CalendarEvent; day: string } | null>(null);

  const weeks = monthGrid(shown.year, shown.month);
  const gridDays = weeks.flat().map((d) => d.day);
  const agendaDays = Array.from({ length: AGENDA_DAYS }, (_, i) => shiftDay(today, i));
  const from = view === 'month' ? gridDays[0]! : today;
  const to = view === 'month' ? gridDays.at(-1)! : agendaDays.at(-1)!;
  const data = useCalendarData(from, to);

  const events = (data?.events ?? []).filter((e) => filter === 'all' || e.category === filter);
  const showWorkouts = filter === 'all' || filter === 'entreno';
  const workoutsOn = (day: string) => (showWorkouts ? (data?.workoutsByDay.get(day) ?? []) : []);
  const byDay = occurrencesByDay(events, view === 'month' ? [...gridDays, selected] : agendaDays);

  function moveMonth(delta: number) {
    const d = new Date(shown.year, shown.month + delta, 1);
    setShown({ year: d.getFullYear(), month: d.getMonth() });
  }
  function goToday() {
    const d = new Date(now);
    setShown({ year: d.getFullYear(), month: d.getMonth() });
    setSelected(today);
  }

  const open = (occ: Occurrence) => setEditing({ event: occ.event, day: occ.day });
  const monthName = monthFmt.format(new Date(shown.year, shown.month, 1));
  const newCategory = filter === 'all' ? undefined : filter;

  return (
    <>
      <SectionTabs section="agenda" className="mt-3" />
      <header className="mt-5 mb-4 flex items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="label mb-2 text-neutral-500">
            Agenda · {view === 'month' ? shown.year : 'próximos 60 días'}
          </p>
          <h1 className="font-display text-[3.25rem]">
            {view === 'month' ? monthName : 'Lo que viene'}
          </h1>
        </div>
        {view === 'month' && (
          <div className="flex shrink-0 items-center pb-1">
            <button
              type="button"
              onClick={() => moveMonth(-1)}
              aria-label="Mes anterior"
              className="flex size-11 items-center justify-center text-neutral-300 active:text-white"
            >
              <ChevronLeftIcon className="size-5" />
            </button>
            <button
              type="button"
              onClick={goToday}
              className="label min-h-9 rounded-sm border border-line-strong px-2.5 text-neutral-200"
            >
              Hoy
            </button>
            <button
              type="button"
              onClick={() => moveMonth(1)}
              aria-label="Mes siguiente"
              className="flex size-11 items-center justify-center text-neutral-300 active:text-white"
            >
              <ChevronRightIcon className="size-5" />
            </button>
          </div>
        )}
      </header>

      <Segmented
        value={view}
        onChange={setView}
        options={[
          { value: 'month', label: 'Mes' },
          { value: 'agenda', label: 'Agenda' },
        ]}
      />

      <div
        className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1"
        role="group"
        aria-label="Filtrar por categoría"
      >
        <Tag active={filter === 'all'} onClick={() => setFilter('all')}>
          Todo
        </Tag>
        {EVENT_CATEGORIES.map((c) => (
          <Tag key={c} active={filter === c} onClick={() => setFilter(c)}>
            <span className="flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="size-2 rounded-full"
                style={{ background: CATEGORY_META[c].color }}
              />
              {CATEGORY_META[c].label}
            </span>
          </Tag>
        ))}
      </div>

      {view === 'month' ? (
        <>
          <div
            className="panel mt-3 overflow-hidden"
            role="grid"
            aria-label={`${monthName} ${shown.year}`}
          >
            <div className="grid grid-cols-7 border-b border-line" role="row">
              {WEEKDAYS.map((w) => (
                <span
                  key={w}
                  role="columnheader"
                  className="label py-1.5 text-center text-neutral-500"
                >
                  {w}
                </span>
              ))}
            </div>
            {weeks.map((week) => (
              <div
                key={week[0]!.day}
                className="grid grid-cols-7 border-b border-line last:border-b-0"
                role="row"
              >
                {week.map(({ day, inMonth }) => {
                  const occs = byDay.get(day) ?? [];
                  const ws = workoutsOn(day);
                  const items = [
                    ...ws.map((w) => ({
                      key: `w${w.id}`,
                      title: w.title ?? 'Entreno',
                      color: CATEGORY_META.entreno.color,
                      done: false,
                    })),
                    ...occs.map((o) => ({
                      key: `e${o.event.id}`,
                      title: o.event.title,
                      color: CATEGORY_META[o.event.category].color,
                      done: o.done,
                    })),
                  ];
                  const extra = items.length - MAX_CHIPS;
                  const isToday = day === today;
                  const isSelected = day === selected;
                  const n = Number(day.slice(8));
                  return (
                    <button
                      key={day}
                      type="button"
                      role="gridcell"
                      aria-selected={isSelected}
                      onClick={() => setSelected(day)}
                      className={`flex min-h-[4.75rem] min-w-0 flex-col gap-0.5 border-r border-line p-0.5 text-left last:border-r-0 ${
                        isSelected
                          ? 'bg-surface-2 outline outline-1 -outline-offset-1 outline-neutral-400'
                          : ''
                      } ${inMonth ? '' : 'opacity-60'}`}
                    >
                      <span className="sr-only">
                        {cellFmt.format(dayStart(day))}
                        {isToday ? ', hoy' : ''}
                        {items.length ? `, ${plural(items.length, 'cosa')}:` : ''}
                      </span>
                      <span
                        aria-hidden="true"
                        className={`font-cond flex h-5 min-w-5 items-center justify-center self-start rounded-xs px-1 text-[0.8125rem] font-bold ${
                          isToday ? 'bg-accent text-ink' : 'text-neutral-300'
                        }`}
                      >
                        {n}
                      </span>
                      {items.slice(0, MAX_CHIPS).map((it) => (
                        <Chip key={it.key} title={it.title} color={it.color} done={it.done} />
                      ))}
                      {extra > 0 && (
                        <span className="label px-0.5 text-[0.5625rem] text-neutral-400">
                          +{extra}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>

          <DayList
            day={selected}
            today={today}
            occs={byDay.get(selected) ?? []}
            workouts={workoutsOn(selected)}
            money={filter === 'all' ? data?.moneyByDay.get(selected) : undefined}
            onOpen={open}
            onAdd={() => setEditing({ day: selected })}
          />
        </>
      ) : (
        <div className="mt-4 flex flex-col gap-5">
          {agendaDays.every((d) => !(byDay.get(d)?.length || workoutsOn(d).length)) && (
            <p className="rounded-sm border border-dashed border-line-strong px-4 py-10 text-center text-neutral-400">
              Nada en los próximos 60 días. Toca + para añadir algo.
            </p>
          )}
          {agendaDays.map((d) => {
            const occs = byDay.get(d) ?? [];
            const ws = workoutsOn(d);
            if (!occs.length && !ws.length) return null;
            return (
              <section key={d}>
                <h2 className="label mb-1 flex items-center gap-3 text-neutral-500">
                  <span className={d === today ? 'text-accent' : ''}>{dayLabel(d, today)}</span>
                  <span aria-hidden="true" className="h-px flex-1 bg-line" />
                </h2>
                <ul className="divide-y divide-line">
                  {ws.map((w) => (
                    <WorkoutRow key={`w${w.id}`} workout={w} />
                  ))}
                  {occs.map((o) => (
                    <EventRow key={o.event.id} occ={o} onOpen={() => open(o)} />
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      )}

      <button
        type="button"
        onClick={() => setEditing({ day: view === 'month' ? selected : today })}
        aria-label="Añadir al calendario"
        className="fixed right-4 z-30 flex size-14 items-center justify-center rounded-md bg-accent text-ink shadow-[0_6px_24px_rgba(0,0,0,0.5)] active:bg-accent-strong"
        style={{ bottom: 'calc(var(--nav-height) + env(safe-area-inset-bottom) + 1rem)' }}
      >
        <PlusIcon className="size-7" strokeWidth={2.4} />
      </button>

      {editing && (
        <EventEditor
          event={editing.event}
          day={editing.day}
          defaultCategory={newCategory}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}

function DayList({
  day,
  today,
  occs,
  workouts,
  money,
  onOpen,
  onAdd,
}: {
  day: string;
  today: string;
  occs: Occurrence[];
  workouts: Workout[];
  money?: Totals;
  onOpen: (o: Occurrence) => void;
  onAdd: () => void;
}) {
  const weekday = dayFmt.format(dayStart(day));
  return (
    <section className="mt-5" aria-label={`Día ${weekday}`}>
      <div className="mb-1 flex items-end justify-between gap-3 border-b border-line pb-2">
        <div>
          <p className="label text-neutral-500">{day === today ? 'Hoy' : 'Día'}</p>
          <h2 className="font-cond text-2xl leading-tight font-bold first-letter:uppercase">
            {weekday}
          </h2>
        </div>
        <button
          type="button"
          onClick={onAdd}
          className="label flex min-h-10 items-center gap-1.5 rounded-sm border border-line-strong px-3 text-neutral-100"
        >
          <PlusIcon className="size-4" /> Añadir
        </button>
      </div>
      {occs.length === 0 && workouts.length === 0 && !money ? (
        <p className="py-4 text-sm text-neutral-500">Nada este día.</p>
      ) : (
        <ul className="divide-y divide-line">
          {money && <MoneyDayRow money={money} />}
          {workouts.map((w) => (
            <WorkoutRow key={`w${w.id}`} workout={w} />
          ))}
          {occs.map((o) => (
            <EventRow key={o.event.id} occ={o} onOpen={() => onOpen(o)} />
          ))}
        </ul>
      )}
    </section>
  );
}

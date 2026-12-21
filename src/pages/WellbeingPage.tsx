import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useSearchParams } from 'react-router-dom';
import { SectionTabs } from '../components/SectionHeader';
import { ChevronLeftIcon, ChevronRightIcon } from '../components/icons';
import { SectionTitle } from '../components/ui';
import Checkin from '../components/wellbeing/Checkin';
import { db } from '../db/db';
import type { JournalEntry } from '../db/types';
import { useNow } from '../hooks/useNow';
import { useTrainingData } from '../hooks/useTrainingData';
import { dayKey, dayLabel, isDayString, shiftDay } from '../lib/days';
import { formatNumber } from '../lib/format';
import {
  GOOD_SLEEP_HOURS,
  MIN_SAMPLE,
  averageOf,
  findInsights,
  performanceByDay,
} from '../lib/wellbeing';

const DAYS = 30;
/** Lime ramp, darkest = low, brightest = high (same as the body map). */
const RAMP = ['#3a4a14', '#536b17', '#73921c', '#9bc224', '#c6f432'];
const sleepLevel = (h: number) => (h < 5 ? 1 : h < 6 ? 2 : h < 7 ? 3 : h < 8 ? 4 : 5);
const one = (n: number) => formatNumber(Math.round(n * 10) / 10);

function HeatRow({
  label,
  average,
  days,
  level,
}: {
  label: string;
  average: string;
  days: string[];
  level: (day: string) => number | undefined;
}) {
  return (
    <div>
      <p className="label mb-1.5 flex justify-between text-neutral-500">
        <span>{label}</span>
        <span className="text-neutral-300">{average}</span>
      </p>
      <div className="grid grid-cols-[repeat(30,minmax(0,1fr))] gap-[2px]" aria-hidden="true">
        {days.map((d) => {
          const l = level(d);
          return (
            <span
              key={d}
              className={`h-5 rounded-[1px] ${l ? '' : 'bg-line'}`}
              style={l ? { background: RAMP[l - 1] } : undefined}
            />
          );
        })}
      </div>
    </div>
  );
}

export default function WellbeingPage() {
  const now = useNow(60_000);
  const today = dayKey(now);
  const [params] = useSearchParams();
  const [day, setDay] = useState(() => {
    const linked = params.get('dia');
    return isDayString(linked) && linked <= today ? linked : today;
  });
  const journal = useLiveQuery(() => db.journal.toArray() as Promise<JournalEntry[]>, []);
  const training = useTrainingData();

  const days = Array.from({ length: DAYS }, (_, i) => shiftDay(today, i - DAYS + 1));
  const byDay = new Map((journal ?? []).map((e) => [e.day, e]));
  const recent = days.map((d) => byDay.get(d)).filter((e): e is JournalEntry => !!e);
  const avg = (k: 'mood' | 'energy' | 'sleepHours', unit = '/5') => {
    const a = averageOf(recent, k);
    return a === null ? '—' : `media ${one(a)}${unit}`;
  };

  const trainedDays = new Set(
    (training?.workouts ?? []).filter((w) => w.finishedAt !== undefined).map((w) => dayKey(w.date)),
  );
  const performance = training ? performanceByDay(training.workouts, training.sets) : new Map();
  const insights = journal ? findInsights(journal, performance, trainedDays) : [];
  const withSleep = (journal ?? []).filter((e) => e.sleepHours !== undefined).length;

  return (
    <>
      <SectionTabs section="agenda" className="mt-3" />

      <div className="mt-4 flex items-center justify-between">
        <button
          type="button"
          onClick={() => setDay(shiftDay(day, -1))}
          aria-label="Día anterior"
          className="flex size-11 items-center justify-center text-neutral-300 active:text-white"
        >
          <ChevronLeftIcon className="size-5" />
        </button>
        <h1 className="font-display text-[2.4rem]">
          ¿Qué tal {day === today ? 'hoy' : 'ese día'}?
        </h1>
        <button
          type="button"
          onClick={() => setDay(shiftDay(day, 1))}
          disabled={day >= today}
          aria-label="Día siguiente"
          className="flex size-11 items-center justify-center text-neutral-300 active:text-white disabled:opacity-30"
        >
          <ChevronRightIcon className="size-5" />
        </button>
      </div>
      <p className="label mb-4 text-center text-neutral-500">{dayLabel(day, today)}</p>

      <section className="panel p-4" aria-label="Registro del día">
        <Checkin day={day} />
      </section>

      <section className="mt-8">
        <SectionTitle>Últimos 30 días</SectionTitle>
        <div className="panel flex flex-col gap-4 p-4">
          <HeatRow
            label="Ánimo"
            average={avg('mood')}
            days={days}
            level={(d) => byDay.get(d)?.mood}
          />
          <HeatRow
            label="Energía"
            average={avg('energy')}
            days={days}
            level={(d) => byDay.get(d)?.energy}
          />
          <HeatRow
            label="Sueño"
            average={avg('sleepHours', ' h')}
            days={days}
            level={(d) => {
              const h = byDay.get(d)?.sleepHours;
              return h === undefined ? undefined : sleepLevel(h);
            }}
          />
          <p className="label flex items-center justify-end gap-1.5 text-neutral-500">
            Menos
            {RAMP.map((c) => (
              <span key={c} className="size-2.5 rounded-[1px]" style={{ background: c }} />
            ))}
            Más
          </p>
        </div>
      </section>

      <section className="mt-8">
        <SectionTitle>Lo que hemos visto</SectionTitle>
        {insights.length === 0 ? (
          <div className="rounded-sm border border-dashed border-line-strong px-4 py-6 text-neutral-400">
            <p>
              Aún no hay datos suficientes. Apunta cómo duermes y cómo te sientes unos días: la app
              buscará relaciones con tus entrenos (necesita al menos {MIN_SAMPLE} días de cada
              caso).
            </p>
            <p className="label mt-3 text-neutral-500">
              Días con sueño apuntado: {withSleep} · entrenos con datos: {performance.size}
            </p>
          </div>
        ) : (
          <ul className="flex flex-col gap-2">
            {insights.map((i) => (
              <li key={i.id} className="panel flex gap-3 p-4">
                <span
                  aria-hidden="true"
                  className="w-1 shrink-0 self-stretch rounded-full bg-accent"
                />
                <div>
                  <p className="font-medium">{i.text}</p>
                  <p className="label mt-1 text-neutral-500">Basado en {i.basis}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-3 text-sm text-neutral-500">
          «Dormir bien» = {GOOD_SLEEP_HOURS} h o más. El rendimiento compara tu 1RM estimado de cada
          ejercicio con tu nivel habitual en él. Son tendencias, no causas.
        </p>
      </section>
    </>
  );
}

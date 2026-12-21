import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import BackLink from '../components/BackLink';
import {
  FoodStep,
  MoneyStep,
  TasksStep,
  TomorrowStep,
  TrainingStep,
  WeightStep,
  WellbeingStep,
} from '../components/day/DaySections';
import { ChevronLeftIcon, ChevronRightIcon } from '../components/icons';
import { PageHeader } from '../components/ui';
import { useDayData } from '../hooks/useDayData';
import { useNow } from '../hooks/useNow';
import { dayProgress, missingText, sheetDay, type DayStep } from '../lib/dayClose';
import { dayKey, dayLabel, dayStart, isDayString, shiftDay } from '../lib/days';

const dateFmt = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'long' });

/** "Complete the day": everything about one day on a single sheet, saved as you go. */
export default function DayPage() {
  // A new ?dia= link while the sheet is open starts it again on that day.
  const [params] = useSearchParams();
  const linked = params.get('dia');
  return <DaySheet key={linked ?? ''} linked={linked} />;
}

function DaySheet({ linked }: { linked: string | null }) {
  const now = useNow(60_000);
  const today = dayKey(now);
  const [day, setDay] = useState(() =>
    isDayString(linked) && linked <= today ? linked : sheetDay(now),
  );
  const data = useDayData(day);
  const isToday = day === today;

  const nav = (
    <div className="sticky top-0 z-20 -mx-4 mb-5 border-b border-line bg-ink/95 px-4 pt-1 pb-2.5 backdrop-blur-xl">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setDay(shiftDay(day, -1))}
          aria-label="Día anterior"
          className="-ml-2 flex size-11 items-center justify-center text-neutral-400 active:text-white"
        >
          <ChevronLeftIcon className="size-6" />
        </button>
        <p className="label text-white" aria-live="polite">
          {dayLabel(day, today)}
          {(isToday || day === shiftDay(today, -1)) && (
            <span className="text-neutral-500"> · {dateFmt.format(dayStart(day))}</span>
          )}
        </p>
        <button
          type="button"
          onClick={() => setDay(shiftDay(day, 1))}
          disabled={day >= today}
          aria-label="Día siguiente"
          className="-mr-2 flex size-11 items-center justify-center text-neutral-400 active:text-white disabled:opacity-25"
        >
          <ChevronRightIcon className="size-6" />
        </button>
      </div>
      {data ? (
        <ProgressStrip steps={data.steps} />
      ) : (
        <div className="h-[2.375rem]" aria-hidden="true" />
      )}
    </div>
  );

  if (!data) {
    return (
      <>
        <BackLink to="/" label="Hoy" />
        <PageHeader title="Cierre del día" />
        {nav}
        <div className="panel h-96" aria-hidden="true" />
      </>
    );
  }

  const { complete } = dayProgress(data.steps);
  let n = 0;
  const next = () => ++n;

  return (
    <>
      <BackLink to="/" label="Hoy" />
      <PageHeader title="Cierre del día" subtitle="Cinco minutos y listo" />
      {nav}

      <TrainingStep n={next()} data={data} isToday={isToday} />
      <FoodStep n={next()} data={data} />
      <MoneyStep n={next()} data={data} />
      {data.facts.tasks > 0 && <TasksStep n={next()} data={data} />}
      <WellbeingStep n={next()} data={data} />
      <WeightStep data={data} isToday={isToday} />

      <div className="mt-6 flex flex-col gap-3">
        {complete ? (
          <div className="rounded-md bg-accent px-4 py-5 text-ink">
            <p className="font-display text-[2rem] leading-none">Día completo</p>
            <p className="mt-2 text-ink/75">
              Todo apuntado. Puedes volver cuando quieras para cambiar algo.
            </p>
          </div>
        ) : (
          <p className="text-center text-sm text-neutral-400">
            {missingText(data.steps)}. Lo que ya has rellenado queda guardado.
          </p>
        )}
        {(isToday || day === sheetDay(now)) && <TomorrowStep day={day} />}
        <Link
          to="/"
          className="label flex min-h-11 items-center justify-center text-neutral-400 active:text-white"
        >
          Volver a Hoy
        </Link>
      </div>
    </>
  );
}

/** One segment per step (lime when answered); tapping one scrolls to it. */
function ProgressStrip({ steps }: { steps: DayStep[] }) {
  const { done, total } = dayProgress(steps);
  return (
    <nav aria-label={`Progreso: ${done} de ${total} partes completas`} className="mt-1">
      <ul className="flex gap-1">
        {steps.map((s) => (
          <li key={s.id} className="min-w-0 flex-1">
            <a
              href={`#paso-${s.id}`}
              onClick={(e) => {
                // HashRouter owns the URL hash: scroll by hand instead.
                e.preventDefault();
                document.getElementById(`paso-${s.id}`)?.scrollIntoView({ behavior: 'smooth' });
              }}
              aria-label={`${s.label}: ${s.done ? 'hecho' : 'pendiente'}`}
              className="block pt-1.5"
            >
              <span
                className={`block h-1.5 rounded-full ${s.done ? 'bg-accent' : 'bg-line-strong'}`}
              />
              <span
                className={`label mt-1 block truncate text-[0.625rem] ${
                  s.done ? 'text-neutral-200' : 'text-neutral-500'
                }`}
              >
                {s.label}
              </span>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

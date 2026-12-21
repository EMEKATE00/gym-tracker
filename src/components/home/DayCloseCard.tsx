import { Link } from 'react-router-dom';
import { useDayData } from '../../hooks/useDayData';
import { dayProgress, missingText, sheetDay } from '../../lib/dayClose';
import { dayKey } from '../../lib/days';
import { ChevronRightIcon } from '../icons';

/**
 * Entry to the day sheet with its progress. `evening` makes it the lead card of the home screen
 * (from 19:00, and after midnight while the day to close is still yesterday).
 */
export default function DayCloseCard({ now, evening }: { now: number; evening: boolean }) {
  const day = sheetDay(now);
  const data = useDayData(day);
  if (!data) return <div className={evening ? 'mb-6 h-28' : 'mb-6 h-20'} aria-hidden="true" />;
  const { done, total, complete } = dayProgress(data.steps);
  const yesterday = day !== dayKey(now);
  const title = complete
    ? yesterday
      ? 'Ayer, completo'
      : 'Día completo'
    : yesterday
      ? 'Completa el día de ayer'
      : evening
        ? 'Completa tu día'
        : 'Cierre del día';

  return (
    <Link
      to="/dia"
      className={`mb-6 flex items-center gap-4 rounded-md border px-4 active:bg-surface-2 ${
        evening && !complete
          ? 'border-accent/60 bg-accent/[0.06] py-4'
          : 'border-line bg-surface py-3'
      }`}
    >
      <span className="min-w-0 flex-1">
        <span className="label block text-neutral-500">
          {complete ? 'Todo apuntado' : `${done} de ${total} · unos 5 minutos`}
        </span>
        <span
          className={`font-cond mt-0.5 block font-bold uppercase ${
            evening && !complete ? 'text-2xl text-accent' : 'text-xl'
          }`}
        >
          {title}
        </span>
        <span className="mt-2 flex gap-1" aria-hidden="true">
          {data.steps.map((s) => (
            <span
              key={s.id}
              className={`h-1 flex-1 rounded-full ${s.done ? 'bg-accent' : 'bg-line-strong'}`}
            />
          ))}
        </span>
        {!complete && evening && (
          <span className="mt-2 block text-sm text-neutral-400">{missingText(data.steps)}</span>
        )}
      </span>
      <ChevronRightIcon className="size-5 shrink-0 text-neutral-500" />
    </Link>
  );
}

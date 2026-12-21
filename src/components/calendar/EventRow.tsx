import { Link } from 'react-router-dom';
import { repo } from '../../db/repo';
import type { Workout } from '../../db/types';
import { CATEGORY_META, timeRange, type Occurrence } from '../../lib/calendar';
import { CheckIcon, ChevronRightIcon } from '../icons';

const clock = new Intl.DateTimeFormat('es-ES', { hour: '2-digit', minute: '2-digit' });

/** Square checkbox for a task occurrence. */
export function TaskCheck({ occ }: { occ: Occurrence }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={occ.done}
      aria-label={`Hecho: ${occ.event.title}`}
      onClick={() => void repo.toggleEventDone(occ.event.id, occ.day)}
      className="-my-2 -ml-2 flex size-11 shrink-0 items-center justify-center"
    >
      <span
        className={`flex size-6 items-center justify-center rounded-xs border-[1.5px] transition-colors ${
          occ.done ? 'border-accent bg-accent text-ink' : 'border-neutral-500'
        }`}
      >
        {occ.done && <CheckIcon className="size-4" strokeWidth={3} />}
      </span>
    </button>
  );
}

/** One item of a day: colour bar, checkbox for tasks, title, time and category. */
export function EventRow({ occ, onOpen }: { occ: Occurrence; onOpen: () => void }) {
  const { event } = occ;
  const meta = CATEGORY_META[event.category];
  const time = timeRange(event);
  return (
    <li className="flex items-center gap-3 py-2.5 pr-1">
      <span
        aria-hidden="true"
        className="w-1 self-stretch rounded-full"
        style={{ background: meta.color }}
      />
      {event.task && <TaskCheck occ={occ} />}
      <button type="button" onClick={onOpen} className="min-w-0 flex-1 text-left">
        <span
          className={`block truncate font-medium ${occ.done ? 'text-neutral-500 line-through' : ''}`}
        >
          {event.title}
        </span>
        <span className="label mt-0.5 flex flex-wrap gap-x-2 text-neutral-500">
          <span>{time || 'Todo el día'}</span>
          <span>{meta.label}</span>
          {event.repeat && event.repeat !== 'none' && <span aria-label="Se repite">↻</span>}
          {event.notes && <span>· Nota</span>}
        </span>
      </button>
    </li>
  );
}

/** A logged workout, shown on its day (read-only, opens the history entry). */
export function WorkoutRow({ workout }: { workout: Workout }) {
  const inProgress = workout.finishedAt === undefined;
  return (
    <li>
      <Link
        to={inProgress ? '/' : `/historial/${workout.id}`}
        className="flex items-center gap-3 py-2.5 pr-1"
      >
        <span
          aria-hidden="true"
          className="w-1 self-stretch rounded-full"
          style={{ background: CATEGORY_META.entreno.color }}
        />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium">{workout.title ?? 'Entreno libre'}</span>
          <span className="label mt-0.5 flex gap-x-2 text-neutral-500">
            <span>{clock.format(workout.date)}</span>
            <span>{inProgress ? 'Entreno en curso' : 'Entreno hecho'}</span>
          </span>
        </span>
        <ChevronRightIcon className="size-5 shrink-0 text-neutral-600" />
      </Link>
    </li>
  );
}

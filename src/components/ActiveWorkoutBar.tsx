import { Link, useLocation } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { repo } from '../db/repo';
import { formatDuration } from '../lib/format';
import { useNow } from '../hooks/useNow';
import { useRestTimer } from '../hooks/useRestTimer';
import { ChevronRightIcon } from './icons';

/** While a workout is running, a bar above the navigation brings you back to it from anywhere. */
export default function ActiveWorkoutBar() {
  const { pathname } = useLocation();
  const active = useLiveQuery(() => repo.getActiveWorkout(), []);
  const { timer } = useRestTimer();
  const now = useNow(30_000);
  // On the workout itself it is not needed; during a rest the timer bar takes this place.
  if (!active || pathname === '/' || timer) return null;
  return (
    <>
      <div className="h-16" aria-hidden="true" />
      <div className="fixed inset-x-0 bottom-[calc(var(--nav-height)+env(safe-area-inset-bottom))] z-40">
        <Link
          to="/"
          className="flex border-t border-accent bg-accent text-ink active:bg-accent-strong"
        >
          <span className="mx-auto flex w-full max-w-xl items-center gap-3 px-4 py-2.5">
            <span className="relative flex size-2.5">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-ink opacity-40" />
              <span className="relative inline-flex size-2.5 rounded-full bg-ink" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="label block text-neutral-600">
                Entreno en curso · {formatDuration(now - active.date)}
              </span>
              <span className="font-cond block truncate text-lg leading-tight font-bold">
                {active.title ?? 'Entreno libre'}
              </span>
            </span>
            <span className="label flex items-center gap-1">
              Volver <ChevronRightIcon className="size-4" />
            </span>
          </span>
        </Link>
      </div>
    </>
  );
}

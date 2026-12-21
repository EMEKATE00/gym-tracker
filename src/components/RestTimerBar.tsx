import { useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useNow } from '../hooks/useNow';
import { restTimer, useRestTimer } from '../hooks/useRestTimer';
import { STEP, isStale, remainingSeconds, type RestTimer } from '../lib/restTimer';
import { beep, vibrate } from '../lib/sound';
import { CloseIcon } from './icons';

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

function Running({ timer, sound }: { timer: RestTimer; sound: boolean }) {
  const now = useNow(250);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const left = remainingSeconds(timer, now);
  const done = left === 0;
  const stale = isStale(timer, now);
  const lastBeep = useRef<number | null>(null);

  // 3-2-1 ticks and a final double beep, only while the app is on screen (a sound that arrives
  // long after the rest ended, when coming back to the app, would just be confusing).
  useEffect(() => {
    if (left > 3 || lastBeep.current === left) return;
    lastBeep.current = left;
    if (Date.now() - timer.endsAt > 2000) return;
    if (left === 0) {
      if (sound) {
        beep(988, 220);
        setTimeout(() => beep(1319, 320), 250);
      }
      vibrate([200, 100, 200]);
    } else if (sound) {
      beep(660, 90, 0.18);
    }
  }, [left, sound, timer.endsAt]);

  useEffect(() => {
    if (stale) restTimer.stop();
  }, [stale]);

  const progress = done ? 1 : 1 - (timer.endsAt - now) / (timer.duration * 1000);

  // Off the home screen, the time area takes you back to the workout.
  const Info = pathname !== '/' ? 'button' : 'div';

  const btn =
    'label flex min-h-11 min-w-12 items-center justify-center rounded-sm border border-line-strong text-neutral-200 active:bg-white/10';

  return (
    <div
      role="timer"
      aria-label="Descanso"
      className={`relative border-t transition-colors ${
        done ? 'border-accent bg-accent text-ink' : 'border-line bg-ink/95 backdrop-blur-xl'
      }`}
    >
      {!done && (
        <div className="absolute inset-x-0 -top-px h-0.5">
          <div
            className="h-full bg-accent transition-[width] duration-200 ease-linear"
            style={{ width: `${Math.min(100, progress * 100)}%` }}
          />
        </div>
      )}
      <div className="mx-auto flex max-w-xl items-center gap-2 px-4 py-2">
        <Info
          className="min-w-0 flex-1 text-left"
          {...(pathname !== '/' ? { type: 'button', onClick: () => navigate('/') } : {})}
        >
          {pathname !== '/' && <span className="sr-only">Volver al entreno. </span>}
          <span className={`label block truncate ${done ? 'text-ink/70' : 'text-neutral-500'}`}>
            {done ? 'Descanso terminado' : `Descanso${timer.label ? ` — ${timer.label}` : ''}`}
          </span>
          <span className="font-display block text-[2.1rem] tabular-nums" aria-live="off">
            {done ? 'Siguiente serie' : clock(left)}
          </span>
        </Info>
        {!done && (
          <>
            <button
              type="button"
              onClick={() => restTimer.adjust(-STEP)}
              className={btn}
              aria-label="Quitar 15 segundos"
            >
              −15
            </button>
            <button
              type="button"
              onClick={() => restTimer.adjust(STEP)}
              className={btn}
              aria-label="Añadir 15 segundos"
            >
              +15
            </button>
          </>
        )}
        <button
          type="button"
          onClick={() => restTimer.stop()}
          className={`label flex min-h-11 items-center justify-center rounded-sm px-3 ${
            done ? 'bg-ink text-accent' : 'bg-accent text-ink'
          }`}
          aria-label={done ? 'Cerrar' : 'Saltar descanso'}
        >
          {done ? <CloseIcon className="size-5" /> : 'Saltar'}
        </button>
      </div>
    </div>
  );
}

/** Floating rest timer above the bottom navigation, on every screen while a rest is running. */
export default function RestTimerBar() {
  const { timer, prefs } = useRestTimer();
  if (!timer) return null;
  return (
    <>
      {/* Room at the end of the page so the bar never covers the last controls. */}
      <div className="h-20" aria-hidden="true" />
      <div className="fixed inset-x-0 bottom-[calc(var(--nav-height)+env(safe-area-inset-bottom))] z-40">
        <Running key={timer.endsAt - timer.duration * 1000} timer={timer} sound={prefs.sound} />
      </div>
    </>
  );
}

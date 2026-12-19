import { useEffect, useRef } from 'react';
import { useNow } from '../hooks/useNow';
import { restTimer, useRestTimer } from '../hooks/useRestTimer';
import { STEP, isStale, remainingSeconds, type RestTimer } from '../lib/restTimer';
import { beep, vibrate } from '../lib/sound';
import { CloseIcon } from './icons';

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

function Running({ timer, sound }: { timer: RestTimer; sound: boolean }) {
  const now = useNow(250);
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

  return (
    <div
      role="timer"
      aria-label="Descanso"
      className={`relative overflow-hidden rounded-3xl shadow-2xl shadow-black/60 ring-1 backdrop-blur-xl transition-colors ${
        done ? 'bg-neutral-100 text-neutral-950 ring-white' : 'bg-neutral-900/90 ring-white/10'
      }`}
    >
      <div className="flex items-center gap-2 py-2 pr-2 pl-4">
        <div className="min-w-0 flex-1">
          <p className={`truncate text-xs ${done ? 'text-neutral-600' : 'text-neutral-400'}`}>
            {done ? '¡Descanso terminado!' : `Descanso${timer.label ? ` · ${timer.label}` : ''}`}
          </p>
          <p className="text-2xl leading-tight font-bold tabular-nums" aria-live="off">
            {done ? 'A por la siguiente serie' : clock(left)}
          </p>
        </div>
        {!done && (
          <>
            <button
              type="button"
              onClick={() => restTimer.adjust(-STEP)}
              className="min-h-11 min-w-12 rounded-2xl bg-white/[0.08] text-sm font-semibold active:bg-white/15"
              aria-label="Quitar 15 segundos"
            >
              −15
            </button>
            <button
              type="button"
              onClick={() => restTimer.adjust(STEP)}
              className="min-h-11 min-w-12 rounded-2xl bg-white/[0.08] text-sm font-semibold active:bg-white/15"
              aria-label="Añadir 15 segundos"
            >
              +15
            </button>
          </>
        )}
        <button
          type="button"
          onClick={() => restTimer.stop()}
          className={`flex min-h-11 items-center justify-center rounded-2xl px-3 text-sm font-semibold ${
            done ? 'bg-neutral-950 text-white' : 'bg-white text-neutral-950'
          }`}
          aria-label={done ? 'Cerrar' : 'Saltar descanso'}
        >
          {done ? <CloseIcon className="size-5" /> : 'Saltar'}
        </button>
      </div>
      {!done && (
        <div className="absolute inset-x-0 bottom-0 h-1 bg-white/[0.06]">
          <div
            className="h-full bg-white transition-[width] duration-200 ease-linear"
            style={{ width: `${Math.min(100, progress * 100)}%` }}
          />
        </div>
      )}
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
      <div className="fixed inset-x-0 bottom-[calc(var(--nav-height)+max(env(safe-area-inset-bottom),0.75rem)+0.5rem)] z-40 px-3">
        <div className="mx-auto max-w-xl">
          <Running key={timer.endsAt - timer.duration * 1000} timer={timer} sound={prefs.sound} />
        </div>
      </div>
    </>
  );
}

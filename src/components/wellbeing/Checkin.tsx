import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db/db';
import { repo } from '../../db/repo';
import type { JournalEntry } from '../../db/types';
import { formatNumber } from '../../lib/format';
import { ENERGY_LABELS, MOOD_LABELS } from '../../lib/wellbeing';
import { MinusIcon, PlusIcon } from '../icons';

/** 1–5 buttons; tapping the selected one again clears it. */
function Scale({
  label,
  labels,
  value,
  onChange,
}: {
  label: string;
  labels: readonly string[];
  value?: number;
  onChange: (v: number | null) => void;
}) {
  return (
    <div>
      <p className="label mb-1.5 flex justify-between text-neutral-500">
        <span>{label}</span>
        <span className="text-neutral-300">{value ? labels[value - 1] : ''}</span>
      </p>
      <div className="grid grid-cols-5 gap-1" role="radiogroup" aria-label={label}>
        {labels.map((name, i) => {
          const n = i + 1;
          const on = value === n;
          return (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={on}
              aria-label={`${label}: ${n} de 5, ${name}`}
              onClick={() => onChange(on ? null : n)}
              className={`font-cond min-h-11 rounded-sm text-lg font-bold transition-colors ${
                on
                  ? 'bg-accent text-ink'
                  : value && n < value
                    ? 'bg-accent/25 text-neutral-200'
                    : 'bg-surface-2 text-neutral-400 active:bg-line-strong'
              }`}
            >
              {n}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Sleep({ value, onChange }: { value?: number; onChange: (v: number | null) => void }) {
  // The first tap starts from 7 h, the most common answer.
  const step = (d: number) =>
    onChange(value === undefined ? 7 : Math.min(14, Math.max(0, value + d)));
  return (
    <div>
      <p className="label mb-1.5 text-neutral-500">Sueño (anoche)</p>
      <div className="grid grid-cols-[3rem_1fr_3rem] items-center gap-1">
        <button
          type="button"
          aria-label="Media hora menos de sueño"
          onClick={() => step(-0.5)}
          className="flex min-h-11 items-center justify-center rounded-sm bg-surface-2 text-neutral-300 active:bg-line-strong"
        >
          <MinusIcon className="size-5" />
        </button>
        <p className="text-center" aria-live="polite">
          <span className="font-display text-[1.9rem] leading-none">
            {value === undefined ? '—' : formatNumber(value)}
          </span>
          <span className="label ml-1 text-neutral-500">h</span>
        </p>
        <button
          type="button"
          aria-label="Media hora más de sueño"
          onClick={() => step(0.5)}
          className="flex min-h-11 items-center justify-center rounded-sm bg-surface-2 text-neutral-300 active:bg-line-strong"
        >
          <PlusIcon className="size-5" />
        </button>
      </div>
    </div>
  );
}

function NoteField({ day, note }: { day: string; note: string }) {
  const [text, setText] = useState(note);
  return (
    <label className="block">
      <span className="label mb-1.5 block text-neutral-500">Una línea sobre tu día</span>
      <textarea
        value={text}
        onChange={(e) => {
          // Saved on every keystroke: leaving the screen never loses the note.
          setText(e.target.value);
          void repo.saveJournal(day, { note: e.target.value });
        }}
        rows={2}
        placeholder="Buen entreno, mucho trabajo, dormí mal…"
        className="min-h-16 w-full resize-none rounded-sm border border-line-strong bg-black/40 px-3 py-2 text-base text-white placeholder:text-neutral-600 focus:border-accent focus:outline-none"
      />
    </label>
  );
}

/** Mood, energy and sleep for one day (plus a note unless `compact`). Saves on every tap. */
export default function Checkin({ day, compact = false }: { day: string; compact?: boolean }) {
  // Wrapped so that "no entry yet" is not confused with "loading".
  // Tagged with its day: right after switching days the hook still returns the old result.
  const res = useLiveQuery(async () => ({ day, entry: await db.journal.get(day) }), [day]);
  if (!res || res.day !== day)
    return <div className={compact ? 'h-40' : 'h-72'} aria-hidden="true" />;
  const e: Partial<JournalEntry> = res.entry ?? {};
  const save = (patch: Parameters<typeof repo.saveJournal>[1]) => void repo.saveJournal(day, patch);
  return (
    <div className="flex flex-col gap-4">
      <div className={compact ? 'grid grid-cols-1 gap-4' : 'flex flex-col gap-4'}>
        <Scale
          label="Ánimo"
          labels={MOOD_LABELS}
          value={e.mood}
          onChange={(v) => save({ mood: v })}
        />
        <Scale
          label="Energía"
          labels={ENERGY_LABELS}
          value={e.energy}
          onChange={(v) => save({ energy: v })}
        />
        <Sleep value={e.sleepHours} onChange={(v) => save({ sleepHours: v })} />
      </div>
      {/* key: a fresh draft per day (not per saved value, or typing would remount it). */}
      {!compact && <NoteField key={day} day={day} note={e.note ?? ''} />}
    </div>
  );
}

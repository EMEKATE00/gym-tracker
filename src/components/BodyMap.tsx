import { useState } from 'react';
import { MUSCLE_LABELS, heatLevel, type Muscle, type MuscleSets } from '../lib/muscles';
import { formatNumber } from '../lib/format';
import { BACK, BACK_BASE, FRONT, FRONT_BASE, SIDE_BASE, type Shape } from './bodyMapShapes';

/** Greyscale sequential ramp: untrained = dark, most trained = near white. */
const HEAT_COLORS = ['#2a2a2a', '#4a4a4a', '#6b6b6b', '#939393', '#bdbdbd', '#f0f0f0'];
const BASE_COLOR = '#1e1e1e';
const SURFACE = '#111111';
const MIRROR = 'matrix(-1 0 0 1 200 0)';

interface Props {
  counts: MuscleSets;
  /** Length of the period in weeks, to scale the colour thresholds. */
  weeks?: number;
  /** Controlled selection (optional). */
  selected?: Muscle | null;
  onSelect?: (m: Muscle | null) => void;
  /** Figures only: no selection text, captions or legend (for the home dashboard). */
  compact?: boolean;
}

function Figure({
  title,
  shapes,
  base,
  counts,
  weeks,
  selected,
  onSelect,
}: {
  title: string;
  shapes: Shape[];
  base: string[];
  counts: MuscleSets;
  weeks: number;
  selected: Muscle | null;
  onSelect: (m: Muscle) => void;
}) {
  const muscle = (s: Shape, mirrored: boolean) => {
    const label = `${MUSCLE_LABELS[s.muscle]}: ${formatNumber(counts[s.muscle])} series`;
    return (
      <path
        key={`${s.muscle}-${mirrored ? 'r' : 'l'}`}
        d={s.d}
        transform={mirrored ? MIRROR : undefined}
        fill={HEAT_COLORS[heatLevel(counts[s.muscle], weeks)]}
        stroke={selected === s.muscle ? '#ffffff' : SURFACE}
        strokeWidth={selected === s.muscle ? 2 : 1.5}
        strokeLinejoin="round"
        role="button"
        tabIndex={-1}
        aria-label={label}
        onClick={() => onSelect(s.muscle)}
        className="cursor-pointer outline-none"
      >
        <title>{label}</title>
      </path>
    );
  };

  return (
    <figure className="flex-1">
      <svg
        viewBox="0 0 200 392"
        className="mx-auto h-auto w-full max-w-44"
        role="group"
        aria-label={title}
      >
        {base.map((d) => (
          <path key={d} d={d} fill={BASE_COLOR} />
        ))}
        {SIDE_BASE.map((d) => (
          <g key={d} fill={BASE_COLOR}>
            <path d={d} />
            <path d={d} transform={MIRROR} />
          </g>
        ))}
        {/* Selected muscle drawn last so its outline is on top. */}
        {[...shapes]
          .sort((a, b) => Number(a.muscle === selected) - Number(b.muscle === selected))
          .flatMap((s) => [muscle(s, false), muscle(s, true)])}
      </svg>
      <figcaption className="label mt-1 text-center text-neutral-500">{title}</figcaption>
    </figure>
  );
}

export function HeatLegend({ weeks = 1 }: { weeks?: number }) {
  const labels = [
    '0',
    `≤${3 * weeks}`,
    `≤${7 * weeks}`,
    `≤${11 * weeks}`,
    `≤${15 * weeks}`,
    `${15 * weeks + 1}+`,
  ];
  return (
    <div
      className="flex items-center justify-center gap-px font-mono text-[10px] text-neutral-500"
      aria-hidden="true"
    >
      {HEAT_COLORS.map((c, i) => (
        <span key={c} className="flex flex-col items-center gap-0.5">
          <span className="h-1.5 w-9" style={{ background: c }} />
          {labels[i]}
        </span>
      ))}
      <span className="ml-1 self-start">series</span>
    </div>
  );
}

/** Front and back body figures coloured by effective sets per muscle. */
export default function BodyMap({
  counts,
  weeks = 1,
  selected: controlled,
  onSelect,
  compact = false,
}: Props) {
  const [own, setOwn] = useState<Muscle | null>(null);
  const selected = controlled !== undefined ? controlled : own;
  const toggle = (m: Muscle) => {
    const next = selected === m ? null : m;
    if (onSelect) onSelect(next);
    else setOwn(next);
  };

  return (
    <div>
      <div className="flex gap-2">
        <Figure
          title="Frente"
          shapes={FRONT}
          base={FRONT_BASE}
          counts={counts}
          weeks={weeks}
          selected={selected}
          onSelect={toggle}
        />
        <Figure
          title="Espalda"
          shapes={BACK}
          base={BACK_BASE}
          counts={counts}
          weeks={weeks}
          selected={selected}
          onSelect={toggle}
        />
      </div>
      {!compact && (
        <p className="label my-3 min-h-6 text-center" aria-live="polite">
          {selected ? (
            <>
              <span className="text-white">{MUSCLE_LABELS[selected]}</span>
              <span className="text-neutral-400"> · {formatNumber(counts[selected])} series</span>
            </>
          ) : (
            <span className="text-neutral-500">Toca un músculo para ver sus series</span>
          )}
        </p>
      )}
      {!compact && <HeatLegend weeks={weeks} />}
    </div>
  );
}

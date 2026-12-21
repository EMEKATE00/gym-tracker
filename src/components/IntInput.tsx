import { useState } from 'react';

interface Props {
  value: number;
  onChange: (n: number) => void;
  min?: number;
  max?: number;
  label: string;
}

/** Small integer field: numeric keypad, commits on blur, clamps to [min, max]. */
export default function IntInput({ value, onChange, min = 1, max = 100, label }: Props) {
  const [text, setText] = useState(String(value));
  const [prev, setPrev] = useState(value);
  if (value !== prev) {
    // External change (e.g. a stepper): show it.
    setPrev(value);
    setText(String(value));
  }

  const commit = () => {
    const n = Number.parseInt(text, 10);
    const clamped = Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : value;
    setText(String(clamped));
    if (clamped !== value) onChange(clamped);
  };

  return (
    <input
      type="text"
      inputMode="numeric"
      aria-label={label}
      value={text}
      onChange={(e) => setText(e.target.value.replace(/\D/g, ''))}
      onFocus={(e) => e.target.select()}
      onBlur={commit}
      onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
      className="font-cond min-h-11 w-14 rounded-sm border border-line-strong bg-black/40 text-center text-lg font-bold focus:border-accent focus:outline-none"
    />
  );
}

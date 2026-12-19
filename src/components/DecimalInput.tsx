import { inputClass } from './ui';

interface Props {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  /** Integers only (reps): uses the numeric keypad without decimal key. */
  integer?: boolean;
  invalid?: boolean;
}

/**
 * Text input with numeric keyboard on iOS. We use type="text" so that the
 * Spanish decimal comma is accepted; parse it with `parseDecimal`.
 */
export default function DecimalInput({
  id,
  label,
  value,
  onChange,
  placeholder,
  integer,
  invalid,
}: Props) {
  return (
    <label htmlFor={id} className="block">
      <span className="label mb-1.5 block text-neutral-500">{label}</span>
      <input
        id={id}
        type="text"
        inputMode={integer ? 'numeric' : 'decimal'}
        autoComplete="off"
        enterKeyHint="done"
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        onFocus={(e) => e.target.select()}
        aria-invalid={invalid || undefined}
        className={`${inputClass} font-cond text-center text-2xl font-bold ${invalid ? 'border-red-500' : ''}`}
      />
    </label>
  );
}

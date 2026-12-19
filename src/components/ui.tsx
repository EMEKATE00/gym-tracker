import type { ButtonHTMLAttributes, ReactNode } from 'react';

type Variant = 'primary' | 'secondary' | 'danger' | 'ghost';

const VARIANTS: Record<Variant, string> = {
  primary:
    'bg-accent text-neutral-950 active:bg-accent-strong font-semibold shadow-lg shadow-white/5',
  secondary: 'bg-white/[0.07] text-neutral-100 ring-1 ring-white/10 active:bg-white/15',
  danger: 'bg-red-500/15 text-red-300 active:bg-red-500/25',
  ghost: 'text-neutral-300 active:bg-surface-2',
};

export function Button({
  variant = 'secondary',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      type="button"
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl px-4 text-base transition-[background-color,transform] active:scale-[0.98] disabled:opacity-40 disabled:active:scale-100 ${VARIANTS[variant]} ${className}`}
      {...props}
    />
  );
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <section
      className={`rounded-3xl bg-gradient-to-b from-white/[0.055] to-white/[0.025] p-4 ring-1 ring-white/[0.07] ${className}`}
    >
      {children}
    </section>
  );
}

export function PageHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <header className="mb-5 flex min-h-11 items-end justify-between gap-2">
      <div className="min-w-0">
        {subtitle && <p className="text-sm font-medium text-neutral-400">{subtitle}</p>}
        <h1 className="text-[2rem] leading-tight font-bold tracking-tight">{title}</h1>
      </div>
      {action}
    </header>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <p className="py-10 text-center text-neutral-400">{children}</p>;
}

export function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <h2 className="mb-2.5 text-xs font-semibold tracking-[0.12em] text-neutral-500 uppercase">
      {children}
    </h2>
  );
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex rounded-2xl bg-white/[0.05] p-1 ring-1 ring-white/[0.07]" role="tablist">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="tab"
          aria-selected={o.value === value}
          onClick={() => onChange(o.value)}
          className={`min-h-10 flex-1 rounded-xl px-2 text-sm font-medium transition-colors ${
            o.value === value ? 'bg-white text-neutral-950 shadow' : 'text-neutral-400'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export const inputClass =
  'min-h-11 w-full rounded-2xl border border-white/10 bg-white/[0.04] px-3 text-base text-white placeholder:text-neutral-500 focus:border-accent focus:outline-none';

/** Big selectable option for questionnaires: a check (multi) or a radio dot (single). */
export function ChoiceCard({
  selected,
  onClick,
  title,
  hint,
  multi,
  className = '',
}: {
  selected: boolean;
  onClick: () => void;
  title: string;
  hint?: string;
  multi?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      role={multi ? 'checkbox' : 'radio'}
      aria-checked={selected}
      onClick={onClick}
      className={`flex min-h-14 w-full items-center gap-3 rounded-2xl border px-4 py-3 text-left transition-colors ${
        selected
          ? 'border-white bg-neutral-100 text-neutral-950'
          : 'border-white/10 bg-surface text-neutral-100 active:bg-surface-2'
      } ${className}`}
    >
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{title}</span>
        {hint && (
          <span className={`block text-sm ${selected ? 'text-neutral-600' : 'text-neutral-400'}`}>
            {hint}
          </span>
        )}
      </span>
      <span
        aria-hidden="true"
        className={`flex size-6 shrink-0 items-center justify-center border-2 ${
          multi ? 'rounded-md' : 'rounded-full'
        } ${selected ? 'border-neutral-950 bg-neutral-950 text-white' : 'border-neutral-600'}`}
      >
        {selected && (
          <svg
            viewBox="0 0 24 24"
            className="size-4"
            fill="none"
            stroke="currentColor"
            strokeWidth={3}
          >
            <path d="m5 12 5 5 9-10" />
          </svg>
        )}
      </span>
    </button>
  );
}

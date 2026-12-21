import type { ButtonHTMLAttributes, ReactNode } from 'react';

type Variant = 'primary' | 'secondary' | 'danger' | 'ghost';

const VARIANTS: Record<Variant, string> = {
  primary:
    'bg-accent text-ink active:bg-accent-strong font-bold font-cond uppercase tracking-[0.06em] text-[1.0625rem]',
  secondary: 'border border-line-strong text-neutral-100 font-semibold active:bg-white/[0.06]',
  danger: 'border border-red-400/30 text-red-300 font-semibold active:bg-red-500/10',
  ghost: 'text-neutral-400 font-medium active:text-white',
};

export function Button({
  variant = 'secondary',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      type="button"
      className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-sm px-4 text-[0.95rem] transition-colors active:translate-y-px disabled:opacity-35 disabled:active:translate-y-0 ${VARIANTS[variant]} ${className}`}
      {...props}
    />
  );
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  // Default padding unless the caller sets its own (p-0, p-3, px-…).
  const pad = /(^|\s)p[xy]?-/.test(className) ? '' : 'p-4';
  return <section className={`panel ${pad} ${className}`}>{children}</section>;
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
    <header className="mt-2 mb-6 flex items-end justify-between gap-3">
      <div className="min-w-0">
        {subtitle && <p className="label mb-2 text-neutral-500">{subtitle}</p>}
        <h1
          className={`font-display break-words ${title.length > 16 ? 'text-[2.6rem]' : 'text-[3.25rem]'}`}
        >
          {title}
        </h1>
      </div>
      {action && <div className="shrink-0 pb-1">{action}</div>}
    </header>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-sm border border-dashed border-line-strong px-4 py-10 text-center text-neutral-400">
      {children}
    </p>
  );
}

/** Mono caps label followed by a hairline rule. */
export function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <h2 className="label mb-3 flex items-center gap-3 text-neutral-500">
      <span className="shrink-0">{children}</span>
      <span aria-hidden="true" className="h-px flex-1 bg-line" />
    </h2>
  );
}

/** Underlined tabs. */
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
    <div className="flex border-b border-line" role="tablist">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(o.value)}
            className={`label relative min-h-11 flex-1 px-1 transition-colors ${
              active ? 'text-white' : 'text-neutral-500 active:text-neutral-300'
            }`}
          >
            {o.label}
            <span
              aria-hidden="true"
              className={`absolute inset-x-0 -bottom-px h-0.5 transition-colors ${active ? 'bg-accent' : 'bg-transparent'}`}
            />
          </button>
        );
      })}
    </div>
  );
}

export const inputClass =
  'min-h-12 w-full rounded-sm border border-line-strong bg-black/40 px-3 text-base text-white placeholder:text-neutral-600 focus:border-accent focus:outline-none';

/** Rectangular filter tag; inverted when on. */
export function Tag({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`label min-h-9 shrink-0 rounded-sm border px-3 transition-colors ${
        active
          ? 'border-accent bg-accent text-ink'
          : 'border-line-strong text-neutral-400 active:text-white'
      }`}
    >
      {children}
    </button>
  );
}

/** Big number with a mono unit: "87,5 KG". */
export function Stat({
  value,
  unit,
  className = '',
}: {
  value: ReactNode;
  unit?: string;
  className?: string;
}) {
  return (
    <span className={`inline-flex items-baseline gap-1 ${className}`}>
      <span className="font-cond font-bold">{value}</span>
      {unit && <span className="label text-neutral-500">{unit}</span>}
    </span>
  );
}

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
      className={`flex min-h-14 w-full items-center gap-3 rounded-sm border px-4 py-3 text-left transition-colors ${
        selected
          ? 'border-accent bg-accent text-ink'
          : 'border-line bg-surface text-neutral-100 active:bg-surface-2'
      } ${className}`}
    >
      <span className="min-w-0 flex-1">
        <span className="font-cond block text-lg leading-tight font-bold">{title}</span>
        {hint && (
          <span className={`block text-sm ${selected ? 'text-neutral-600' : 'text-neutral-400'}`}>
            {hint}
          </span>
        )}
      </span>
      <span
        aria-hidden="true"
        className={`flex size-6 shrink-0 items-center justify-center border-[1.5px] ${
          multi ? 'rounded-xs' : 'rounded-full'
        } ${selected ? 'border-ink bg-ink text-white' : 'border-neutral-600'}`}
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

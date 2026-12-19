import { StarIcon } from '../icons';

/** Read-only star rating, e.g. on recipe cards. */
export function StarsDisplay({ stars, className = '' }: { stars: number; className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-0.5 ${className}`}
      aria-label={`${stars} de 5 estrellas`}
    >
      {[1, 2, 3, 4, 5].map((n) => (
        <StarIcon
          key={n}
          filled={n <= stars}
          className={`size-3.5 ${n <= stars ? 'text-white' : 'text-neutral-600'}`}
        />
      ))}
    </span>
  );
}

/** Tap a star to rate; tap the same star again to clear the rating. */
export function StarsInput({ stars, onChange }: { stars: number; onChange: (n: number) => void }) {
  return (
    <div className="flex gap-1" role="radiogroup" aria-label="Tu valoración">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={n === stars}
          aria-label={`${n} ${n === 1 ? 'estrella' : 'estrellas'}`}
          onClick={() => onChange(n === stars ? 0 : n)}
          className="flex size-11 items-center justify-center rounded-full active:bg-white/10"
        >
          <StarIcon
            filled={n <= stars}
            className={`size-7 transition-colors ${n <= stars ? 'text-white' : 'text-neutral-600'}`}
          />
        </button>
      ))}
    </div>
  );
}

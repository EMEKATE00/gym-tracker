import { MUSCLES, MUSCLE_LABELS, type Muscle, type MuscleTargets } from '../lib/muscles';

type Role = 'primary' | 'secondary' | null;

/** Tap a muscle to cycle: not used → principal → secundario → not used. */
export default function MuscleSelector({
  value,
  onChange,
}: {
  value: MuscleTargets;
  onChange: (v: MuscleTargets) => void;
}) {
  const roleOf = (m: Muscle): Role =>
    value.primaryMuscles.includes(m)
      ? 'primary'
      : value.secondaryMuscles.includes(m)
        ? 'secondary'
        : null;

  const cycle = (m: Muscle) => {
    const role = roleOf(m);
    const primary = value.primaryMuscles.filter((x) => x !== m);
    const secondary = value.secondaryMuscles.filter((x) => x !== m);
    if (role === null) primary.push(m);
    else if (role === 'primary') secondary.push(m);
    onChange({ primaryMuscles: primary, secondaryMuscles: secondary });
  };

  return (
    <fieldset>
      <legend className="mb-1 text-sm text-neutral-400">
        Músculos · toca para cambiar: <span className="text-white">principal</span> →{' '}
        <span className="text-neutral-300">secundario</span> → ninguno
      </legend>
      <div className="flex flex-wrap gap-2">
        {MUSCLES.map((m) => {
          const role = roleOf(m);
          return (
            <button
              key={m}
              type="button"
              onClick={() => cycle(m)}
              aria-pressed={role !== null}
              className={`label min-h-10 rounded-sm border px-3 ${
                role === 'primary'
                  ? 'border-accent bg-accent text-ink'
                  : role === 'secondary'
                    ? 'border-dashed border-neutral-300 text-neutral-200'
                    : 'border-line-strong text-neutral-600'
              }`}
            >
              {MUSCLE_LABELS[m]}
              {role === 'secondary' && ' ½'}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

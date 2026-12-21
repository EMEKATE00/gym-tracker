import { useState } from 'react';
import { repo } from '../../db/repo';
import type { Goal, GoalKind } from '../../db/types';
import type { GoalsData } from '../../hooks/useGoals';
import { formatMetric } from '../../lib/exerciseMetrics';
import { formatNumber, parseClock, parseDecimal } from '../../lib/format';
import {
  METRIC_UNIT,
  goalStartValue,
  latestWeight,
  liftRecord,
  metricForExercise,
} from '../../lib/goals';
import { parseEuros, periodRange } from '../../lib/money';
import Modal from '../Modal';
import { Button, ChoiceCard, inputClass } from '../ui';

const KINDS: { kind: GoalKind; title: string; hint: string }[] = [
  { kind: 'lift', title: 'Marca en un ejercicio', hint: 'Press banca 100 kg, 10 dominadas…' },
  { kind: 'bodyweight', title: 'Peso corporal', hint: 'Bajar o subir a un peso' },
  { kind: 'savings', title: 'Ahorrar dinero', hint: 'Ingresos menos gastos desde hoy' },
  { kind: 'workouts', title: 'Entrenar más', hint: 'Número de entrenos en un plazo' },
];

const METRIC_KIND = {
  maxWeight: 'kg',
  maxReps: 'reps',
  maxSeconds: 'time',
  maxMeters: 'distance',
} as const;

/** Text for the target field from a stored target. */
function targetText(goal: Goal): string {
  if (goal.kind === 'savings') return formatNumber(goal.target / 100);
  if (goal.metric === 'maxMeters') return formatNumber(goal.target / 1000);
  if (goal.metric === 'maxSeconds') return String(goal.target);
  return formatNumber(goal.target);
}

export default function GoalEditor({
  goal,
  ctx,
  today,
  onClose,
}: {
  goal?: Goal;
  ctx: GoalsData;
  today: string;
  onClose: () => void;
}) {
  const [kind, setKind] = useState<GoalKind | null>(goal?.kind ?? null);
  const exercises = [...ctx.exercises.values()].sort((a, b) => a.name.localeCompare(b.name, 'es'));
  const trained = new Set(ctx.data.sets.map((s) => s.exerciseId));
  const [exerciseId, setExerciseId] = useState<number | undefined>(
    goal?.exerciseId ?? exercises.find((e) => trained.has(e.id))?.id ?? exercises[0]?.id,
  );
  const [target, setTarget] = useState(goal ? targetText(goal) : '');
  const [deadline, setDeadline] = useState(
    goal?.deadline ?? (goal ? '' : periodRange('month', today).to),
  );
  const [useDeadline, setUseDeadline] = useState(goal ? !!goal.deadline : false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const exercise = exerciseId !== undefined ? ctx.exercises.get(exerciseId) : undefined;
  const metric =
    goal?.metric ??
    (exercise
      ? metricForExercise(
          exercise.measure ?? 'reps',
          !ctx.data.sets.some((s) => s.exerciseId === exercise.id) ||
            ctx.data.sets.some((s) => s.exerciseId === exercise.id && s.weightKg > 0),
        )
      : 'maxWeight');

  // Parse the target into the stored unit.
  let value: number | null = null;
  if (kind === 'savings') value = parseEuros(target);
  else if (kind === 'workouts' || (kind === 'lift' && metric === 'maxReps')) {
    value = /^\d+$/.test(target.trim()) ? Number(target) : null;
  } else if (kind === 'lift' && metric === 'maxSeconds') value = parseClock(target);
  else if (kind === 'lift' && metric === 'maxMeters') {
    const km = parseDecimal(target);
    value = km === null ? null : Math.round(km * 1000);
  } else value = parseDecimal(target);
  if (value !== null && value <= 0) value = null;
  const workoutsNeedDeadline = kind === 'workouts' && !useDeadline;
  const canSave = kind !== null && value !== null && (kind !== 'lift' || exercise !== undefined);

  async function save() {
    if (!canSave || kind === null || value === null) return;
    const base: Omit<Goal, 'id' | 'createdAt'> = {
      kind,
      target: value,
      startDay: goal?.startDay ?? today,
      ...(kind === 'lift' ? { exerciseId, metric } : {}),
      ...(useDeadline && deadline ? { deadline } : {}),
    };
    const startValue = goal ? goal.startValue : goalStartValue(base, ctx.data);
    const data = startValue === undefined ? base : { ...base, startValue };
    if (goal) await repo.updateGoal(goal.id, data);
    else await repo.addGoal(data);
    onClose();
  }

  const unitLabel =
    kind === 'savings'
      ? '€'
      : kind === 'workouts'
        ? 'entrenos'
        : kind === 'bodyweight'
          ? 'kg'
          : metric === 'maxMeters'
            ? 'km'
            : metric === 'maxSeconds'
              ? 'segundos o m:ss'
              : METRIC_UNIT[metric];

  const hint =
    kind === 'lift' && exercise
      ? (() => {
          const rec = liftRecord(ctx.data.sets, exercise.id, metric);
          return rec === null
            ? 'Aún no lo has hecho.'
            : `Tu récord: ${formatMetric(METRIC_KIND[metric], rec)}`;
        })()
      : kind === 'bodyweight'
        ? (() => {
            const w = latestWeight(ctx.data.bodyLogs);
            return w === null
              ? 'Apunta tu peso para seguir el progreso.'
              : `Ahora: ${formatNumber(w)} kg`;
          })()
        : kind === 'savings'
          ? `Cuenta lo que ingresas menos lo que gastas desde ${goal ? 'que la creaste' : 'hoy'}.`
          : kind === 'workouts'
            ? `Cuenta los entrenos terminados desde ${goal ? 'que la creaste' : 'hoy'}.`
            : '';

  return (
    <Modal title={goal ? 'Editar meta' : 'Nueva meta'} onClose={onClose}>
      {!kind ? (
        <div className="flex flex-col gap-2" role="radiogroup" aria-label="Tipo de meta">
          {KINDS.map((k) => (
            <ChoiceCard
              key={k.kind}
              selected={false}
              onClick={() => setKind(k.kind)}
              title={k.title}
              hint={k.hint}
            />
          ))}
        </div>
      ) : (
        <form
          className="flex flex-col gap-5"
          onSubmit={(e) => {
            e.preventDefault();
            void save();
          }}
        >
          {!goal && (
            <button
              type="button"
              onClick={() => setKind(null)}
              className="label -mb-2 self-start text-neutral-400"
            >
              ← {KINDS.find((k) => k.kind === kind)!.title}
            </button>
          )}

          {kind === 'lift' && (
            <label className="flex flex-col gap-1.5">
              <span className="label text-neutral-500">Ejercicio</span>
              <select
                className={inputClass}
                value={exerciseId}
                disabled={!!goal}
                onChange={(e) => {
                  setExerciseId(Number(e.target.value));
                  setTarget('');
                }}
              >
                {exercises.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name}
                  </option>
                ))}
              </select>
            </label>
          )}

          <label className="flex flex-col gap-1.5">
            <span className="label text-neutral-500">Objetivo ({unitLabel})</span>
            <input
              className={inputClass}
              inputMode={kind === 'workouts' || metric === 'maxReps' ? 'numeric' : 'decimal'}
              autoComplete="off"
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              placeholder={
                kind === 'savings'
                  ? '500'
                  : kind === 'workouts'
                    ? '12'
                    : kind === 'bodyweight'
                      ? '75'
                      : ''
              }
              aria-invalid={target !== '' && value === null ? true : undefined}
            />
            {hint && <span className="text-sm text-neutral-400">{hint}</span>}
          </label>

          <div className="flex flex-col gap-3">
            <label className="flex min-h-11 items-center justify-between gap-3">
              <span className="font-medium">Con fecha límite</span>
              <input
                type="checkbox"
                className="size-6 accent-(--color-accent)"
                checked={useDeadline}
                onChange={(e) => setUseDeadline(e.target.checked)}
              />
            </label>
            {useDeadline && (
              <input
                type="date"
                aria-label="Fecha límite"
                className={inputClass}
                value={deadline}
                min={today}
                onChange={(e) => setDeadline(e.target.value)}
              />
            )}
            {workoutsNeedDeadline && (
              <p className="text-sm text-neutral-500">Sin fecha límite cuenta para siempre.</p>
            )}
          </div>

          <Button type="submit" variant="primary" disabled={!canSave}>
            {goal ? 'Guardar' : 'Crear meta'}
          </Button>
          {goal &&
            (confirmDelete ? (
              <Button variant="danger" onClick={() => void repo.deleteGoal(goal.id).then(onClose)}>
                Sí, borrar
              </Button>
            ) : (
              <Button variant="ghost" onClick={() => setConfirmDelete(true)}>
                Borrar meta
              </Button>
            ))}
        </form>
      )}
    </Modal>
  );
}

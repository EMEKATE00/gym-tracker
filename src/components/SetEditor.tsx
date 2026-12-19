import { useState } from 'react';
import type { Measure } from '../db/types';
import type { SetValues } from '../lib/calculations';
import { clockInputValue, formatNumber, parseClock, parseDecimal } from '../lib/format';
import DecimalInput from './DecimalInput';
import Modal from './Modal';
import { Button, inputClass } from './ui';

export type { SetValues };

interface Props {
  title: string;
  measure?: Measure;
  initial?: Partial<SetValues>;
  onSave: (values: SetValues) => void;
  onDelete?: () => void;
  onClose: () => void;
}

const toText = (n: number | undefined) => (n === undefined ? '' : formatNumber(n));

function Stepper({
  onMinus,
  onPlus,
  label,
}: {
  onMinus: () => void;
  onPlus: () => void;
  label: string;
}) {
  return (
    <div className="mt-2 grid grid-cols-2 gap-2">
      <Button onClick={onMinus} aria-label={`Restar ${label}`} className="font-mono text-sm">
        −{label}
      </Button>
      <Button onClick={onPlus} aria-label={`Sumar ${label}`} className="font-mono text-sm">
        +{label}
      </Button>
    </div>
  );
}

/** Time typed as "45" (seconds) or "1:30". */
function ClockInput({
  id,
  label,
  value,
  onChange,
  invalid,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  invalid?: boolean;
}) {
  return (
    <label htmlFor={id} className="block">
      <span className="label mb-1.5 block text-neutral-500">{label}</span>
      <input
        id={id}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        enterKeyHint="done"
        placeholder="m:ss"
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/[.,]/g, ':'))}
        onFocus={(e) => e.target.select()}
        aria-invalid={invalid || undefined}
        className={`${inputClass} font-cond text-center text-2xl font-bold ${invalid ? 'border-red-500' : ''}`}
      />
    </label>
  );
}

export default function SetEditor({
  title,
  measure = 'reps',
  initial,
  onSave,
  onDelete,
  onClose,
}: Props) {
  const [weight, setWeight] = useState(toText(initial?.weightKg));
  const [reps, setReps] = useState(toText(initial?.reps || undefined));
  const [rpe, setRpe] = useState(toText(initial?.rpe));
  const [time, setTime] = useState(clockInputValue(initial?.seconds));
  const [meters, setMeters] = useState(toText(initial?.meters));
  // Weight is secondary for time/distance exercises (weighted plank, farmer walk).
  const [showWeight, setShowWeight] = useState(measure === 'reps' || (initial?.weightKg ?? 0) > 0);

  const weightN = weight.trim() === '' && measure !== 'reps' ? 0 : parseDecimal(weight);
  const repsN = parseDecimal(reps);
  const rpeN = rpe.trim() === '' ? undefined : parseDecimal(rpe);
  const secondsN = time.trim() === '' ? undefined : parseClock(time);
  const metersN = parseDecimal(meters);

  const weightOk = weightN !== null && weightN >= 0 && weightN < 1000;
  const rpeOk = rpeN === undefined || (rpeN !== null && rpeN >= 1 && rpeN <= 10);
  const repsOk = repsN !== null && Number.isInteger(repsN) && repsN >= 1 && repsN < 1000;
  const timeOk =
    measure === 'time'
      ? secondsN !== undefined && secondsN !== null && secondsN > 0
      : secondsN !== null; // optional for distance
  const metersOk = metersN !== null && metersN > 0 && metersN <= 200_000;
  const mainOk = measure === 'reps' ? repsOk : measure === 'time' ? timeOk : metersOk && timeOk;
  const valid = weightOk && rpeOk && mainOk;

  const bump = (value: string, delta: number, set: (v: string) => void) => {
    const n = Math.max(0, (parseDecimal(value) ?? 0) + delta);
    set(formatNumber(Math.round(n * 100) / 100));
  };
  const bumpTime = (delta: number) =>
    setTime(clockInputValue(Math.max(0, (parseClock(time) ?? 0) + delta)));

  const submit = () => {
    if (!valid) return;
    const values: SetValues = {
      reps: measure === 'reps' ? repsN! : 0,
      weightKg: weightN!,
      rpe: rpeN ?? undefined,
    };
    if (measure !== 'reps' && secondsN) values.seconds = secondsN;
    if (measure === 'distance') values.meters = metersN!;
    onSave(values);
  };

  const weightField = (
    <div>
      <DecimalInput
        id="set-weight"
        label={measure === 'reps' ? 'Peso (kg)' : 'Peso (kg, opcional)'}
        value={weight}
        onChange={setWeight}
        placeholder="0"
        invalid={weight !== '' && !weightOk}
      />
      <Stepper
        label="2,5"
        onMinus={() => bump(weight, -2.5, setWeight)}
        onPlus={() => bump(weight, 2.5, setWeight)}
      />
    </div>
  );

  return (
    <Modal title={title} onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        className="flex flex-col gap-4"
      >
        {measure === 'reps' && (
          <div className="grid grid-cols-2 gap-3">
            {weightField}
            <div>
              <DecimalInput
                id="set-reps"
                label="Repeticiones"
                value={reps}
                onChange={setReps}
                placeholder="0"
                integer
                invalid={reps !== '' && !repsOk}
              />
              <Stepper
                label="1"
                onMinus={() => bump(reps, -1, setReps)}
                onPlus={() => bump(reps, 1, setReps)}
              />
            </div>
          </div>
        )}

        {measure === 'time' && (
          <div>
            <ClockInput
              id="set-time"
              label="Tiempo (segundos o m:ss)"
              value={time}
              onChange={setTime}
              invalid={time !== '' && !timeOk}
            />
            <Stepper label="15 s" onMinus={() => bumpTime(-15)} onPlus={() => bumpTime(15)} />
          </div>
        )}

        {measure === 'distance' && (
          <div className="grid grid-cols-2 gap-3">
            <div>
              <DecimalInput
                id="set-meters"
                label="Distancia (m)"
                value={meters}
                onChange={setMeters}
                placeholder="0"
                integer
                invalid={meters !== '' && !metersOk}
              />
              <Stepper
                label="100"
                onMinus={() => bump(meters, -100, setMeters)}
                onPlus={() => bump(meters, 100, setMeters)}
              />
            </div>
            <ClockInput
              id="set-time"
              label="Tiempo (opcional)"
              value={time}
              onChange={setTime}
              invalid={!timeOk}
            />
          </div>
        )}

        {measure !== 'reps' &&
          (showWeight ? (
            weightField
          ) : (
            <button
              type="button"
              onClick={() => setShowWeight(true)}
              className="min-h-11 self-start text-sm text-neutral-300 underline"
            >
              Añadir peso
            </button>
          ))}

        <DecimalInput
          id="set-rpe"
          label="RPE (opcional, 1–10)"
          value={rpe}
          onChange={setRpe}
          placeholder="—"
          invalid={!rpeOk}
        />
        {measure === 'reps' && (
          <p className="text-sm text-neutral-500">Usa 0 kg para ejercicios con tu propio peso.</p>
        )}
        <Button type="submit" variant="primary" disabled={!valid} className="min-h-12 text-lg">
          Guardar serie
        </Button>
        {onDelete && (
          <Button variant="danger" onClick={onDelete}>
            Borrar serie
          </Button>
        )}
      </form>
    </Modal>
  );
}

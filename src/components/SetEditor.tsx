import { useState } from 'react';
import { parseDecimal, formatNumber } from '../lib/format';
import DecimalInput from './DecimalInput';
import Modal from './Modal';
import { Button } from './ui';

export interface SetValues {
  reps: number;
  weightKg: number;
  rpe?: number;
}

interface Props {
  title: string;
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
      <Button onClick={onMinus} aria-label={`Restar ${label}`}>
        −{label}
      </Button>
      <Button onClick={onPlus} aria-label={`Sumar ${label}`}>
        +{label}
      </Button>
    </div>
  );
}

export default function SetEditor({ title, initial, onSave, onDelete, onClose }: Props) {
  const [weight, setWeight] = useState(toText(initial?.weightKg));
  const [reps, setReps] = useState(toText(initial?.reps));
  const [rpe, setRpe] = useState(toText(initial?.rpe));

  const weightN = parseDecimal(weight);
  const repsN = parseDecimal(reps);
  const rpeN = rpe.trim() === '' ? undefined : parseDecimal(rpe);

  const weightOk = weightN !== null && weightN >= 0 && weightN < 1000;
  const repsOk = repsN !== null && Number.isInteger(repsN) && repsN >= 1 && repsN < 1000;
  const rpeOk = rpeN === undefined || (rpeN !== null && rpeN >= 1 && rpeN <= 10);
  const valid = weightOk && repsOk && rpeOk;

  const bump = (value: string, delta: number, set: (v: string) => void) => {
    const n = Math.max(0, (parseDecimal(value) ?? 0) + delta);
    set(formatNumber(Math.round(n * 100) / 100));
  };

  const submit = () => {
    if (!valid) return;
    onSave({ weightKg: weightN!, reps: repsN!, rpe: rpeN ?? undefined });
  };

  return (
    <Modal title={title} onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        className="flex flex-col gap-4"
      >
        <div className="grid grid-cols-2 gap-3">
          <div>
            <DecimalInput
              id="set-weight"
              label="Peso (kg)"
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
        <DecimalInput
          id="set-rpe"
          label="RPE (opcional, 1–10)"
          value={rpe}
          onChange={setRpe}
          placeholder="—"
          invalid={!rpeOk}
        />
        <p className="text-sm text-neutral-500">Usa 0 kg para ejercicios con tu propio peso.</p>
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

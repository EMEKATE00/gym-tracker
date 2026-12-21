import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db/db';
import { repo } from '../../db/repo';
import { parseDecimal } from '../../lib/format';
import DecimalInput from '../DecimalInput';
import Modal from '../Modal';
import { Button } from '../ui';

/** Log today's body weight in two taps. */
export default function WeightSheet({ onClose }: { onClose: () => void }) {
  const last = useLiveQuery(() => db.bodyLogs.orderBy('date').last(), []);
  const [value, setValue] = useState('');
  const kg = parseDecimal(value);
  const valid = kg !== null && kg > 20 && kg < 400;
  return (
    <Modal title="Peso de hoy" onClose={onClose}>
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (!valid) return;
          void repo.addBodyLog({ date: Date.now(), bodyWeightKg: kg }).then(onClose);
        }}
      >
        <DecimalInput
          id="quick-weight"
          label="Peso (kg)"
          value={value}
          onChange={setValue}
          placeholder={last ? String(last.bodyWeightKg).replace('.', ',') : '75,0'}
          invalid={value !== '' && !valid}
        />
        <Button type="submit" variant="primary" disabled={!valid}>
          Registrar peso
        </Button>
      </form>
    </Modal>
  );
}

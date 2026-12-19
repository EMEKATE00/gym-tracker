import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { repo } from '../db/repo';
import type { BodyLog } from '../db/types';
import {
  formatDate,
  formatKg,
  fromDateInputValue,
  parseDecimal,
  toDateInputValue,
} from '../lib/format';
import DecimalInput from './DecimalInput';
import ProgressChart from './ProgressChart';
import { Button, Card, EmptyState, SectionTitle, inputClass } from './ui';

export default function BodyWeight() {
  const logs = useLiveQuery(() => db.bodyLogs.orderBy('date').toArray() as Promise<BodyLog[]>, []);
  const [weight, setWeight] = useState('');
  const [date, setDate] = useState(() => toDateInputValue(Date.now()));

  const weightN = parseDecimal(weight);
  const ts = fromDateInputValue(date);
  const valid = weightN !== null && weightN > 20 && weightN < 400 && ts !== null;

  const add = async () => {
    if (!valid) return;
    const log = { date: ts!, bodyWeightKg: weightN! };
    setWeight('');
    await repo.addBodyLog(log);
  };

  if (!logs) return null;

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void add();
          }}
          className="grid grid-cols-2 gap-3"
        >
          <DecimalInput
            id="body-weight"
            label="Peso (kg)"
            value={weight}
            onChange={setWeight}
            placeholder={logs.at(-1) ? String(logs.at(-1)!.bodyWeightKg).replace('.', ',') : '75,0'}
            invalid={weight !== '' && !valid}
          />
          <label className="block">
            <span className="mb-1 block text-sm text-neutral-400">Fecha</span>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className={inputClass}
            />
          </label>
          <Button type="submit" variant="primary" disabled={!valid} className="col-span-2">
            Registrar peso
          </Button>
        </form>
      </Card>

      {logs.length === 0 ? (
        <EmptyState>Todavía no has registrado tu peso.</EmptyState>
      ) : (
        <>
          <Card className="px-1 pb-2">
            <p className="mb-2 px-3 text-sm font-medium text-neutral-300">Peso corporal</p>
            {logs.length >= 2 ? (
              <ProgressChart
                label="Peso corporal"
                unit="kg"
                data={logs.map((l) => ({ date: l.date, value: l.bodyWeightKg }))}
              />
            ) : (
              <p className="px-3 py-8 text-center text-sm text-neutral-400">
                Registra al menos 2 pesos para ver la gráfica.
              </p>
            )}
          </Card>

          <div>
            <SectionTitle>Registros</SectionTitle>
            <ul className="divide-y divide-white/[0.06] rounded-3xl bg-white/[0.04] ring-1 ring-white/[0.07]">
              {[...logs].reverse().map((l) => (
                <li
                  key={l.id}
                  className="flex min-h-11 items-center justify-between gap-2 py-1 pl-4"
                >
                  <span>{formatDate(l.date)}</span>
                  <span className="flex items-center gap-1">
                    <span className="font-semibold tabular-nums">{formatKg(l.bodyWeightKg)}</span>
                    <button
                      type="button"
                      onClick={() => void repo.deleteBodyLog(l.id)}
                      className="flex size-11 items-center justify-center text-xl text-neutral-500 active:text-red-400"
                      aria-label={`Borrar registro del ${formatDate(l.date)}`}
                    >
                      ×
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </>
      )}
    </div>
  );
}

import { useState } from 'react';
import { MUSCLES, MUSCLE_LABELS } from '../lib/muscles';
import { formatNumber } from '../lib/format';
import { useMuscleCounts } from '../hooks/useMuscleCounts';
import BodyMap from './BodyMap';
import { Card, Segmented, SectionTitle } from './ui';

const PERIODS = [
  { value: '7', label: '7 días' },
  { value: '14', label: '14 días' },
  { value: '28', label: '4 semanas' },
] as const;
type Period = (typeof PERIODS)[number]['value'];

export default function MuscleProgress() {
  const [period, setPeriod] = useState<Period>('7');
  const days = Number(period);
  const counts = useMuscleCounts(days);
  if (!counts) return null;

  const weeks = days / 7;
  const max = Math.max(...MUSCLES.map((m) => counts[m]), 1);
  const sorted = [...MUSCLES].sort((a, b) => counts[b] - counts[a]);

  return (
    <div className="flex flex-col gap-4">
      <Segmented value={period} onChange={setPeriod} options={PERIODS} />
      <Card>
        <BodyMap counts={counts} weeks={weeks} />
      </Card>
      <p className="text-sm text-neutral-500">
        Cada serie cuenta 1 para los músculos principales del ejercicio y ½ para los secundarios.
        Entre 10 y 20 series semanales por músculo es un rango habitual para ganar masa muscular.
      </p>
      <div>
        <SectionTitle>Series por músculo</SectionTitle>
        <ul className="flex flex-col gap-1.5 rounded-2xl bg-surface p-4">
          {sorted.map((m) => (
            <li key={m} className="grid grid-cols-[7.5rem_1fr_3rem] items-center gap-2 text-sm">
              <span className={counts[m] > 0 ? '' : 'text-neutral-500'}>{MUSCLE_LABELS[m]}</span>
              <span className="h-2 overflow-hidden rounded-full bg-neutral-800">
                <span
                  className="block h-full rounded-full bg-neutral-300"
                  style={{ width: `${(counts[m] / max) * 100}%` }}
                />
              </span>
              <span className="text-right tabular-nums text-neutral-300">
                {formatNumber(counts[m])}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

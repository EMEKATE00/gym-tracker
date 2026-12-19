import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { MUSCLES, MUSCLE_LABELS, type Muscle } from '../lib/muscles';
import { muscleSetsPerWeek } from '../lib/stats';
import { formatNumber } from '../lib/format';
import { useMuscleCounts } from '../hooks/useMuscleCounts';
import { useNow } from '../hooks/useNow';
import BodyMap from './BodyMap';
import WeeklyBarChart from './WeeklyBarChart';
import { Card, Segmented, SectionTitle } from './ui';

const PERIODS = [
  { value: '7', label: '7 días' },
  { value: '14', label: '14 días' },
  { value: '28', label: '4 semanas' },
] as const;
type Period = (typeof PERIODS)[number]['value'];

/** Recommended weekly sets per muscle for hypertrophy, drawn as a band. */
const WEEKLY_BAND: [number, number] = [10, 20];

function MuscleHistory({ muscle }: { muscle: Muscle }) {
  const now = useNow(60 * 60_000);
  const data = useLiveQuery(async () => {
    const [workouts, sets, exercises] = await Promise.all([
      db.workouts.toArray(),
      db.sets.toArray(),
      db.exercises.toArray(),
    ]);
    return muscleSetsPerWeek(muscle, workouts, sets, exercises, now, 12);
  }, [muscle, now]);
  if (!data) return null;
  return (
    <div>
      <SectionTitle>{MUSCLE_LABELS[muscle]} · series por semana</SectionTitle>
      <Card className="px-1 pb-2">
        <WeeklyBarChart
          label={`Series semanales de ${MUSCLE_LABELS[muscle]}, últimas 12 semanas`}
          data={data}
          format={(v) => `${formatNumber(v)} series`}
          band={WEEKLY_BAND}
        />
        <p className="px-3 text-xs text-neutral-500">
          Franja clara: {WEEKLY_BAND[0]}–{WEEKLY_BAND[1]} series por semana. La última barra es la
          semana actual.
        </p>
      </Card>
    </div>
  );
}

export default function MuscleProgress() {
  const [period, setPeriod] = useState<Period>('7');
  const [selected, setSelected] = useState<Muscle | null>(null);
  const days = Number(period);
  const counts = useMuscleCounts(days);
  if (!counts) return null;

  const weeks = days / 7;
  const max = Math.max(...MUSCLES.map((m) => counts[m]), 1);
  const sorted = [...MUSCLES].sort((a, b) => counts[b] - counts[a]);
  // Without a selection, show the most trained muscle of the period.
  const charted = selected ?? (counts[sorted[0]!] > 0 ? sorted[0]! : null);

  return (
    <div className="flex flex-col gap-4">
      <Segmented value={period} onChange={setPeriod} options={PERIODS} />
      <Card>
        <BodyMap counts={counts} weeks={weeks} selected={selected} onSelect={setSelected} />
      </Card>

      {charted && <MuscleHistory muscle={charted} />}

      <div>
        <SectionTitle>Series por músculo</SectionTitle>
        <ul className="flex flex-col rounded-3xl bg-white/[0.04] ring-1 ring-white/[0.07] p-2">
          {sorted.map((m) => (
            <li key={m}>
              <button
                type="button"
                onClick={() => setSelected(m)}
                aria-pressed={charted === m}
                className={`grid min-h-11 w-full grid-cols-[7.5rem_1fr_3rem] items-center gap-2 rounded-lg px-2 text-left text-sm ${
                  charted === m ? 'bg-surface-2' : ''
                }`}
              >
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
              </button>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-sm text-neutral-500">
          Toca un músculo para ver su evolución. Cada serie cuenta 1 para los músculos principales
          del ejercicio y ½ para los secundarios.
        </p>
      </div>
    </div>
  );
}

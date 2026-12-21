import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import type { Exercise, Workout } from '../db/types';
import type { PersonalRecord } from '../lib/calculations';
import {
  bestPoint,
  formatMetric,
  formatMetricTick,
  metricSeries,
  metricsFor,
  type MetricKey,
} from '../lib/exerciseMetrics';
import { formatDate, formatShortDate } from '../lib/format';
import ProgressChart from './ProgressChart';
import { useNow } from '../hooks/useNow';
import { DAY_MS } from '../lib/stats';
import { Card, EmptyState, Segmented, SectionTitle, inputClass } from './ui';

function RecordTile({
  label,
  record,
  format,
}: {
  label: string;
  record: PersonalRecord | null;
  format: (n: number) => string;
}) {
  return (
    <div className="bg-surface p-3">
      <p className="label text-neutral-500">{label}</p>
      <p className="font-display mt-2 text-[1.75rem]">{record ? format(record.value) : '—'}</p>
      {record && <p className="label mt-1 text-neutral-600">{formatShortDate(record.date)}</p>}
    </div>
  );
}

const RANGES = [
  { value: '90', label: '3 meses' },
  { value: '180', label: '6 meses' },
  { value: '365', label: '1 año' },
  { value: 'all', label: 'Todo' },
] as const;
type Range = (typeof RANGES)[number]['value'];

export default function ExerciseProgress() {
  // ?ex=<id> preselects an exercise (search results link here).
  const [params] = useSearchParams();
  const [selected, setSelected] = useState<number | null>(() => {
    const id = Number(params.get('ex'));
    return Number.isInteger(id) && id > 0 ? id : null;
  });
  const [metric, setMetric] = useState<MetricKey | null>(null);
  const [range, setRange] = useState<Range>('all');
  const now = useNow(60 * 60_000);

  // Exercises that have at least one set, most recently trained first.
  const data = useLiveQuery(async () => {
    const [exercises, workouts, sets] = await Promise.all([
      db.exercises.toArray() as Promise<Exercise[]>,
      db.workouts.toArray() as Promise<Workout[]>,
      db.sets.toArray(),
    ]);
    const workoutDate = new Map(workouts.map((w) => [w.id, w.date]));
    const lastDone = new Map<number, number>();
    for (const s of sets) {
      const d = workoutDate.get(s.workoutId) ?? 0;
      lastDone.set(s.exerciseId, Math.max(lastDone.get(s.exerciseId) ?? 0, d));
    }
    const trained = exercises
      .filter((e) => lastDone.has(e.id))
      .sort((a, b) => lastDone.get(b.id)! - lastDone.get(a.id)!);
    return { trained, workouts, sets };
  }, []);

  if (!data) return null;
  if (data.trained.length === 0) {
    return <EmptyState>Registra algún entreno para ver tu progreso aquí.</EmptyState>;
  }

  const exercise = data.trained.find((e) => e.id === selected) ?? data.trained[0]!;
  const exerciseId = exercise.id;
  const exerciseSets = data.sets.filter((s) => s.exerciseId === exerciseId);
  const metrics = metricsFor(exercise.measure ?? 'reps', exerciseSets);
  // Keep the chosen metric when the new exercise has it; otherwise its first one.
  const def = metrics.find((m) => m.key === metric) ?? metrics[0]!;
  const fmt = (n: number) => formatMetric(def.kind, n);
  // Records are all-time; the range only filters the chart and the session list.
  const records = metrics.map((m) => ({
    def: m,
    record: bestPoint(m, metricSeries(m.key, exerciseId, data.workouts, exerciseSets)),
  }));
  const points = metricSeries(def.key, exerciseId, data.workouts, exerciseSets);
  const since = range === 'all' ? -Infinity : now - Number(range) * DAY_MS;
  const shown = points.filter((p) => p.date >= since);

  return (
    <div className="flex flex-col gap-4">
      <label className="block">
        <span className="label mb-1.5 block text-neutral-500">Ejercicio</span>
        <select
          value={exerciseId}
          onChange={(e) => setSelected(Number(e.target.value))}
          className={inputClass}
        >
          {data.trained.map((e) => (
            <option key={e.id} value={e.id}>
              {e.name}
            </option>
          ))}
        </select>
      </label>

      <div>
        <SectionTitle>Récords personales</SectionTitle>
        <div
          className={`grid gap-px overflow-hidden rounded-md border border-line bg-line ${records.length === 3 ? 'grid-cols-3' : 'grid-cols-2'}`}
        >
          {records.map(({ def: m, record }) => (
            <RecordTile
              key={m.key}
              label={m.record}
              record={record}
              format={(n) => formatMetric(m.kind, n)}
            />
          ))}
        </div>
      </div>

      <Segmented
        value={def.key}
        onChange={setMetric}
        options={metrics.map((m) => ({ value: m.key, label: m.label }))}
      />

      <Card className="px-1 pb-2">
        <p className="label mb-3 px-3 pt-1 text-neutral-400">{def.title}</p>
        {shown.length >= 2 ? (
          <ProgressChart
            label={def.title}
            data={shown.map((p) => ({ date: p.date, value: Math.round(p.value * 10) / 10 }))}
            format={fmt}
            tickFormat={(n) => formatMetricTick(def.kind, n)}
            reversed={def.lowerIsBetter}
          />
        ) : (
          <p className="px-3 py-8 text-center text-sm text-neutral-400">
            {points.length >= 2
              ? 'Menos de 2 sesiones en este periodo. Elige un rango más amplio.'
              : 'Necesitas al menos 2 sesiones para ver la gráfica.'}
          </p>
        )}
        <div className="px-2 pt-2">
          <Segmented value={range} onChange={setRange} options={RANGES} />
        </div>
      </Card>

      <div>
        <SectionTitle>Sesiones</SectionTitle>
        <ul className="divide-y divide-line panel">
          {[...shown].reverse().map((p) => (
            <li key={p.workoutId}>
              <Link
                to={`/historial/${p.workoutId}`}
                className="flex min-h-11 items-center justify-between gap-2 px-4 py-2 active:bg-surface-2"
              >
                <span>{formatDate(p.date)}</span>
                <span className="tabular-nums text-neutral-300">{fmt(p.value)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import {
  monthRanges,
  periodSummary,
  trainingCalendar,
  volumePerWeek,
  weekStreak,
  workoutsPerWeek,
  type PeriodSummary,
} from '../lib/stats';
import { formatDuration, formatNumber, formatVolume, plural } from '../lib/format';
import { useNow } from '../hooks/useNow';
import TrainingCalendar from './TrainingCalendar';
import WeeklyBarChart from './WeeklyBarChart';
import { Card, EmptyState, SectionTitle } from './ui';

const monthName = new Intl.DateTimeFormat('es-ES', { month: 'long' });
const compactKg = new Intl.NumberFormat('es-ES', { notation: 'compact', maximumFractionDigits: 1 });

/** "+2", "−1 500", "=" compared with the previous month. */
function Delta({
  now,
  before,
  format,
}: {
  now: number;
  before: number;
  format: (n: number) => string;
}) {
  const diff = now - before;
  if (before === 0 && now === 0) return null;
  const text = diff === 0 ? '= igual' : `${diff > 0 ? '▲' : '▼'} ${format(Math.abs(diff))}`;
  return (
    <p className={`label mt-1 ${diff > 0 ? 'text-neutral-300' : 'text-neutral-600'}`}>
      {text} <span className="text-neutral-600">vs mes ant.</span>
    </p>
  );
}

function Tile({
  label,
  value,
  children,
}: {
  label: string;
  value: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="bg-surface p-3">
      <p className="label text-neutral-500">{label}</p>
      <p className="font-display mt-2 text-[2.1rem]">{value}</p>
      {children}
    </div>
  );
}

function MonthTiles({
  current,
  previous,
  month,
}: {
  current: PeriodSummary;
  previous: PeriodSummary;
  month: string;
}) {
  return (
    <div>
      <SectionTitle>Este mes ({month})</SectionTitle>
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-md border border-line bg-line">
        <Tile label="Entrenos" value={String(current.workouts)}>
          <Delta now={current.workouts} before={previous.workouts} format={String} />
        </Tile>
        <Tile label="Series" value={String(current.sets)}>
          <Delta now={current.sets} before={previous.sets} format={String} />
        </Tile>
        <Tile label="Volumen" value={formatVolume(current.volume)}>
          <Delta
            now={current.volume}
            before={previous.volume}
            format={(n) => `${compactKg.format(n)} kg`}
          />
        </Tile>
        <Tile
          label="Duración media"
          value={current.avgDurationMs === null ? '—' : formatDuration(current.avgDurationMs)}
        />
      </div>
    </div>
  );
}

export default function SummaryProgress() {
  const now = useNow(60 * 60_000);
  const data = useLiveQuery(async () => {
    const [workouts, sets] = await Promise.all([db.workouts.toArray(), db.sets.toArray()]);
    return { workouts, sets };
  }, []);
  if (!data) return null;
  const { workouts, sets } = data;
  if (sets.length === 0) {
    return <EmptyState>Registra algún entreno para ver tu resumen aquí.</EmptyState>;
  }

  const { current, previous } = monthRanges(now);
  const streak = weekStreak(workouts, sets, now);
  const perWeek = workoutsPerWeek(workouts, sets, now, 12);
  const avgPerWeek = perWeek.slice(0, -1).reduce((s, w) => s + w.value, 0) / (perWeek.length - 1);

  return (
    <div className="flex flex-col gap-5">
      <MonthTiles
        month={monthName.format(now)}
        current={periodSummary(workouts, sets, current[0], current[1])}
        previous={periodSummary(workouts, sets, previous[0], previous[1])}
      />

      <Card className="flex items-center gap-4 border-accent bg-accent text-ink">
        <p className="font-display text-[4.5rem]">{streak}</p>
        <div>
          <p className="font-cond text-lg leading-tight font-bold uppercase">
            {streak === 1 ? 'semana seguida' : 'semanas seguidas'} entrenando
          </p>
          <p className="mt-1 text-sm text-neutral-600">
            Media de {formatNumber(avgPerWeek)} entrenos por semana (últimas 11 semanas)
          </p>
        </div>
      </Card>

      <div>
        <SectionTitle>Calendario</SectionTitle>
        <Card>
          <TrainingCalendar weeks={trainingCalendar(workouts, sets, now, 15)} />
        </Card>
      </div>

      <div>
        <SectionTitle>Entrenos por semana</SectionTitle>
        <Card className="px-1 pb-2">
          <WeeklyBarChart
            label="Entrenos por semana, últimas 12 semanas"
            data={perWeek}
            format={(v) => plural(v, 'entreno')}
            height={180}
          />
        </Card>
      </div>

      <div>
        <SectionTitle>Volumen por semana</SectionTitle>
        <Card className="px-1 pb-2">
          <WeeklyBarChart
            label="Volumen por semana (reps × kg), últimas 12 semanas"
            data={volumePerWeek(workouts, sets, now, 12)}
            format={formatVolume}
            formatAxis={(v) => compactKg.format(v)}
            axisWidth={52}
          />
        </Card>
        <p className="mt-2 text-sm text-neutral-500">
          La barra más oscura es la semana actual, que aún no ha terminado.
        </p>
      </div>
    </div>
  );
}

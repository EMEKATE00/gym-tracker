import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatDate, formatNumber, formatShortDate } from '../lib/format';

export interface ChartPoint {
  date: number;
  value: number;
}

const ACCENT = '#c6f432';
const AXIS = '#a3a3a3';
const GRID = '#232323';

interface TooltipProps {
  active?: boolean;
  payload?: readonly { payload?: unknown }[];
  format: (n: number) => string;
}

function ChartTooltip({ active, payload, format }: TooltipProps) {
  const point = payload?.[0]?.payload as ChartPoint | undefined;
  if (!active || !point) return null;
  return (
    <div className="rounded-sm border border-line-strong bg-ink px-3 py-2 text-sm">
      <p className="text-neutral-400">{formatDate(point.date)}</p>
      <p className="font-semibold text-white tabular-nums">{format(point.value)}</p>
    </div>
  );
}

/** Single-series line chart over time. One series → no legend; the title names it. */
export default function ProgressChart({
  data,
  unit,
  label,
  format,
  tickFormat,
  reversed = false,
}: {
  data: ChartPoint[];
  /** Used by the default formatters: "82,5 kg". */
  unit?: string;
  label: string;
  /** Tooltip value; defaults to number + unit. */
  format?: (n: number) => string;
  /** Y-axis ticks; defaults to the plain number. */
  tickFormat?: (n: number) => string;
  /** Lower values drawn higher (e.g. pace, where lower is better). */
  reversed?: boolean;
}) {
  const fmt = format ?? ((n: number) => `${formatNumber(n)}${unit ? ` ${unit}` : ''}`);
  return (
    <figure aria-label={label} className="h-60 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
          <CartesianGrid stroke={GRID} vertical={false} />
          <XAxis
            dataKey="date"
            type="number"
            scale="time"
            domain={['dataMin', 'dataMax']}
            tickFormatter={(v: number) => formatShortDate(v)}
            stroke={AXIS}
            tick={{ fontSize: 10, fontFamily: 'Plex Mono, monospace' }}
            tickLine={false}
            axisLine={{ stroke: GRID }}
            minTickGap={24}
          />
          <YAxis
            stroke={AXIS}
            tick={{ fontSize: 10, fontFamily: 'Plex Mono, monospace' }}
            tickLine={false}
            axisLine={false}
            width={48}
            reversed={reversed}
            domain={[
              (min: number) => Math.floor(min * 0.95),
              (max: number) => Math.ceil(max * 1.05),
            ]}
            allowDecimals={false}
            tickFormatter={(v: number) => (tickFormat ?? formatNumber)(v)}
          />
          <Tooltip
            content={({ active, payload }) => (
              <ChartTooltip active={active} payload={payload} format={fmt} />
            )}
            cursor={{ stroke: AXIS, strokeDasharray: '3 3' }}
          />
          <Line
            type="monotone"
            dataKey="value"
            stroke={ACCENT}
            strokeWidth={2}
            dot={{ r: 4, fill: ACCENT, stroke: '#111111', strokeWidth: 2 }}
            activeDot={{ r: 6, fill: ACCENT, stroke: '#111111', strokeWidth: 2 }}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </figure>
  );
}

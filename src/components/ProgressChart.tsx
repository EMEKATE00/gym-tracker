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

const ACCENT = '#a3e635';
const AXIS = '#a3a3a3';
const GRID = '#2a2a2a';

interface TooltipProps {
  active?: boolean;
  payload?: readonly { payload?: unknown }[];
  unit: string;
}

function ChartTooltip({ active, payload, unit }: TooltipProps) {
  const point = payload?.[0]?.payload as ChartPoint | undefined;
  if (!active || !point) return null;
  return (
    <div className="rounded-lg border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm shadow-lg">
      <p className="text-neutral-400">{formatDate(point.date)}</p>
      <p className="font-semibold text-white tabular-nums">
        {formatNumber(point.value)} {unit}
      </p>
    </div>
  );
}

/** Single-series line chart over time. One series → no legend; the title names it. */
export default function ProgressChart({
  data,
  unit,
  label,
}: {
  data: ChartPoint[];
  unit: string;
  label: string;
}) {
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
            tick={{ fontSize: 12 }}
            tickLine={false}
            axisLine={{ stroke: GRID }}
            minTickGap={24}
          />
          <YAxis
            stroke={AXIS}
            tick={{ fontSize: 12 }}
            tickLine={false}
            axisLine={false}
            width={44}
            domain={[
              (min: number) => Math.floor(min * 0.95),
              (max: number) => Math.ceil(max * 1.05),
            ]}
            allowDecimals={false}
            tickFormatter={(v: number) => formatNumber(v)}
          />
          <Tooltip
            content={({ active, payload }) => (
              <ChartTooltip active={active} payload={payload} unit={unit} />
            )}
            cursor={{ stroke: AXIS, strokeDasharray: '3 3' }}
          />
          <Line
            type="monotone"
            dataKey="value"
            stroke={ACCENT}
            strokeWidth={2}
            dot={{ r: 4, fill: ACCENT, stroke: '#171717', strokeWidth: 2 }}
            activeDot={{ r: 6, fill: ACCENT, stroke: '#171717', strokeWidth: 2 }}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </figure>
  );
}

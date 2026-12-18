import {
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceArea,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { WeekValue } from '../lib/stats';
import { formatShortDate } from '../lib/format';

const BAR = '#d4d4d4';
const BAR_CURRENT = '#8a8a8a';
const AXIS = '#a3a3a3';
const GRID = '#2a2a2a';

interface Props {
  data: WeekValue[];
  /** Formats a value for the tooltip and axis, e.g. "12 series". */
  format: (v: number) => string;
  formatAxis?: (v: number) => string;
  label: string;
  /** Optional recommended range drawn as a band behind the bars. */
  band?: [number, number];
  height?: number;
  /** Room for the Y axis labels. */
  axisWidth?: number;
}

function TooltipBox({
  active,
  payload,
  format,
}: {
  active?: boolean;
  payload?: readonly { payload?: unknown }[];
  format: (v: number) => string;
}) {
  const p = payload?.[0]?.payload as WeekValue | undefined;
  if (!active || !p) return null;
  return (
    <div className="rounded-lg border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm shadow-lg">
      <p className="text-neutral-400">Semana del {formatShortDate(p.weekStart)}</p>
      <p className="font-semibold text-white tabular-nums">{format(p.value)}</p>
    </div>
  );
}

/** One bar per week. The current (unfinished) week is drawn darker. */
export default function WeeklyBarChart({
  data,
  format,
  formatAxis,
  label,
  band,
  height = 200,
  axisWidth = 40,
}: Props) {
  const currentWeek = data.at(-1)?.weekStart;
  const empty = data.every((d) => d.value === 0) && !band;
  return (
    <figure aria-label={label} style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          margin={{ top: 8, right: 8, bottom: 0, left: 0 }}
          barCategoryGap="20%"
        >
          <CartesianGrid stroke={GRID} vertical={false} />
          {band && (
            <ReferenceArea
              y1={band[0]}
              y2={band[1]}
              fill="#ffffff"
              fillOpacity={0.06}
              stroke="none"
              ifOverflow="extendDomain"
            />
          )}
          <XAxis
            dataKey="weekStart"
            tickFormatter={(v: number) => formatShortDate(v)}
            stroke={AXIS}
            tick={{ fontSize: 11 }}
            tickLine={false}
            axisLine={{ stroke: GRID }}
            interval="preserveStartEnd"
            minTickGap={16}
          />
          <YAxis
            stroke={AXIS}
            tick={{ fontSize: 11 }}
            tickLine={false}
            axisLine={false}
            width={axisWidth}
            allowDecimals={false}
            // 'auto' gives round ticks; the band extends the domain when needed.
            domain={empty ? [0, 1] : [0, 'auto']}
            tickFormatter={formatAxis}
          />
          <Tooltip
            cursor={{ fill: '#ffffff', fillOpacity: 0.05 }}
            content={({ active, payload }) => (
              <TooltipBox active={active} payload={payload} format={format} />
            )}
          />
          <Bar
            dataKey="value"
            radius={[4, 4, 0, 0]}
            isAnimationActive={false}
            shape={(props: {
              x?: number;
              y?: number;
              width?: number;
              height?: number;
              payload?: WeekValue;
            }) => {
              const { x = 0, y = 0, width = 0, height: h = 0, payload } = props;
              if (h <= 0) return <g />;
              const r = Math.min(4, width / 2, h);
              const fill = payload?.weekStart === currentWeek ? BAR_CURRENT : BAR;
              return (
                <path
                  d={`M${x},${y + h} V${y + r} Q${x},${y} ${x + r},${y} H${x + width - r} Q${x + width},${y} ${x + width},${y + r} V${y + h} Z`}
                  fill={fill}
                />
              );
            }}
          />
        </BarChart>
      </ResponsiveContainer>
    </figure>
  );
}

import { useState } from 'react';
import { calendarLevel, type CalendarDay } from '../lib/stats';
import { formatDate, plural } from '../lib/format';

const LEVELS = ['#262626', '#5a5a5a', '#8a8a8a', '#bdbdbd', '#f0f0f0'];
const DAY_LABELS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
const monthFmt = new Intl.DateTimeFormat('es-ES', { month: 'short' });

/** GitHub-style grid: one column per week, one row per weekday, shaded by sets. */
export default function TrainingCalendar({ weeks }: { weeks: CalendarDay[][] }) {
  const [selected, setSelected] = useState<CalendarDay | null>(null);

  return (
    <div>
      <div className="flex gap-1">
        <div className="flex flex-col gap-1 pt-5 text-[10px] text-neutral-500" aria-hidden="true">
          {DAY_LABELS.map((d) => (
            <span key={d} className="flex h-4 items-center">
              {d}
            </span>
          ))}
        </div>
        <div
          className="flex flex-1 justify-between gap-1 overflow-hidden"
          role="grid"
          aria-label="Calendario de entrenos"
        >
          {weeks.map((week, wi) => {
            const first = new Date(week[0]!.date);
            const showMonth = wi === 0 || first.getDate() <= 7;
            return (
              <div key={week[0]!.date} className="flex flex-col gap-1" role="row">
                <span
                  className="h-4 font-mono text-[10px] whitespace-nowrap text-neutral-500 uppercase"
                  aria-hidden="true"
                >
                  {showMonth ? monthFmt.format(first) : ''}
                </span>
                {week.map((day) => (
                  <button
                    key={day.date}
                    type="button"
                    role="gridcell"
                    disabled={!day.inRange}
                    onClick={() => setSelected(day)}
                    aria-label={`${formatDate(day.date)}: ${day.sets ? plural(day.sets, 'serie') : 'descanso'}`}
                    className={`size-4 rounded-xs ${day.inRange ? '' : 'opacity-0'} ${
                      selected?.date === day.date ? 'ring-2 ring-white' : ''
                    }`}
                    style={{ background: LEVELS[calendarLevel(day.sets)] }}
                  />
                ))}
              </div>
            );
          })}
        </div>
      </div>
      <div className="label mt-3 flex min-h-6 items-center justify-between text-neutral-500">
        <span aria-live="polite">
          {selected
            ? `${formatDate(selected.date)} · ${selected.sets ? plural(selected.sets, 'serie') : 'descanso'}`
            : 'Toca un día'}
        </span>
        <span className="flex items-center gap-1" aria-hidden="true">
          Menos
          {LEVELS.map((c) => (
            <span key={c} className="size-3 rounded-xs" style={{ background: c }} />
          ))}
          Más
        </span>
      </div>
    </div>
  );
}

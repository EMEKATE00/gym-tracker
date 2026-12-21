import { useState } from 'react';
import Modal from '../Modal';
import { Button, inputClass, Segmented } from '../ui';
import { repo } from '../../db/repo';
import {
  EVENT_CATEGORIES,
  REPEATS,
  type CalendarEvent,
  type EventCategory,
  type Repeat,
} from '../../db/types';
import { CATEGORY_META, REPEAT_LABELS } from '../../lib/calendar';

type Kind = 'event' | 'task';

/** Create (no `event`) or edit an event, task or note. */
export default function EventEditor({
  event,
  day,
  defaultCategory = 'personal',
  task = false,
  onClose,
}: {
  event?: CalendarEvent;
  /** Date for a new item. */
  day: string;
  defaultCategory?: EventCategory;
  /** New items start as a task. */
  task?: boolean;
  onClose: () => void;
}) {
  const [title, setTitle] = useState(event?.title ?? '');
  const [kind, setKind] = useState<Kind>((event ? event.task : task) ? 'task' : 'event');
  const [category, setCategory] = useState<EventCategory>(event?.category ?? defaultCategory);
  const [date, setDate] = useState(event?.date ?? day);
  const [allDay, setAllDay] = useState(!event?.time);
  const [time, setTime] = useState(event?.time ?? '09:00');
  const [endTime, setEndTime] = useState(event?.endTime ?? '');
  const [repeat, setRepeat] = useState<Repeat>(event?.repeat ?? 'none');
  const [notes, setNotes] = useState(event?.notes ?? '');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const canSave = title.trim() !== '' && /^\d{4}-\d{2}-\d{2}$/.test(date);

  async function save() {
    if (!canSave) return;
    const data = {
      title,
      date,
      category,
      task: kind === 'task',
      doneDates: event?.doneDates,
      repeat,
      notes,
      ...(allDay ? {} : { time, endTime }),
    };
    if (event) await repo.updateEvent(event.id, data);
    else await repo.addEvent(data);
    onClose();
  }

  async function remove() {
    if (!event) return;
    await repo.deleteEvent(event.id);
    onClose();
  }

  return (
    <Modal title={event ? 'Editar' : 'Nuevo'} onClose={onClose}>
      <form
        className="flex flex-col gap-5"
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        <Segmented
          value={kind}
          onChange={setKind}
          options={[
            { value: 'event', label: 'Evento o nota' },
            { value: 'task', label: 'Tarea' },
          ]}
        />

        <label className="flex flex-col gap-1.5">
          <span className="label text-neutral-500">Título</span>
          <input
            className={inputClass}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={kind === 'task' ? 'Comprar avena y huevos' : 'Pierna con Álex'}
            autoFocus={!event}
            enterKeyHint="done"
          />
        </label>

        <fieldset className="flex flex-col gap-1.5">
          <legend className="label mb-1.5 text-neutral-500">Categoría</legend>
          <div className="flex flex-wrap gap-2">
            {EVENT_CATEGORIES.map((c) => {
              const { label, color } = CATEGORY_META[c];
              const on = c === category;
              return (
                <button
                  key={c}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setCategory(c)}
                  className={`label flex min-h-10 items-center gap-2 rounded-sm border px-3 transition-colors ${
                    on ? 'text-white' : 'border-line-strong text-neutral-400'
                  }`}
                  style={on ? { borderColor: color, background: `${color}26` } : undefined}
                >
                  <span className="size-2.5 rounded-full" style={{ background: color }} />
                  {label}
                </button>
              );
            })}
          </div>
        </fieldset>

        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1.5">
            <span className="label text-neutral-500">Día</span>
            <input
              type="date"
              className={inputClass}
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="label text-neutral-500">Repetir</span>
            <select
              className={inputClass}
              value={repeat}
              onChange={(e) => setRepeat(e.target.value as Repeat)}
            >
              {REPEATS.map((r) => (
                <option key={r} value={r}>
                  {REPEAT_LABELS[r]}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex flex-col gap-3">
          <label className="flex min-h-11 items-center justify-between gap-3">
            <span className="font-medium">Todo el día</span>
            <input
              type="checkbox"
              className="size-6 accent-(--color-accent)"
              checked={allDay}
              onChange={(e) => setAllDay(e.target.checked)}
            />
          </label>
          {!allDay && (
            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1.5">
                <span className="label text-neutral-500">Desde</span>
                <input
                  type="time"
                  className={inputClass}
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="label text-neutral-500">Hasta (opcional)</span>
                <input
                  type="time"
                  className={inputClass}
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                />
              </label>
            </div>
          )}
        </div>

        <label className="flex flex-col gap-1.5">
          <span className="label text-neutral-500">Notas</span>
          <textarea
            className={`${inputClass} min-h-24 py-2`}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Lista de la compra, ideas, detalles…"
          />
        </label>

        <Button type="submit" variant="primary" disabled={!canSave}>
          Guardar
        </Button>
        {event &&
          (confirmDelete ? (
            <Button variant="danger" onClick={() => void remove()}>
              {event.repeat && event.repeat !== 'none'
                ? 'Sí, borrar todas las repeticiones'
                : 'Sí, borrar'}
            </Button>
          ) : (
            <Button variant="ghost" onClick={() => setConfirmDelete(true)}>
              Borrar
            </Button>
          ))}
      </form>
    </Modal>
  );
}

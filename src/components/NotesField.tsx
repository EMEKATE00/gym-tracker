import { useState } from 'react';
import { inputClass } from './ui';

/** Textarea that saves on blur, so typing does not hit the database on every key. */
export default function NotesField({
  value,
  onSave,
}: {
  value: string;
  onSave: (v: string) => void;
}) {
  const [text, setText] = useState(value);
  return (
    <label className="block">
      <span className="label mb-1.5 block text-neutral-500">Notas</span>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        onBlur={() => text !== value && onSave(text)}
        rows={2}
        placeholder="Cómo te has sentido, molestias…"
        className={`${inputClass} py-2`}
      />
    </label>
  );
}

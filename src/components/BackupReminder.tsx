import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { useLastExport } from '../hooks/useLastExport';
import { useNow } from '../hooks/useNow';
import { shouldRemindBackup, BACKUP_REMINDER_DAYS } from '../lib/reminder';

export default function BackupReminder() {
  const lastExport = useLastExport();
  const now = useNow(60 * 60_000);
  const firstWorkout = useLiveQuery(() => db.workouts.orderBy('date').first(), []);
  if (!shouldRemindBackup(lastExport, firstWorkout?.date ?? null, now)) return null;

  return (
    <Link
      to="/ajustes"
      className="mb-4 block rounded-xl border border-neutral-600 bg-neutral-800/60 px-4 py-3 text-sm text-neutral-200"
    >
      Hace más de {BACKUP_REMINDER_DAYS} días que no exportas una copia de seguridad.{' '}
      <span className="font-semibold underline">Exportar ahora</span>
    </Link>
  );
}

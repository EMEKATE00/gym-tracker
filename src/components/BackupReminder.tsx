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
      className="mb-6 block border-l-2 border-white bg-surface py-3 pr-4 pl-4 text-sm text-neutral-300"
    >
      Hace más de {BACKUP_REMINDER_DAYS} días que no exportas una copia de seguridad.{' '}
      <span className="label mt-1.5 block text-white underline underline-offset-4">
        Exportar ahora
      </span>
    </Link>
  );
}

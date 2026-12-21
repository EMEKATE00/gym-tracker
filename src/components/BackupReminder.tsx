import { Link } from 'react-router-dom';
import { useBackupDue } from '../hooks/useBackupDue';
import { BACKUP_REMINDER_DAYS } from '../lib/reminder';

export default function BackupReminder() {
  if (!useBackupDue()) return null;
  return (
    <Link
      to="/ajustes"
      className="mb-6 block border-l-2 border-accent bg-surface py-3 pr-4 pl-4 text-sm text-neutral-300"
    >
      Hace más de {BACKUP_REMINDER_DAYS} días que no exportas una copia de seguridad.{' '}
      <span className="label mt-1.5 block text-white underline underline-offset-4">
        Exportar ahora
      </span>
    </Link>
  );
}

import { useState } from 'react';
import { exportBackup } from '../db/backupFile';
import { useBackupDue } from '../hooks/useBackupDue';
import { useLastExport } from '../hooks/useLastExport';
import { useNow } from '../hooks/useNow';
import { plural } from '../lib/format';
import { Button } from './ui';

const DAY_MS = 86_400_000;

/** "Time for a backup", with a button that exports it right away. */
export default function BackupReminder() {
  const due = useBackupDue();
  const last = useLastExport();
  const now = useNow(60 * 60_000);
  const [busy, setBusy] = useState(false);
  if (!due) return null;
  const days = last === null ? null : Math.floor((now - last) / DAY_MS);
  return (
    <section
      aria-label="Copia de seguridad"
      className="mb-6 rounded-md border border-accent/50 bg-surface px-4 py-3"
    >
      <p className="font-medium">Toca hacer copia de seguridad</p>
      <p className="mt-1 text-sm text-neutral-400">
        {days === null
          ? 'Aún no has guardado ninguna. '
          : `La última es de hace ${plural(days, 'día', 'días')}. `}
        Tus datos solo están en este iPhone: guárdala en Archivos o iCloud Drive.
      </p>
      <Button
        variant="primary"
        className="mt-3 w-full"
        disabled={busy}
        onClick={() => {
          setBusy(true);
          void exportBackup().finally(() => setBusy(false));
        }}
      >
        Guardar copia ahora
      </Button>
    </section>
  );
}

import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { shouldRemindBackup } from '../lib/reminder';
import { useLastExport } from './useLastExport';
import { useNow } from './useNow';

/** True when it is time to export a backup again. */
export function useBackupDue(): boolean {
  const lastExport = useLastExport();
  const now = useNow(60 * 60_000);
  const firstWorkout = useLiveQuery(() => db.workouts.orderBy('date').first(), []);
  return shouldRemindBackup(lastExport, firstWorkout?.date ?? null, now);
}

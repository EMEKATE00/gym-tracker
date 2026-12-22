import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { dayStart } from '../lib/days';
import { shouldRemindBackup } from '../lib/reminder';
import { useLastExport } from './useLastExport';
import { useNow } from './useNow';

/** When the first thing of any kind was logged (null if nothing yet). */
async function firstDataAt(): Promise<number | null> {
  const [workout, weight, food, tx, journal, events] = await Promise.all([
    db.workouts.orderBy('date').first(),
    db.bodyLogs.orderBy('date').first(),
    db.mealEntries.orderBy('createdAt').first(),
    db.transactions.orderBy('day').first(),
    db.journal.orderBy('day').first(),
    db.events.toArray(),
  ]);
  const times = [
    workout?.date,
    weight?.date,
    food?.createdAt,
    tx && dayStart(tx.day),
    journal && dayStart(journal.day),
    ...events.map((e) => e.createdAt),
  ].filter((t): t is number => t !== undefined);
  return times.length > 0 ? Math.min(...times) : null;
}

/** True when it is time to export a backup again. */
export function useBackupDue(): boolean {
  const lastExport = useLastExport();
  const now = useNow(60 * 60_000);
  const first = useLiveQuery(async () => ({ at: await firstDataAt() }), []);
  return shouldRemindBackup(lastExport, first?.at ?? null, now);
}

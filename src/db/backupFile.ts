import { toDateInputValue } from '../lib/format';
import { saveFile, setLastExportAt } from '../lib/storage';
import { repo } from './repo';

/**
 * Exports every table as a JSON file (the iOS share sheet: "Guardar en Archivos" / iCloud Drive).
 * Returns false if the user cancelled.
 */
export async function exportBackup(): Promise<boolean> {
  const data = await repo.exportAll();
  const ok = await saveFile(
    `gym-tracker-${toDateInputValue(data.exportedAt)}.json`,
    JSON.stringify(data, null, 2),
    'application/json',
  );
  if (ok) setLastExportAt(data.exportedAt);
  return ok;
}

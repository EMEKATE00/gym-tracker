export const BACKUP_REMINDER_DAYS = 14;
const DAY_MS = 86_400_000;

/**
 * Whether to nudge the user to export a backup: only if there is data to lose
 * and the last export (or the first workout, if never exported) is older than
 * `days` days.
 */
export function shouldRemindBackup(
  lastExportAt: number | null,
  firstDataAt: number | null,
  now: number,
  days = BACKUP_REMINDER_DAYS,
): boolean {
  if (firstDataAt === null) return false;
  const reference = lastExportAt ?? firstDataAt;
  return now - reference > days * DAY_MS;
}

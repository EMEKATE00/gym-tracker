import { describe, expect, it } from 'vitest';
import { shouldRemindBackup } from './reminder';

const DAY = 86_400_000;
const now = 100 * DAY;

describe('shouldRemindBackup', () => {
  it('does not remind without data', () => {
    expect(shouldRemindBackup(null, null, now)).toBe(false);
  });
  it('reminds a week after the first data if never exported', () => {
    expect(shouldRemindBackup(null, now - 6 * DAY, now)).toBe(false);
    expect(shouldRemindBackup(null, now - 8 * DAY, now)).toBe(true);
  });
  it('reminds a week after the last export', () => {
    expect(shouldRemindBackup(now - 6 * DAY, now - 90 * DAY, now)).toBe(false);
    expect(shouldRemindBackup(now - 8 * DAY, now - 90 * DAY, now)).toBe(true);
  });
});

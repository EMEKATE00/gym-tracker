import { describe, expect, it } from 'vitest';
import { shouldRemindBackup } from './reminder';

const DAY = 86_400_000;
const now = 100 * DAY;

describe('shouldRemindBackup', () => {
  it('does not remind without data', () => {
    expect(shouldRemindBackup(null, null, now)).toBe(false);
  });
  it('reminds 14 days after the first workout if never exported', () => {
    expect(shouldRemindBackup(null, now - 10 * DAY, now)).toBe(false);
    expect(shouldRemindBackup(null, now - 15 * DAY, now)).toBe(true);
  });
  it('reminds 14 days after the last export', () => {
    expect(shouldRemindBackup(now - 13 * DAY, now - 90 * DAY, now)).toBe(false);
    expect(shouldRemindBackup(now - 15 * DAY, now - 90 * DAY, now)).toBe(true);
  });
});

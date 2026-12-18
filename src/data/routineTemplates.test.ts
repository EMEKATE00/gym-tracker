import { describe, expect, it } from 'vitest';
import { ROUTINE_TEMPLATES } from './routineTemplates';
import { SEED } from '../db/seed';

describe('routine templates', () => {
  const seedNames = new Set(SEED.map((s) => s.name));

  it.each(ROUTINE_TEMPLATES.map((t) => [t.name, t] as const))('%s is valid', (_, t) => {
    expect(t.days.length).toBeGreaterThan(0);
    for (const day of t.days) {
      expect(day.exercises.length).toBeGreaterThan(0);
      const names = day.exercises.map(([name]) => name);
      expect(new Set(names).size).toBe(names.length);
      for (const [name, sets, min, max] of day.exercises) {
        expect(seedNames, `"${name}" is not a seed exercise`).toContain(name);
        expect(sets).toBeGreaterThan(0);
        expect(min).toBeLessThanOrEqual(max);
      }
    }
  });

  it('has unique keys', () => {
    const keys = ROUTINE_TEMPLATES.map((t) => t.key);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('seed names are unique', () => {
    expect(seedNames.size).toBe(SEED.length);
  });
});

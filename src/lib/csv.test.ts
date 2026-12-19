import { describe, expect, it } from 'vitest';
import { csvCell, setsToCsv } from './csv';

describe('csvCell', () => {
  it('quotes values with commas, quotes or newlines', () => {
    expect(csvCell('Press banca')).toBe('Press banca');
    expect(csvCell('a,b')).toBe('"a,b"');
    expect(csvCell('say "hi"')).toBe('"say ""hi"""');
    expect(csvCell(undefined)).toBe('');
  });
});

describe('setsToCsv', () => {
  it('writes one row per set with set numbers per exercise', () => {
    const csv = setsToCsv(
      [
        {
          id: 1,
          name: 'Press banca',
          muscleGroup: 'Pecho',
          primaryMuscles: ['pecho'],
          secondaryMuscles: [],
          isCustom: false,
          createdAt: 0,
        },
      ],
      [{ id: 7, date: new Date(2026, 0, 2, 10, 0).getTime() }],
      [
        { id: 2, workoutId: 7, exerciseId: 1, order: 1, reps: 5, weightKg: 90, rpe: 9 },
        { id: 1, workoutId: 7, exerciseId: 1, order: 0, reps: 10, weightKg: 60 },
      ],
    );
    const lines = csv.trim().split('\n');
    expect(lines).toHaveLength(3);
    expect(lines[1]).toBe('2026-01-02 10:00,7,Press banca,Pecho,1,10,60,,80,600,,');
    expect(lines[2]).toBe('2026-01-02 10:00,7,Press banca,Pecho,2,5,90,9,105,450,,');
  });
});

import { describe, expect, it } from 'vitest';
import { recipesWithMacros } from '../data/recipes';
import { buildSearchItems, searchAll, type SearchSources } from './search';

const src: SearchSources = {
  recipes: recipesWithMacros().slice(0, 40),
  exercises: [
    {
      id: 1,
      name: 'Press banca',
      muscleGroup: 'Pecho',
      primaryMuscles: [],
      secondaryMuscles: [],
      isCustom: false,
      createdAt: 0,
    },
    {
      id: 2,
      name: 'Press militar',
      muscleGroup: 'Hombros',
      primaryMuscles: [],
      secondaryMuscles: [],
      isCustom: false,
      createdAt: 0,
    },
  ],
  routines: [
    {
      id: 3,
      name: 'Torso / Pierna',
      days: [{ name: 'Torso A', exercises: [] }],
      createdAt: 0,
    } as never,
  ],
  foods: [],
  events: [
    { id: 4, title: 'Comprar avena', date: '2026-12-21', category: 'compras', createdAt: 0 },
    {
      id: 5,
      title: 'Médico',
      date: '2026-12-22',
      time: '09:30',
      category: 'personal',
      notes: 'Llevar análisis',
      createdAt: 0,
    },
  ],
  transactions: [
    {
      id: 6,
      day: '2026-12-20',
      kind: 'expense',
      cents: 315,
      category: 'comida',
      note: 'Menú del día',
      createdAt: 0,
    },
    { id: 7, day: '2026-12-21', kind: 'expense', cents: 1400, category: 'super', createdAt: 0 },
  ],
  workouts: [
    {
      id: 8,
      date: new Date('2026-12-18T18:00').getTime(),
      finishedAt: 1,
      title: 'Torso A',
      notes: 'Hombro molesto',
    },
    { id: 9, date: 1, title: 'En curso' },
  ],
  journal: [{ day: '2026-12-19', note: 'Dormí fatal, mucho estrés', updatedAt: 0 }],
  trained: new Set([1]),
};
const items = buildSearchItems(src);
const find = (q: string) => searchAll(items, q);

describe('searchAll', () => {
  it('needs two characters and ignores accents and case', () => {
    expect(find('p')).toEqual([]);
    expect(find('MEDICO')[0]!.items[0]!.title).toBe('Médico');
  });

  it('finds things by their notes and links to the right place', () => {
    const r = find('analisis');
    expect(r[0]!.group).toBe('agenda');
    expect(r[0]!.items[0]!.to).toBe('/calendario?dia=2026-12-22');
    expect(find('hombro molesto')[0]!.items[0]!.to).toBe('/historial/8');
    expect(find('estres')[0]!.items[0]!.to).toBe('/calendario/bienestar?dia=2026-12-19');
  });

  it('searches expenses by note or category, and skips unfinished workouts', () => {
    expect(find('super')[0]!.items.map((i) => i.to)).toContain('/calendario/gastos?dia=2026-12-21');
    expect(find('menu')[0]!.items[0]!.detail).toContain('−3,15');
    expect(find('en curso')).toEqual([]);
  });

  it('ranks titles that start with the query first and groups results', () => {
    const r = find('press');
    expect(r[0]!.group).toBe('ejercicios');
    expect(r[0]!.items.map((i) => i.title)).toEqual(['Press banca', 'Press militar']);
    expect(r[0]!.items[0]!.to).toBe('/progreso?tab=exercise&ex=1');
    expect(r[0]!.items[1]!.to).toBe('/ajustes/ejercicios'); // never trained
    const torso = find('torso');
    expect(torso.map((g) => g.group).sort()).toEqual(['entrenos', 'rutinas']);
  });

  it('finds recipes by ingredient and caps each group', () => {
    const r = find('avena');
    const recetas = r.find((g) => g.group === 'recetas')!;
    expect(recetas.items.length).toBeLessThanOrEqual(5);
    expect(recetas.total).toBeGreaterThanOrEqual(recetas.items.length);
    expect(r.find((g) => g.group === 'agenda')!.items[0]!.title).toBe('Comprar avena');
  });
});

import type {
  CalendarEvent,
  Exercise,
  Food,
  JournalEntry,
  Routine,
  Transaction,
  Workout,
} from '../db/types';
import type { RecipeCard } from '../data/recipes';
import { dayKey, matchesQuery, normalize } from './days';
import { formatInt, formatShortDate } from './format';
import { categoryLabel, formatEuros } from './money';
import { CATEGORY_META } from './calendar';

export const SEARCH_GROUPS = [
  'recetas',
  'ejercicios',
  'rutinas',
  'alimentos',
  'agenda',
  'gastos',
  'entrenos',
  'diario',
] as const;
export type SearchGroup = (typeof SEARCH_GROUPS)[number];

export const GROUP_LABELS: Record<SearchGroup, string> = {
  recetas: 'Recetas',
  ejercicios: 'Ejercicios',
  rutinas: 'Rutinas',
  alimentos: 'Alimentos',
  agenda: 'Agenda',
  gastos: 'Gastos',
  entrenos: 'Entrenos',
  diario: 'Diario de bienestar',
};

export interface SearchItem {
  group: SearchGroup;
  key: string;
  title: string;
  detail: string;
  to: string;
  /** Extra searchable text (notes, tags, ingredients). */
  text: string;
  /** Newer first within the same relevance (dates as "YYYY-MM-DD" or timestamps). */
  recency?: number | string;
}

export interface SearchSources {
  recipes: readonly RecipeCard[];
  exercises: readonly Exercise[];
  routines: readonly Routine[];
  foods: readonly Food[];
  events: readonly CalendarEvent[];
  transactions: readonly Transaction[];
  workouts: readonly Workout[];
  journal: readonly JournalEntry[];
  /** Exercises with logged sets (they open their progress; the rest, the exercise list). */
  trained?: ReadonlySet<number>;
}

/** Everything searchable, as uniform items with a link. */
export function buildSearchItems(src: SearchSources): SearchItem[] {
  const items: SearchItem[] = [];
  for (const r of src.recipes) {
    items.push({
      group: 'recetas',
      key: `r${r.key}`,
      title: r.name,
      detail: `${formatInt(r.perServing.kcal)} kcal · ${r.minutes} min`,
      to: `/dieta/recetas/${r.key}`,
      text: [...r.tags, ...r.ingredients.map(([name]) => name)].join(' '),
    });
  }
  for (const e of src.exercises) {
    items.push({
      group: 'ejercicios',
      key: `x${e.id}`,
      title: e.name,
      detail: src.trained?.has(e.id) ? `${e.muscleGroup} · ver progreso` : e.muscleGroup,
      to: src.trained?.has(e.id) ? `/progreso?tab=exercise&ex=${e.id}` : '/ajustes/ejercicios',
      text: e.muscleGroup,
    });
  }
  for (const r of src.routines) {
    items.push({
      group: 'rutinas',
      key: `t${r.id}`,
      title: r.name,
      detail: r.days.map((d) => d.name).join(' · '),
      to: `/rutinas/${r.id}`,
      text: r.days.map((d) => d.name).join(' '),
    });
  }
  for (const f of src.foods) {
    items.push({
      group: 'alimentos',
      key: `f${f.id}`,
      title: f.name,
      detail: `${f.brand ? `${f.brand} · ` : ''}${formatInt(f.kcal)} kcal / 100 g`,
      to: '/dieta/alimentos',
      text: f.brand ?? '',
    });
  }
  for (const e of src.events) {
    items.push({
      group: 'agenda',
      key: `e${e.id}`,
      title: e.title,
      detail: `${CATEGORY_META[e.category].label} · ${formatShortDate(new Date(`${e.date}T12:00`).getTime())}${e.time ? ` · ${e.time}` : ''}`,
      to: `/calendario?dia=${e.date}`,
      text: e.notes ?? '',
      recency: e.date,
    });
  }
  for (const t of src.transactions) {
    const sign = t.kind === 'income' ? t.cents : -t.cents;
    items.push({
      group: 'gastos',
      key: `m${t.id}`,
      title: t.note ?? categoryLabel(t.kind, t.category),
      detail: `${formatEuros(sign, true)} · ${categoryLabel(t.kind, t.category)} · ${formatShortDate(new Date(`${t.day}T12:00`).getTime())}`,
      to: `/calendario/gastos?dia=${t.day}`,
      text: categoryLabel(t.kind, t.category),
      recency: t.day,
    });
  }
  for (const w of src.workouts) {
    if (w.finishedAt === undefined) continue;
    items.push({
      group: 'entrenos',
      key: `w${w.id}`,
      title: w.title ?? 'Entreno libre',
      detail: formatShortDate(w.date),
      to: `/historial/${w.id}`,
      text: w.notes ?? '',
      recency: dayKey(w.date),
    });
  }
  for (const j of src.journal) {
    if (!j.note) continue;
    items.push({
      group: 'diario',
      key: `j${j.day}`,
      title: j.note,
      detail: formatShortDate(new Date(`${j.day}T12:00`).getTime()),
      to: `/calendario/bienestar?dia=${j.day}`,
      text: '',
      recency: j.day,
    });
  }
  return items;
}

export interface SearchResultGroup {
  group: SearchGroup;
  label: string;
  total: number;
  items: SearchItem[];
}

/**
 * Items matching every word of the query (accents ignored), grouped. Within a group: titles that
 * start with the query first, then titles that contain it, then matches in the extra text;
 * newer first on ties.
 */
export function searchAll(
  items: readonly SearchItem[],
  query: string,
  perGroup = 5,
): SearchResultGroup[] {
  const q = normalize(query.trim());
  if (q.length < 2) return [];
  const scored: { item: SearchItem; score: number }[] = [];
  for (const item of items) {
    const title = normalize(item.title);
    const score = title.startsWith(q)
      ? 0
      : matchesQuery(item.title, q)
        ? 1
        : matchesQuery(`${item.title} ${item.detail} ${item.text}`, q)
          ? 2
          : -1;
    if (score >= 0) scored.push({ item, score });
  }
  const out: SearchResultGroup[] = [];
  for (const group of SEARCH_GROUPS) {
    const list = scored
      .filter((s) => s.item.group === group)
      .sort(
        (a, b) =>
          a.score - b.score ||
          String(b.item.recency ?? '').localeCompare(String(a.item.recency ?? '')) ||
          a.item.title.localeCompare(b.item.title, 'es'),
      );
    if (list.length) {
      out.push({
        group,
        label: GROUP_LABELS[group],
        total: list.length,
        items: list.slice(0, perGroup).map((s) => s.item),
      });
    }
  }
  // Groups with a title starting with the query come first.
  return out.sort(
    (a, b) =>
      Number(!normalize(a.items[0]!.title).startsWith(q)) -
      Number(!normalize(b.items[0]!.title).startsWith(q)),
  );
}

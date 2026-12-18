import type { Macros } from '../db/types';

/** A product from Open Food Facts with usable nutrition data (per 100 g). */
export interface OffProduct extends Macros {
  barcode: string;
  name: string;
  brand?: string;
  servingG?: number;
}

const FIELDS = 'code,product_name,product_name_es,brands,nutriments,serving_quantity';
const PRODUCT_URL = 'https://world.openfoodfacts.org/api/v2/product/';
const SEARCH_URL = 'https://search.openfoodfacts.org/search';

type Json = Record<string, unknown>;
const num = (v: unknown): number | undefined => {
  const n = typeof v === 'string' ? Number(v) : v;
  return typeof n === 'number' && Number.isFinite(n) && n >= 0 ? n : undefined;
};
const round1 = (n: number) => Math.round(n * 10) / 10;

/** "xx:Hacendado" → "Hacendado"; brands come as a string or a list. */
function cleanBrand(brands: unknown): string | undefined {
  const first = Array.isArray(brands)
    ? brands[0]
    : typeof brands === 'string'
      ? brands.split(',')[0]
      : undefined;
  if (typeof first !== 'string') return undefined;
  const b = first.replace(/^[a-z]{2}:/, '').trim();
  return b ? b.charAt(0).toLocaleUpperCase('es') + b.slice(1) : undefined;
}

/**
 * Normalises an Open Food Facts product. Returns null when the name or the
 * per-100 g energy is missing; missing macros count as 0. Energy in kJ only is
 * converted to kcal.
 */
export function parseOffProduct(p: unknown): OffProduct | null {
  if (typeof p !== 'object' || p === null) return null;
  const o = p as Json;
  const n = (o.nutriments ?? {}) as Json;
  const name = [o.product_name_es, o.product_name].find(
    (v): v is string => typeof v === 'string' && v.trim() !== '',
  );
  const barcode = typeof o.code === 'string' ? o.code : undefined;
  const kj = num(n['energy-kj_100g']) ?? num(n['energy_100g']);
  const kcal = num(n['energy-kcal_100g']) ?? (kj !== undefined ? kj / 4.184 : undefined);
  if (!name || !barcode || kcal === undefined) return null;
  const serving = num(o.serving_quantity);
  return {
    barcode,
    name: name.trim(),
    brand: cleanBrand(o.brands),
    kcal: Math.round(kcal),
    protein: round1(num(n.proteins_100g) ?? 0),
    carbs: round1(num(n.carbohydrates_100g) ?? 0),
    fat: round1(num(n.fat_100g) ?? 0),
    servingG: serving && serving > 0 && serving < 2000 ? serving : undefined,
  };
}

export class OffError extends Error {}

async function getJson(url: string, timeoutMs = 12_000): Promise<Json> {
  if (!navigator.onLine) throw new OffError('Sin conexión. Open Food Facts necesita internet.');
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: ctrl.signal });
    if (res.status === 404) return {};
    if (!res.ok)
      throw new OffError(`Open Food Facts no responde (${res.status}). Prueba más tarde.`);
    return (await res.json()) as Json;
  } catch (e) {
    if (e instanceof OffError) throw e;
    throw new OffError('No se pudo conectar con Open Food Facts.');
  } finally {
    clearTimeout(timer);
  }
}

/** Looks up a barcode. Null if the product is unknown or has no nutrition data. */
export async function fetchProduct(barcode: string): Promise<OffProduct | null> {
  const data = await getJson(`${PRODUCT_URL}${encodeURIComponent(barcode)}.json?fields=${FIELDS}`);
  return data.product ? parseOffProduct(data.product) : null;
}

/** Full-text search among products sold in Spain. */
export async function searchProducts(query: string): Promise<OffProduct[]> {
  const params = new URLSearchParams({
    q: `${query} countries:"en:spain"`,
    page_size: '25',
    langs: 'es',
    fields: FIELDS,
  });
  const data = await getJson(`${SEARCH_URL}?${params}`);
  const hits = Array.isArray(data.hits) ? data.hits : [];
  return hits.map(parseOffProduct).filter((p): p is OffProduct => p !== null);
}

import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

export type Section = 'entreno' | 'dieta';

const LAST_KEY = 'gym-tracker:section';
const PATH_KEY = (s: Section) => `gym-tracker:last-path:${s}`;

export const sectionOf = (path: string): Section | null =>
  path.startsWith('/dieta') ? 'dieta' : path.startsWith('/ajustes') ? null : 'entreno';

/**
 * Current section from the URL. Settings belong to both, so they keep the
 * section you came from. Also remembers the last screen of each section.
 */
export function useSection(): Section {
  const { pathname } = useLocation();
  const fromPath = sectionOf(pathname);
  useEffect(() => {
    if (!fromPath) return;
    sessionStorage.setItem(LAST_KEY, fromPath);
    sessionStorage.setItem(PATH_KEY(fromPath), pathname);
  }, [fromPath, pathname]);
  return fromPath ?? (sessionStorage.getItem(LAST_KEY) === 'dieta' ? 'dieta' : 'entreno');
}

/** Where the section switch takes you: the last screen you saw in that section. */
export const lastPathOf = (s: Section) =>
  sessionStorage.getItem(PATH_KEY(s)) ?? (s === 'dieta' ? '/dieta' : '/');

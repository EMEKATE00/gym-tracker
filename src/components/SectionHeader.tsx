import type { ReactNode } from 'react';
import { NavLink } from 'react-router-dom';

const SECTIONS = {
  entreno: {
    title: 'Entreno',
    tabs: [
      { to: '/rutinas', label: 'Rutinas' },
      { to: '/historial', label: 'Historial' },
    ],
  },
  dieta: {
    title: 'Dieta',
    tabs: [
      { to: '/dieta', label: 'Diario' },
      { to: '/dieta/recetas', label: 'Recetas' },
      { to: '/dieta/alimentos', label: 'Alimentos' },
      { to: '/dieta/objetivos', label: 'Objetivos' },
    ],
  },
  agenda: {
    title: 'Agenda',
    tabs: [
      { to: '/calendario', label: 'Calendario' },
      { to: '/calendario/gastos', label: 'Gastos' },
      { to: '/calendario/bienestar', label: 'Bienestar' },
    ],
  },
} as const;

type Section = keyof typeof SECTIONS;

/** Title of a bottom-bar place and the tabs of its screens. */
export default function SectionHeader({
  section,
  action,
}: {
  section: Section;
  action?: ReactNode;
}) {
  const { title } = SECTIONS[section];
  return (
    <header className="mt-3 mb-5">
      <div className="mb-3 flex items-end justify-between gap-3">
        <h1 className="font-display text-[3.25rem]">{title}</h1>
        {action && <div className="shrink-0 pb-1">{action}</div>}
      </div>
      <SectionTabs section={section} />
    </header>
  );
}

/** Just the tabs, for screens with their own title (the calendar shows the month). */
export function SectionTabs({ section, className = '' }: { section: Section; className?: string }) {
  const { title, tabs } = SECTIONS[section];
  return (
    <nav
      className={`flex border-b border-line ${className}`}
      aria-label={`Secciones de ${title.toLowerCase()}`}
    >
      {tabs.map((t) => (
        <NavLink
          key={t.to}
          to={t.to}
          end
          className={({ isActive }) =>
            `label relative flex min-h-11 flex-1 items-center justify-center px-1 transition-colors ${
              isActive ? 'text-white' : 'text-neutral-500 active:text-neutral-300'
            }`
          }
        >
          {({ isActive }) => (
            <>
              {t.label}
              <span
                aria-hidden="true"
                className={`absolute inset-x-0 -bottom-px h-0.5 ${isActive ? 'bg-accent' : 'bg-transparent'}`}
              />
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );
}

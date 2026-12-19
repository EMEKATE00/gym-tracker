import { NavLink } from 'react-router-dom';
import type { Section } from '../hooks/useSection';
import {
  BasketIcon,
  BookIcon,
  ChartIcon,
  DietIcon,
  DumbbellIcon,
  HistoryIcon,
  ListIcon,
  TargetIcon,
} from './icons';

const ITEMS: Record<
  Section,
  { to: string; label: string; Icon: typeof DumbbellIcon; end: boolean }[]
> = {
  entreno: [
    { to: '/', label: 'Entreno', Icon: DumbbellIcon, end: true },
    { to: '/rutinas', label: 'Rutinas', Icon: ListIcon, end: false },
    { to: '/historial', label: 'Historial', Icon: HistoryIcon, end: false },
    { to: '/progreso', label: 'Progreso', Icon: ChartIcon, end: false },
  ],
  dieta: [
    { to: '/dieta', label: 'Diario', Icon: DietIcon, end: true },
    { to: '/dieta/recetas', label: 'Recetas', Icon: BookIcon, end: false },
    { to: '/dieta/alimentos', label: 'Alimentos', Icon: BasketIcon, end: false },
    { to: '/dieta/objetivos', label: 'Objetivos', Icon: TargetIcon, end: false },
  ],
};

/** Docked tab bar; its tabs depend on the section (training or diet). */
export default function BottomNav({ section }: { section: Section }) {
  return (
    <nav
      className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-line bg-ink/90 backdrop-blur-xl"
      aria-label={section === 'dieta' ? 'Navegación de dieta' : 'Navegación de entreno'}
    >
      <ul className="mx-auto flex h-(--nav-height) max-w-xl items-stretch">
        {ITEMS[section].map(({ to, label, Icon, end }) => (
          <li key={to} className="flex-1">
            <NavLink
              to={to}
              end={end}
              className={({ isActive }) =>
                `relative flex h-full flex-col items-center justify-center gap-1 transition-colors ${
                  isActive ? 'text-white' : 'text-neutral-500 active:text-neutral-300'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    aria-hidden="true"
                    className={`absolute inset-x-5 -top-px h-0.5 transition-colors ${isActive ? 'bg-white' : 'bg-transparent'}`}
                  />
                  <Icon className="size-[22px]" strokeWidth={isActive ? 2.2 : 1.7} />
                  <span className="label text-[0.625rem]">{label}</span>
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

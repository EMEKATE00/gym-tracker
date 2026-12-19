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

/** Floating tab bar; its tabs depend on the section (training or diet). */
export default function BottomNav({ section }: { section: Section }) {
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 px-3 pb-[max(env(safe-area-inset-bottom),0.75rem)]"
      aria-label={section === 'dieta' ? 'Navegación de dieta' : 'Navegación de entreno'}
    >
      <ul className="mx-auto flex h-(--nav-height) max-w-xl items-stretch gap-1 rounded-[1.75rem] bg-neutral-900/80 p-1.5 shadow-2xl shadow-black/60 ring-1 ring-white/10 backdrop-blur-xl">
        {ITEMS[section].map(({ to, label, Icon, end }) => (
          <li key={to} className="flex-1">
            <NavLink
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex h-full flex-col items-center justify-center gap-0.5 rounded-[1.35rem] text-[11px] font-medium transition-colors ${
                  isActive ? 'bg-white text-neutral-950' : 'text-neutral-400 active:bg-white/5'
                }`
              }
            >
              <Icon className="size-[22px]" />
              {label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

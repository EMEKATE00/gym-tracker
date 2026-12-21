import { NavLink, useLocation } from 'react-router-dom';
import { CalendarIcon, ChartIcon, DietIcon, DumbbellIcon, SunIcon } from './icons';

/** Always the same five places; each one owns a group of screens. */
const ITEMS = [
  { to: '/', label: 'Hoy', Icon: SunIcon, match: (p: string) => p === '/' },
  {
    to: '/rutinas',
    label: 'Entreno',
    Icon: DumbbellIcon,
    match: (p: string) => p.startsWith('/rutinas') || p.startsWith('/historial'),
  },
  {
    to: '/calendario',
    label: 'Agenda',
    Icon: CalendarIcon,
    match: (p: string) => p.startsWith('/calendario'),
  },
  { to: '/dieta', label: 'Dieta', Icon: DietIcon, match: (p: string) => p.startsWith('/dieta') },
  {
    to: '/progreso',
    label: 'Progreso',
    Icon: ChartIcon,
    match: (p: string) => p.startsWith('/progreso'),
  },
];

export default function BottomNav() {
  const { pathname } = useLocation();
  return (
    <nav
      className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-line bg-ink/90 backdrop-blur-xl"
      aria-label="Navegación principal"
    >
      <ul className="mx-auto flex h-(--nav-height) max-w-xl items-stretch">
        {ITEMS.map(({ to, label, Icon, match }) => {
          const active = match(pathname);
          return (
            <li key={to} className="flex-1">
              <NavLink
                to={to}
                aria-current={active ? 'page' : undefined}
                className={`relative flex h-full flex-col items-center justify-center gap-1 transition-colors ${
                  active ? 'text-accent' : 'text-neutral-500 active:text-neutral-300'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-5 -top-px h-0.5 transition-colors ${active ? 'bg-accent' : 'bg-transparent'}`}
                />
                <Icon className="size-[22px]" strokeWidth={active ? 2.2 : 1.7} />
                <span className="label text-[0.625rem]">{label}</span>
              </NavLink>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

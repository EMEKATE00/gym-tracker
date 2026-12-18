import { NavLink } from 'react-router-dom';
import { ChartIcon, DietIcon, DumbbellIcon, HistoryIcon, SettingsIcon } from './icons';

const ITEMS = [
  { to: '/', label: 'Entreno', Icon: DumbbellIcon, end: true },
  { to: '/dieta', label: 'Dieta', Icon: DietIcon, end: false },
  { to: '/historial', label: 'Historial', Icon: HistoryIcon, end: false },
  { to: '/progreso', label: 'Progreso', Icon: ChartIcon, end: false },
  { to: '/ajustes', label: 'Ajustes', Icon: SettingsIcon, end: false },
];

export default function BottomNav() {
  return (
    <nav
      className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-neutral-800 bg-neutral-950/95 backdrop-blur"
      aria-label="Navegación principal"
    >
      <ul className="mx-auto flex h-(--nav-height) max-w-xl">
        {ITEMS.map(({ to, label, Icon, end }) => (
          <li key={to} className="flex-1">
            <NavLink
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex h-full flex-col items-center justify-center gap-0.5 text-xs font-medium ${
                  isActive ? 'text-white' : 'text-neutral-500'
                }`
              }
            >
              <Icon className="size-6" />
              {label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

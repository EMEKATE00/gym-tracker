import { Link, useNavigate } from 'react-router-dom';
import { lastPathOf, type Section } from '../hooks/useSection';
import { DietIcon, DumbbellIcon, SettingsIcon } from './icons';

/** Top bar: switch between training and diet, and settings. */
export default function AppHeader({ section }: { section: Section }) {
  const navigate = useNavigate();
  const tabs = [
    { key: 'entreno' as const, label: 'Entreno', Icon: DumbbellIcon },
    { key: 'dieta' as const, label: 'Dieta', Icon: DietIcon },
  ];
  return (
    <header className="pt-safe sticky top-0 z-30 -mx-4 mb-3 bg-neutral-950/75 px-4 pb-2 backdrop-blur-xl">
      <div className="flex items-center justify-between gap-3">
        <div
          className="flex rounded-full bg-white/[0.06] p-1 ring-1 ring-white/10"
          role="tablist"
          aria-label="Sección"
        >
          {tabs.map(({ key, label, Icon }) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={section === key}
              onClick={() => section !== key && navigate(lastPathOf(key))}
              className={`flex min-h-10 items-center gap-1.5 rounded-full px-4 text-sm font-semibold transition-colors ${
                section === key ? 'bg-white text-neutral-950 shadow' : 'text-neutral-400'
              }`}
            >
              <Icon className="size-4" />
              {label}
            </button>
          ))}
        </div>
        <Link
          to="/ajustes"
          aria-label="Ajustes"
          className="flex size-11 items-center justify-center rounded-full text-neutral-300 ring-1 ring-white/10 active:bg-white/10"
        >
          <SettingsIcon className="size-5" />
        </Link>
      </div>
    </header>
  );
}

import { Link, useNavigate } from 'react-router-dom';
import { lastPathOf, type Section } from '../hooks/useSection';
import { SettingsIcon } from './icons';

const TABS = [
  { key: 'entreno', label: 'Entreno' },
  { key: 'dieta', label: 'Dieta' },
] as const;

/** Top bar: training / diet as big condensed words, and settings. */
export default function AppHeader({ section }: { section: Section }) {
  const navigate = useNavigate();
  return (
    <header className="pt-safe sticky top-0 z-30 -mx-4 mb-2 border-b border-line bg-ink/85 px-4 backdrop-blur-xl">
      <div className="flex h-12 items-center justify-between gap-3">
        <div className="flex items-center gap-1" role="tablist" aria-label="Sección">
          {TABS.map(({ key, label }, i) => (
            <span key={key} className="flex items-center gap-1">
              {i > 0 && (
                <span aria-hidden="true" className="font-display text-2xl text-neutral-700">
                  /
                </span>
              )}
              <button
                type="button"
                role="tab"
                aria-selected={section === key}
                onClick={() => section !== key && navigate(lastPathOf(key))}
                className={`font-display flex min-h-11 items-center px-1 text-[1.6rem] transition-colors ${
                  section === key ? 'text-white' : 'text-neutral-600 active:text-neutral-400'
                }`}
              >
                {label}
              </button>
            </span>
          ))}
        </div>
        <Link
          to="/ajustes"
          aria-label="Ajustes"
          className="-mr-2 flex size-11 items-center justify-center text-neutral-400 active:text-white"
        >
          <SettingsIcon className="size-[22px]" />
        </Link>
      </div>
    </header>
  );
}

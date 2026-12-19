import { Link } from 'react-router-dom';
import { ChevronLeftIcon } from './icons';

export default function BackLink({ to, label }: { to: string; label: string }) {
  return (
    <Link
      to={to}
      className="label -ml-2 mt-1 inline-flex min-h-11 items-center gap-1.5 px-2 text-neutral-400 active:text-white"
    >
      <ChevronLeftIcon className="size-4" /> {label}
    </Link>
  );
}

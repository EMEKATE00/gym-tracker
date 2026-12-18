import { Link } from 'react-router-dom';
import { ChevronLeftIcon } from './icons';

export default function BackLink({ to, label }: { to: string; label: string }) {
  return (
    <Link
      to={to}
      className="-ml-2 mb-2 inline-flex min-h-11 items-center gap-1 px-2 text-neutral-400"
    >
      <ChevronLeftIcon className="size-5" /> {label}
    </Link>
  );
}

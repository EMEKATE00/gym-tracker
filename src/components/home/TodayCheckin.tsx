import { Link } from 'react-router-dom';
import { dayKey } from '../../lib/days';
import { SectionTitle } from '../ui';
import Checkin from '../wellbeing/Checkin';

/** "How are you today?" on the home screen: three taps, saved instantly. */
export default function TodayCheckin({ now }: { now: number }) {
  return (
    <section className="mb-6" aria-label="¿Qué tal hoy?">
      <SectionTitle>¿Qué tal hoy?</SectionTitle>
      <div className="panel p-4">
        <Checkin day={dayKey(now)} compact />
        <Link
          to="/calendario/bienestar"
          className="label -mb-2 mt-2 flex min-h-11 items-center justify-end text-neutral-400"
        >
          Nota y patrones →
        </Link>
      </div>
    </section>
  );
}

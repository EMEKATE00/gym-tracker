import { useSearchParams } from 'react-router-dom';
import { Segmented, PageHeader } from '../components/ui';
import ExerciseProgress from '../components/ExerciseProgress';
import BodyWeight from '../components/BodyWeight';
import MuscleProgress from '../components/MuscleProgress';
import SummaryProgress from '../components/SummaryProgress';

const TABS = ['summary', 'muscles', 'exercise', 'body'] as const;
type Tab = (typeof TABS)[number];

export default function ProgressPage() {
  // The tab lives in the URL (?tab=body) so the home tiles can open it directly.
  const [params, setParams] = useSearchParams();
  const fromUrl = params.get('tab') as Tab | null;
  const tab: Tab = fromUrl && TABS.includes(fromUrl) ? fromUrl : 'summary';
  const setTab = (t: Tab) => setParams(t === 'summary' ? {} : { tab: t }, { replace: true });
  return (
    <>
      <PageHeader title="Progreso" />
      <div className="mb-4">
        <Segmented
          value={tab}
          onChange={setTab}
          options={[
            { value: 'summary', label: 'Resumen' },
            { value: 'muscles', label: 'Músculos' },
            { value: 'exercise', label: 'Ejercicios' },
            { value: 'body', label: 'Peso' },
          ]}
        />
      </div>
      {tab === 'summary' && <SummaryProgress />}
      {tab === 'muscles' && <MuscleProgress />}
      {tab === 'exercise' && <ExerciseProgress />}
      {tab === 'body' && <BodyWeight />}
    </>
  );
}

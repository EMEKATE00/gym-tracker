import { useState } from 'react';
import { Segmented, PageHeader } from '../components/ui';
import ExerciseProgress from '../components/ExerciseProgress';
import BodyWeight from '../components/BodyWeight';
import MuscleProgress from '../components/MuscleProgress';

type Tab = 'muscles' | 'exercise' | 'body';

export default function ProgressPage() {
  const [tab, setTab] = useState<Tab>('muscles');
  return (
    <>
      <PageHeader title="Progreso" />
      <div className="mb-4">
        <Segmented
          value={tab}
          onChange={setTab}
          options={[
            { value: 'muscles', label: 'Músculos' },
            { value: 'exercise', label: 'Ejercicios' },
            { value: 'body', label: 'Peso' },
          ]}
        />
      </div>
      {tab === 'muscles' && <MuscleProgress />}
      {tab === 'exercise' && <ExerciseProgress />}
      {tab === 'body' && <BodyWeight />}
    </>
  );
}

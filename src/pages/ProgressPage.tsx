import { useState } from 'react';
import { Segmented, PageHeader } from '../components/ui';
import ExerciseProgress from '../components/ExerciseProgress';
import BodyWeight from '../components/BodyWeight';

type Tab = 'exercise' | 'body';

export default function ProgressPage() {
  const [tab, setTab] = useState<Tab>('exercise');
  return (
    <>
      <PageHeader title="Progreso" />
      <div className="mb-4">
        <Segmented
          value={tab}
          onChange={setTab}
          options={[
            { value: 'exercise', label: 'Ejercicios' },
            { value: 'body', label: 'Peso corporal' },
          ]}
        />
      </div>
      {tab === 'exercise' ? <ExerciseProgress /> : <BodyWeight />}
    </>
  );
}

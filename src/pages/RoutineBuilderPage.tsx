import { useState, type ReactNode } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { repo } from '../db/repo';
import { ALL_EQUIPMENT, EQUIPMENT, JOINTS, type Equipment, type Joint } from '../data/trainingMeta';
import {
  FOCUS_AREAS,
  generateRoutine,
  LEVELS,
  SESSION_MINUTES,
  TRAINING_GOALS,
  type Focus,
  type TrainingAnswers,
  type TrainingGoal,
} from '../lib/routineGenerator';
import { plural } from '../lib/format';
import { formatTarget } from '../lib/routineText';
import { SEED } from '../db/seed';

const SEED_MEASURE = new Map(SEED.map((s) => [s.name, s.measure]));
import BackLink from '../components/BackLink';
import { Button, Card, ChoiceCard } from '../components/ui';

const STORAGE_KEY = 'gym-tracker:routine-answers';
const DEFAULTS: TrainingAnswers = {
  goals: [],
  primary: 'hipertrofia',
  days: 4,
  minutes: 60,
  level: 'intermedio',
  equipment: ['barra', 'mancuernas', 'maquinas', 'cardio'],
  focus: [],
  avoid: [],
};

function loadAnswers(goal: string | null): TrainingAnswers {
  let saved: Partial<TrainingAnswers> = {};
  try {
    saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') as Partial<TrainingAnswers>;
  } catch {
    // Ignore a corrupt value.
  }
  const answers = { ...DEFAULTS, ...saved };
  if (goal && goal in TRAINING_GOALS) {
    const g = goal as TrainingGoal;
    answers.goals = [g];
    answers.primary = g;
  }
  return answers;
}

const COMBOS: { label: string; goals: TrainingGoal[] }[] = [
  { label: 'Powerlifting + fuerza', goals: ['powerlifting', 'fuerza'] },
  { label: 'Hipertrofia + atletismo', goals: ['hipertrofia', 'atletismo'] },
  { label: 'Fuerza + potencia', goals: ['fuerza', 'potencia'] },
  { label: 'Hipertrofia + fuerza', goals: ['hipertrofia', 'fuerza'] },
];

const toggle = <T,>(list: T[], item: T) =>
  list.includes(item) ? list.filter((x) => x !== item) : [...list, item];

type StepKey =
  'goals' | 'primary' | 'days' | 'minutes' | 'level' | 'equipment' | 'focus' | 'avoid' | 'review';

export default function RoutineBuilderPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [a, setA] = useState(() => loadAnswers(params.get('objetivo')));
  const [stepIndex, setStepIndex] = useState(0);
  const [saving, setSaving] = useState(false);
  const set = (changes: Partial<TrainingAnswers>) => setA((prev) => ({ ...prev, ...changes }));

  const steps: StepKey[] = [
    'goals',
    ...(a.goals.length > 1 ? (['primary'] as const) : []),
    'days',
    'minutes',
    'level',
    'equipment',
    'focus',
    'avoid',
    'review',
  ];
  const step = steps[Math.min(stepIndex, steps.length - 1)]!;
  const isLast = step === 'review';

  const valid =
    step === 'goals' ? a.goals.length > 0 : step === 'equipment' ? a.equipment.length > 0 : true;

  const answers: TrainingAnswers = {
    ...a,
    primary: a.goals.includes(a.primary) ? a.primary : (a.goals[0] ?? 'hipertrofia'),
  };
  // Cheap (a few hundred operations): no need to memoise.
  const draft = step === 'review' ? generateRoutine(answers) : null;

  const next = () => {
    if (!valid) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(answers));
    setStepIndex((i) => Math.min(i + 1, steps.length - 1));
    window.scrollTo(0, 0);
  };
  const back = () => {
    if (stepIndex === 0) navigate('/rutinas');
    else setStepIndex((i) => i - 1);
    window.scrollTo(0, 0);
  };
  const create = async () => {
    if (!draft) return;
    setSaving(true);
    const id = await repo.createRoutineFromDraft(draft);
    navigate(`/rutinas/${id}`, { replace: true });
  };

  return (
    <div className="pb-24">
      <BackLink to="/rutinas" label="Rutinas" />
      <div
        className="mb-6 h-1.5 overflow-hidden rounded-full bg-surface-2"
        role="progressbar"
        aria-valuemin={1}
        aria-valuemax={steps.length}
        aria-valuenow={stepIndex + 1}
        aria-label="Progreso del cuestionario"
      >
        <div
          className="h-full rounded-full bg-accent transition-all"
          style={{ width: `${((stepIndex + 1) / steps.length) * 100}%` }}
        />
      </div>

      {step === 'goals' && (
        <Question title="¿Qué buscas?" hint="Puedes elegir varios objetivos y combinarlos.">
          {(Object.keys(TRAINING_GOALS) as TrainingGoal[]).map((g) => (
            <ChoiceCard
              key={g}
              multi
              selected={a.goals.includes(g)}
              onClick={() => set({ goals: toggle(a.goals, g) })}
              title={TRAINING_GOALS[g].label}
              hint={TRAINING_GOALS[g].hint}
            />
          ))}
          <p className="mt-3 text-sm text-neutral-400">Combinaciones populares</p>
          <div className="flex flex-wrap gap-2">
            {COMBOS.map((c) => (
              <button
                key={c.label}
                type="button"
                onClick={() => set({ goals: c.goals, primary: c.goals[0] })}
                className="min-h-11 rounded-full border border-white/10 bg-surface px-4 text-sm text-neutral-200 active:bg-surface-2"
              >
                {c.label}
              </button>
            ))}
          </div>
        </Question>
      )}

      {step === 'primary' && (
        <Question
          title="¿Qué es lo más importante?"
          hint="Le daremos más días; el resto de objetivos tendrá al menos uno."
        >
          {a.goals.map((g) => (
            <ChoiceCard
              key={g}
              selected={answers.primary === g}
              onClick={() => set({ primary: g })}
              title={TRAINING_GOALS[g].label}
              hint={TRAINING_GOALS[g].hint}
            />
          ))}
        </Question>
      )}

      {step === 'days' && (
        <Question
          title="¿Cuántos días por semana?"
          hint="Sé realista: mejor pocos días seguidos que muchos a medias."
        >
          <div className="grid grid-cols-5 gap-2">
            {[2, 3, 4, 5, 6].map((d) => (
              <BigOption
                key={d}
                selected={a.days === d}
                onClick={() => set({ days: d })}
                label={String(d)}
                sub="días"
              />
            ))}
          </div>
        </Question>
      )}

      {step === 'minutes' && (
        <Question title="¿Cuánto dura cada entreno?" hint="Contando el calentamiento.">
          <div className="grid grid-cols-5 gap-2">
            {SESSION_MINUTES.map((m) => (
              <BigOption
                key={m}
                selected={a.minutes === m}
                onClick={() => set({ minutes: m })}
                label={String(m)}
                sub="min"
              />
            ))}
          </div>
        </Question>
      )}

      {step === 'level' && (
        <Question title="¿Qué experiencia tienes?">
          {(Object.keys(LEVELS) as TrainingAnswers['level'][]).map((l) => (
            <ChoiceCard
              key={l}
              selected={a.level === l}
              onClick={() => set({ level: l })}
              title={LEVELS[l].label}
              hint={LEVELS[l].hint}
            />
          ))}
        </Question>
      )}

      {step === 'equipment' && (
        <Question title="¿Qué material tienes?" hint="Marca todo lo que puedas usar.">
          {ALL_EQUIPMENT.map((e: Equipment) => (
            <ChoiceCard
              key={e}
              multi
              selected={a.equipment.includes(e)}
              onClick={() => set({ equipment: toggle(a.equipment, e) })}
              title={EQUIPMENT[e].label}
              hint={EQUIPMENT[e].hint}
            />
          ))}
        </Question>
      )}

      {step === 'focus' && (
        <Question
          title="¿Quieres priorizar algo?"
          hint="Opcional. Añadimos trabajo extra a esos músculos."
        >
          <div className="grid grid-cols-2 gap-2">
            {(Object.keys(FOCUS_AREAS) as Focus[]).map((f) => (
              <ChoiceCard
                key={f}
                multi
                selected={a.focus.includes(f)}
                onClick={() => set({ focus: toggle(a.focus, f) })}
                title={FOCUS_AREAS[f]}
              />
            ))}
          </div>
        </Question>
      )}

      {step === 'avoid' && (
        <Question
          title="¿Alguna molestia?"
          hint="Opcional. Evitamos los ejercicios que más cargan esa zona. Si tienes dolor, consulta a un profesional."
        >
          {(Object.keys(JOINTS) as Joint[]).map((j) => (
            <ChoiceCard
              key={j}
              multi
              selected={a.avoid.includes(j)}
              onClick={() => set({ avoid: toggle(a.avoid, j) })}
              title={JOINTS[j]}
            />
          ))}
        </Question>
      )}

      {step === 'review' && draft && (
        <section>
          <p className="text-sm font-medium tracking-wide text-neutral-400 uppercase">Tu rutina</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight">{draft.name}</h1>
          <p className="mt-2 text-neutral-300">{draft.description}</p>
          <ol className="mt-5 flex flex-col gap-3">
            {draft.days.map((d, i) => (
              <li key={d.name}>
                <Card className="ring-1 ring-white/5">
                  <div className="mb-2 flex items-baseline justify-between gap-2">
                    <h2 className="font-semibold">{d.name}</h2>
                    <span className="shrink-0 text-sm text-neutral-400">
                      ~{draft.minutes[i]} min
                    </span>
                  </div>
                  <ul className="flex flex-col gap-1 text-sm">
                    {d.exercises.map((e) => (
                      <li key={e.name} className="flex justify-between gap-3">
                        <span className="text-neutral-200">{e.name}</span>
                        <span className="shrink-0 text-neutral-400 tabular-nums">
                          {formatTarget(e, SEED_MEASURE.get(e.name))}
                        </span>
                      </li>
                    ))}
                  </ul>
                </Card>
              </li>
            ))}
          </ol>
          <p className="mt-4 text-sm text-neutral-400">
            Al crearla podrás cambiar ejercicios, series, repeticiones y notas.
          </p>
        </section>
      )}

      <div className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-neutral-950/90 backdrop-blur">
        <div className="mx-auto flex max-w-xl gap-2 px-4 py-3">
          <Button onClick={back} className="px-5">
            Atrás
          </Button>
          {isLast ? (
            <Button
              variant="primary"
              className="flex-1"
              disabled={saving}
              onClick={() => void create()}
            >
              Crear rutina ({plural(answers.days, 'día')})
            </Button>
          ) : (
            <Button variant="primary" className="flex-1" disabled={!valid} onClick={next}>
              {step === 'focus' || step === 'avoid'
                ? (step === 'focus' ? a.focus : a.avoid).length === 0
                  ? 'Saltar'
                  : 'Siguiente'
                : 'Siguiente'}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

function Question({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <section>
      <h1 className="text-3xl leading-tight font-bold tracking-tight">{title}</h1>
      {hint && <p className="mt-2 text-neutral-400">{hint}</p>}
      <div className="mt-5 flex flex-col gap-2" role="group" aria-label={title}>
        {children}
      </div>
    </section>
  );
}

function BigOption({
  selected,
  onClick,
  label,
  sub,
}: {
  selected: boolean;
  onClick: () => void;
  label: string;
  sub: string;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onClick}
      className={`flex aspect-square flex-col items-center justify-center rounded-2xl border transition-colors ${
        selected
          ? 'border-white bg-neutral-100 text-neutral-950'
          : 'border-white/10 bg-surface text-neutral-100 active:bg-surface-2'
      }`}
    >
      <span className="text-2xl font-bold tabular-nums">{label}</span>
      <span className={`text-xs ${selected ? 'text-neutral-600' : 'text-neutral-400'}`}>{sub}</span>
    </button>
  );
}

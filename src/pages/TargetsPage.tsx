import SectionHeader from '../components/SectionHeader';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { repo } from '../db/repo';
import type { Macros } from '../db/types';
import { formatInt, formatNumber, parseDecimal } from '../lib/format';
import {
  ACTIVITY_LEVELS,
  bmr,
  computeTargets,
  GOALS,
  kcalFromMacros,
  NUTRITION_KEY,
  tdee,
  type ActivityLevel,
  type Goal,
  type NutritionProfile,
  type NutritionSettings,
} from '../lib/nutrition';
import { useNutrition } from '../hooks/useNutrition';
import DecimalInput from '../components/DecimalInput';
import { Button, Card, SectionTitle, Segmented } from '../components/ui';

type Mode = NutritionSettings['mode'];
const str = (n: number | undefined) => (n === undefined ? '' : formatNumber(n));

function OptionList<T extends string>({
  name,
  value,
  options,
  onChange,
}: {
  name: string;
  value: T;
  options: Record<T, { label: string; hint: string }>;
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex flex-col gap-2" role="radiogroup" aria-label={name}>
      {(Object.keys(options) as T[]).map((key) => (
        <button
          key={key}
          type="button"
          role="radio"
          aria-checked={value === key}
          onClick={() => onChange(key)}
          className={`min-h-12 rounded-sm border px-4 py-2.5 text-left ${
            value === key ? 'border-white bg-white text-ink' : 'border-line bg-surface'
          }`}
        >
          <span className="font-cond block text-lg leading-tight font-bold">
            {options[key].label}
          </span>
          <span
            className={`block text-sm ${value === key ? 'text-neutral-600' : 'text-neutral-400'}`}
          >
            {options[key].hint}
          </span>
        </button>
      ))}
    </div>
  );
}

function TargetsForm({
  settings,
  lastWeight,
}: {
  settings?: NutritionSettings;
  lastWeight?: number;
}) {
  const navigate = useNavigate();
  const saved = settings?.profile;
  const [mode, setMode] = useState<Mode>(settings?.mode ?? 'auto');
  const [sex, setSex] = useState<NutritionProfile['sex']>(saved?.sex ?? 'hombre');
  const [age, setAge] = useState(str(saved?.age));
  const [height, setHeight] = useState(str(saved?.heightCm));
  const [weight, setWeight] = useState(str(saved?.weightKg ?? lastWeight));
  const [activity, setActivity] = useState<ActivityLevel>(saved?.activity ?? 'moderado');
  const [goal, setGoal] = useState<Goal>(saved?.goal ?? 'mantener');
  const manual = settings?.manual;
  const [man, setMan] = useState({
    kcal: str(manual?.kcal),
    protein: str(manual?.protein),
    carbs: str(manual?.carbs),
    fat: str(manual?.fat),
  });

  const a = parseDecimal(age);
  const h = parseDecimal(height);
  const w = parseDecimal(weight);
  const profileValid =
    !!a && a >= 14 && a <= 100 && !!h && h >= 120 && h <= 230 && !!w && w >= 30 && w <= 300;
  const profile: NutritionProfile | null = profileValid
    ? { sex, age: a, heightCm: h, weightKg: w, activity, goal }
    : null;
  const auto = profile ? computeTargets(profile) : null;

  const manualValues = {
    kcal: parseDecimal(man.kcal),
    protein: parseDecimal(man.protein) ?? 0,
    carbs: parseDecimal(man.carbs) ?? 0,
    fat: parseDecimal(man.fat) ?? 0,
  };
  const manualValid = !!manualValues.kcal && manualValues.kcal >= 800 && manualValues.kcal <= 8000;
  const macroKcal = kcalFromMacros(manualValues);

  const switchMode = (m: Mode) => {
    // Start the manual values from the calculated ones.
    if (m === 'manual' && man.kcal === '' && auto) {
      setMan({
        kcal: str(auto.kcal),
        protein: str(auto.protein),
        carbs: str(auto.carbs),
        fat: str(auto.fat),
      });
    }
    setMode(m);
  };

  const canSave = mode === 'auto' ? !!profile : manualValid;
  const save = async () => {
    const next: NutritionSettings = { mode, profile: profile ?? saved };
    if (mode === 'manual') next.manual = manualValues as Macros;
    else if (manual) next.manual = manual;
    await repo.setSetting(NUTRITION_KEY, next);
    navigate('/dieta');
  };

  return (
    <>
      <div className="mb-4">
        <Segmented
          value={mode}
          onChange={switchMode}
          options={[
            { value: 'auto', label: 'Calcular' },
            { value: 'manual', label: 'A mano' },
          ]}
        />
      </div>

      {mode === 'auto' ? (
        <div className="flex flex-col gap-4">
          <Segmented
            value={sex}
            onChange={setSex}
            options={[
              { value: 'hombre', label: 'Hombre' },
              { value: 'mujer', label: 'Mujer' },
            ]}
          />
          <div className="grid grid-cols-3 gap-3">
            <DecimalInput id="t-age" label="Edad" value={age} onChange={setAge} integer />
            <DecimalInput
              id="t-height"
              label="Altura (cm)"
              value={height}
              onChange={setHeight}
              integer
            />
            <DecimalInput id="t-weight" label="Peso (kg)" value={weight} onChange={setWeight} />
          </div>
          {lastWeight !== undefined && w !== lastWeight && (
            <button
              type="button"
              onClick={() => setWeight(str(lastWeight))}
              className="-mt-2 min-h-11 self-start text-sm text-neutral-300 underline"
            >
              Usar mi último peso registrado ({formatNumber(lastWeight)} kg)
            </button>
          )}

          <div>
            <SectionTitle>Actividad</SectionTitle>
            <OptionList
              name="Actividad"
              value={activity}
              options={ACTIVITY_LEVELS}
              onChange={setActivity}
            />
          </div>
          <div>
            <SectionTitle>Objetivo</SectionTitle>
            <OptionList name="Objetivo" value={goal} options={GOALS} onChange={setGoal} />
          </div>

          {profile && auto && (
            <Card>
              <p className="text-3xl font-bold tabular-nums">
                {formatInt(auto.kcal)}{' '}
                <span className="text-base font-normal text-neutral-400">kcal al día</span>
              </p>
              <p className="mt-1 text-neutral-300 tabular-nums">
                Proteína {auto.protein} g · Carbohidratos {auto.carbs} g · Grasa {auto.fat} g
              </p>
              <p className="mt-3 text-sm text-neutral-400">
                Metabolismo basal {formatInt(bmr(profile))} kcal (fórmula de Mifflin-St Jeor) ·
                gasto diario {formatInt(tdee(profile))} kcal. Proteína a{' '}
                {formatNumber(GOALS[goal].proteinPerKg)} g por kg, 25% de grasa y el resto en
                carbohidratos.
              </p>
            </Card>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-3">
            <DecimalInput
              id="m-kcal"
              label="Calorías (kcal)"
              value={man.kcal}
              onChange={(v) => setMan((s) => ({ ...s, kcal: v }))}
              integer
            />
            <DecimalInput
              id="m-protein"
              label="Proteína (g)"
              value={man.protein}
              onChange={(v) => setMan((s) => ({ ...s, protein: v }))}
              integer
            />
            <DecimalInput
              id="m-carbs"
              label="Carbohidratos (g)"
              value={man.carbs}
              onChange={(v) => setMan((s) => ({ ...s, carbs: v }))}
              integer
            />
            <DecimalInput
              id="m-fat"
              label="Grasa (g)"
              value={man.fat}
              onChange={(v) => setMan((s) => ({ ...s, fat: v }))}
              integer
            />
          </div>
          {manualValid && macroKcal > 0 && Math.abs(macroKcal - manualValues.kcal!) > 50 && (
            <p className="text-sm text-neutral-400">
              Tus macros suman {formatInt(macroKcal)} kcal (proteína y carbohidratos 4 kcal/g, grasa
              9 kcal/g), no {formatInt(manualValues.kcal!)}.
            </p>
          )}
        </div>
      )}

      <Button variant="primary" className="mt-6 w-full" onClick={save} disabled={!canSave}>
        Guardar objetivos
      </Button>
    </>
  );
}

export default function TargetsPage() {
  const { settings, loaded } = useNutrition();
  const lastLog = useLiveQuery(async () => ({ log: await db.bodyLogs.orderBy('date').last() }), []);

  return (
    <>
      <SectionHeader section="dieta" />
      {loaded && lastLog && (
        <TargetsForm settings={settings} lastWeight={lastLog.log?.bodyWeightKg} />
      )}
    </>
  );
}

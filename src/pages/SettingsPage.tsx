import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { repo } from '../db/repo';
import { parseBackup, type BackupData } from '../lib/backup';
import { setsToCsv } from '../lib/csv';
import { formatClock, formatDate, plural, toDateInputValue } from '../lib/format';
import { isStoragePersisted, requestPersistentStorage, saveFile } from '../lib/storage';
import { useLastExport } from '../hooks/useLastExport';
import BackupReminder from '../components/BackupReminder';
import { exportBackup } from '../db/backupFile';
import BackLink from '../components/BackLink';
import ConfirmDialog from '../components/ConfirmDialog';
import { Button, Card, PageHeader, SectionTitle } from '../components/ui';
import { ChevronRightIcon } from '../components/icons';
import { restTimer, useRestTimer } from '../hooks/useRestTimer';
import { REST_OPTIONS } from '../lib/restTimer';

function StorageStatus() {
  // undefined = checking, null = unsupported
  const [persisted, setPersisted] = useState<boolean | null | undefined>(undefined);
  useEffect(() => {
    void isStoragePersisted().then(setPersisted);
  }, []);

  const label =
    persisted === undefined
      ? 'Comprobando…'
      : persisted === null
        ? 'No disponible en este navegador'
        : persisted
          ? 'Persistente ✓'
          : 'No persistente';

  return (
    <Card>
      <SectionTitle>Almacenamiento</SectionTitle>
      <p className="flex items-center justify-between gap-2">
        <span>Estado</span>
        <span className={persisted ? 'font-semibold text-white' : 'text-neutral-400'}>{label}</span>
      </p>
      {persisted === false && (
        <>
          <p className="mt-2 text-sm text-neutral-400">
            El sistema podría borrar los datos si falta espacio. En iPhone suele concederse al
            instalar la app en la pantalla de inicio. Exporta copias de seguridad con regularidad.
          </p>
          <Button
            className="mt-3 w-full"
            onClick={() => void requestPersistentStorage().then(setPersisted)}
          >
            Solicitar almacenamiento persistente
          </Button>
        </>
      )}
    </Card>
  );
}

function Switch({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex min-h-11 w-full items-center justify-between gap-3 py-2 text-left"
    >
      <span>
        <span className="block">{label}</span>
        {hint && <span className="block text-sm text-neutral-400">{hint}</span>}
      </span>
      <span
        className={`relative h-7 w-12 shrink-0 rounded-sm border transition-colors ${
          checked ? 'border-accent bg-accent' : 'border-line-strong bg-transparent'
        }`}
      >
        <span
          className={`absolute top-[3px] size-5 rounded-xs transition-all ${
            checked ? 'left-[23px] bg-ink' : 'left-[3px] bg-neutral-500'
          }`}
        />
      </span>
    </button>
  );
}

function RestSettings() {
  const { prefs } = useRestTimer();
  const custom = Object.keys(prefs.perExercise).length;
  return (
    <Card>
      <SectionTitle>Descanso entre series</SectionTitle>
      <label className="flex min-h-11 items-center justify-between gap-3">
        <span>Descanso por defecto</span>
        <select
          value={prefs.defaultSeconds}
          onChange={(e) => restTimer.setPrefs({ defaultSeconds: Number(e.target.value) })}
          className="min-h-11 rounded-2xl bg-white/[0.05] px-3 ring-1 ring-white/[0.07]"
          aria-label="Descanso por defecto"
        >
          {REST_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {formatClock(s)}
            </option>
          ))}
        </select>
      </label>
      <Switch
        label="Empezar al apuntar una serie"
        checked={prefs.auto}
        onChange={(auto) => restTimer.setPrefs({ auto })}
      />
      <Switch
        label="Sonido al terminar"
        hint="Con el modo silencio del iPhone no suena."
        checked={prefs.sound}
        onChange={(sound) => restTimer.setPrefs({ sound })}
      />
      <p className="mt-2 text-sm text-neutral-400">
        Si ajustas el tiempo con −15 / +15, ese ejercicio recuerda su descanso.
      </p>
      {custom > 0 && (
        <Button
          variant="ghost"
          className="mt-1 w-full"
          onClick={() => restTimer.setPrefs({ perExercise: {} })}
        >
          Olvidar descansos de {plural(custom, 'ejercicio')}
        </Button>
      )}
    </Card>
  );
}

export default function SettingsPage() {
  const lastExport = useLastExport();
  const fileInput = useRef<HTMLInputElement>(null);
  const [pendingImport, setPendingImport] = useState<BackupData | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [message, setMessage] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const counts = useLiveQuery(
    async () => ({
      workouts: await db.workouts.count(),
      sets: await db.sets.count(),
      exercises: await db.exercises.count(),
      bodyLogs: await db.bodyLogs.count(),
      foods: await db.mealEntries.count(),
      transactions: await db.transactions.count(),
      journal: await db.journal.count(),
      events: await db.events.count(),
    }),
    [],
  );

  const exportJson = async () => {
    if (await exportBackup()) setMessage({ kind: 'ok', text: 'Copia de seguridad exportada.' });
  };

  const exportCsv = async () => {
    const [exercises, workouts, sets] = await Promise.all([
      db.exercises.toArray(),
      db.workouts.toArray(),
      db.sets.toArray(),
    ]);
    await saveFile(
      `gym-tracker-series-${toDateInputValue(Date.now())}.csv`,
      setsToCsv(exercises, workouts, sets),
      'text/csv',
    );
  };

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    const result = parseBackup(await file.text());
    if (fileInput.current) fileInput.current.value = '';
    if (result.ok) setPendingImport(result.data);
    else setMessage({ kind: 'error', text: result.error });
  };

  const confirmImport = async () => {
    if (!pendingImport) return;
    try {
      await repo.importAll(pendingImport);
      setMessage({ kind: 'ok', text: 'Datos importados correctamente.' });
    } catch (e) {
      setMessage({ kind: 'error', text: `No se pudo importar: ${(e as Error).message}` });
    } finally {
      setPendingImport(null);
    }
  };

  return (
    <>
      <BackLink to="/" label="Hoy" />
      <PageHeader title="Ajustes" />
      <BackupReminder />

      <div className="flex flex-col gap-4">
        <Link to="/ajustes/ejercicios" className="block">
          <Card className="flex min-h-11 items-center justify-between active:bg-surface-2">
            <span className="font-medium">Ejercicios</span>
            <span className="flex items-center gap-1 text-neutral-400">
              {counts?.exercises} <ChevronRightIcon className="size-5" />
            </span>
          </Card>
        </Link>

        <RestSettings />

        <Card>
          <SectionTitle>Copia de seguridad</SectionTitle>
          <p className="mb-3 text-sm text-neutral-400">
            Tus datos solo están en este dispositivo. Exporta una copia de vez en cuando y guárdala
            en Archivos o iCloud Drive.
            <br />
            Última exportación:{' '}
            <span className="text-neutral-200">
              {lastExport ? formatDate(lastExport) : 'nunca'}
            </span>
          </p>
          {message && (
            <p
              role="status"
              className={`mb-3 rounded-lg px-3 py-2 text-sm ${
                message.kind === 'ok' ? 'bg-white/10 text-white' : 'bg-red-500/15 text-red-300'
              }`}
            >
              {message.text}
            </p>
          )}
          <div className="flex flex-col gap-2">
            <Button variant="primary" onClick={() => void exportJson()}>
              Exportar copia (JSON)
            </Button>
            <Button onClick={() => fileInput.current?.click()}>Importar copia (JSON)</Button>
            <Button onClick={() => void exportCsv()}>Exportar series (CSV)</Button>
          </div>
          <input
            ref={fileInput}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => void onFile(e.target.files?.[0])}
          />
        </Card>

        <StorageStatus />

        <Card>
          <SectionTitle>Empezar de cero</SectionTitle>
          <p className="mb-3 text-sm text-neutral-400">
            Borra todo lo apuntado (entrenos, comidas, pesos, agenda, dinero, diario y metas) y
            conserva tu configuración: ejercicios, rutinas, alimentos propios, objetivos de dieta y
            ajustes. Útil para estrenar el año sin los datos de prueba.
          </p>
          <Button variant="danger" className="w-full" onClick={() => setConfirmReset(true)}>
            Borrar lo apuntado
          </Button>
        </Card>

        {counts && (
          <p className="text-center text-sm text-neutral-500">
            {plural(counts.workouts, 'entreno')} · {plural(counts.sets, 'serie')} ·{' '}
            {plural(counts.bodyLogs, 'peso')} · {plural(counts.foods, 'comida')} ·{' '}
            {plural(counts.transactions, 'movimiento')} · {plural(counts.journal, 'día', 'días')} de
            diario · {plural(counts.events, 'cosa', 'cosas')} en la agenda
            <br />
            Gym Tracker v{__APP_VERSION__}
          </p>
        )}
      </div>

      {confirmReset && (
        <ConfirmDialog
          title="¿Empezar de cero?"
          confirmLabel="Borrar todo lo apuntado"
          danger
          onConfirm={() => {
            setConfirmReset(false);
            void repo
              .clearLogs()
              .then(() =>
                setMessage({ kind: 'ok', text: 'Listo: empiezas de cero con tu configuración.' }),
              );
          }}
          onCancel={() => setConfirmReset(false)}
        >
          <p>
            Se borrarán entrenos, series, comidas, pesos, la agenda, el dinero, el diario y las
            metas de este dispositivo. No se puede deshacer.
          </p>
          <p className="mt-2 text-neutral-300">
            Si quieres conservarlos, exporta antes una copia de seguridad.
          </p>
        </ConfirmDialog>
      )}

      {pendingImport && (
        <ConfirmDialog
          title="¿Sobrescribir todos los datos?"
          confirmLabel="Importar y sobrescribir"
          danger
          onConfirm={() => void confirmImport()}
          onCancel={() => setPendingImport(null)}
        >
          <p>
            La copia
            {pendingImport.exportedAt ? ` del ${formatDate(pendingImport.exportedAt)}` : ''}{' '}
            contiene:
          </p>
          <ul className="mt-2 list-disc pl-5 text-neutral-300">
            <li>
              {plural(pendingImport.workouts.length, 'entreno')},{' '}
              {plural(pendingImport.sets.length, 'serie')} y{' '}
              {plural(pendingImport.exercises.length, 'ejercicio')}
            </li>
            <li>
              {plural(pendingImport.routines.length, 'rutina')} y{' '}
              {plural(pendingImport.bodyLogs.length, 'registro', 'registros')} de peso
            </li>
            <li>{plural(pendingImport.mealEntries.length, 'comida')} en el diario de dieta</li>
            <li>
              {plural(pendingImport.events.length, 'cosa', 'cosas')} en la agenda y{' '}
              {plural(pendingImport.transactions.length, 'movimiento')} de dinero
            </li>
            <li>
              {plural(pendingImport.journal.length, 'día', 'días')} de diario y{' '}
              {plural(pendingImport.goals.length, 'meta')}
            </li>
          </ul>
          <p className="mt-2 font-semibold text-red-300">
            Se borrarán todos los datos actuales de este dispositivo y se reemplazarán por los de la
            copia.
          </p>
        </ConfirmDialog>
      )}
    </>
  );
}

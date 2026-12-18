/** Browser storage helpers (thin wrappers, not unit-tested). */

export async function requestPersistentStorage(): Promise<boolean | null> {
  if (!navigator.storage?.persist) return null;
  try {
    if (await navigator.storage.persisted()) return true;
    return await navigator.storage.persist();
  } catch {
    return null;
  }
}

export async function isStoragePersisted(): Promise<boolean | null> {
  if (!navigator.storage?.persisted) return null;
  try {
    return await navigator.storage.persisted();
  } catch {
    return null;
  }
}

const LAST_EXPORT_KEY = 'gym-tracker:lastExportAt';
const listeners = new Set<() => void>();

export function getLastExportAt(): number | null {
  const raw = localStorage.getItem(LAST_EXPORT_KEY);
  const n = raw === null ? NaN : Number(raw);
  return Number.isFinite(n) ? n : null;
}

export function setLastExportAt(ts: number) {
  localStorage.setItem(LAST_EXPORT_KEY, String(ts));
  listeners.forEach((l) => l());
}

export function subscribeLastExport(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/**
 * Saves a file. On touch devices that support the Web Share API with files
 * (iOS Safari), opens the share sheet so the user can pick "Guardar en
 * Archivos"; otherwise triggers a regular download.
 * Returns false if the user cancelled the share sheet.
 */
export async function saveFile(filename: string, content: string, mime: string): Promise<boolean> {
  const blob = new Blob([content], { type: mime });
  const file = new File([blob], filename, { type: mime });
  const isTouch = window.matchMedia('(pointer: coarse)').matches;

  if (isTouch && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: filename });
      return true;
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return false;
      // Fall through to a regular download.
    }
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}

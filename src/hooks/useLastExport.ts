import { useSyncExternalStore } from 'react';
import { getLastExportAt, subscribeLastExport } from '../lib/storage';

export function useLastExport() {
  return useSyncExternalStore(subscribeLastExport, getLastExportAt);
}

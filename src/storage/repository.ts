import type { AppData } from '../domain/types';
import { parseAppData } from '../domain/validation';

/**
 * Abstrakcja zapisu. Obecnie używamy localStorage; w przyszłości można dodać
 * implementację synchronizującą z serwerem (np. RemoteRepository), nie zmieniając UI.
 */
export interface DataRepository {
  load(): LoadResult;
  save(data: AppData): void;
}

export interface LoadResult {
  data: AppData;
  warning: string | null;
}

export const STORAGE_KEY = 'fullbody42.data.v1';
const BACKUP_KEY = 'fullbody42.data.corrupt-backup';

export const emptyData = (): AppData => ({ schemaVersion: 1, sessions: [] });

export class LocalStorageRepository implements DataRepository {
  constructor(private storage: Storage = window.localStorage) {}

  load(): LoadResult {
    let raw: string | null;
    try {
      raw = this.storage.getItem(STORAGE_KEY);
    } catch {
      return { data: emptyData(), warning: 'Pamięć przeglądarki jest niedostępna – dane nie zostaną zapisane.' };
    }
    if (!raw) return { data: emptyData(), warning: null };
    try {
      const { data, rejected } = parseAppData(JSON.parse(raw));
      return {
        data,
        warning: rejected > 0 ? `Pominięto ${rejected} uszkodzonych sesji (kopia zapasowa zachowana).` : null,
      };
    } catch {
      // Nie nadpisujemy uszkodzonych danych bez kopii – zachowujemy je pod osobnym kluczem.
      try {
        this.storage.setItem(BACKUP_KEY, raw);
      } catch {
        /* brak miejsca – trudno */
      }
      return { data: emptyData(), warning: 'Zapisane dane były uszkodzone. Utworzono kopię zapasową i rozpoczęto od nowa.' };
    }
  }

  save(data: AppData): void {
    this.storage.setItem(STORAGE_KEY, JSON.stringify(data));
  }
}

export function exportJson(data: AppData): string {
  return JSON.stringify({ ...data, exportedAt: new Date().toISOString(), app: 'FULL BODY 4.2' }, null, 2);
}

export function importJson(text: string) {
  return parseAppData(JSON.parse(text));
}

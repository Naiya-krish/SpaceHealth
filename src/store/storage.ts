
/**
 * Safe storage wrapper. Every read and write is wrapped in try/catch, so a
 * blocked or full storage (private browsing, cleared data, quota) never crashes
 * the app. When storage is unavailable the app runs from labeled synthetic data.
 */

export const STORAGE_KEY = 'astronaut-health:v1';

export interface StorageResult<T> {
  ok: boolean;
  value: T | null;
  error?: string;
}

export function isStorageAvailable(): boolean {
  try {
    const probe = '__ah_probe__';
    window.localStorage.setItem(probe, '1');
    window.localStorage.removeItem(probe);
    return true;
  } catch {
    return false;
  }
}

export function readJson<T>(key: string = STORAGE_KEY): StorageResult<T> {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return { ok: true, value: null };
    return { ok: true, value: JSON.parse(raw) as T };
  } catch (error) {
    return { ok: false, value: null, error: error instanceof Error ? error.message : 'read failed' };
  }
}

export function writeJson(value: unknown, key: string = STORAGE_KEY): StorageResult<null> {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return { ok: true, value: null };
  } catch (error) {
    return { ok: false, value: null, error: error instanceof Error ? error.message : 'write failed' };
  }
}

export function removeKey(key: string = STORAGE_KEY): StorageResult<null> {
  try {
    window.localStorage.removeItem(key);
    return { ok: true, value: null };
  } catch (error) {
    return { ok: false, value: null, error: error instanceof Error ? error.message : 'remove failed' };
  }
}

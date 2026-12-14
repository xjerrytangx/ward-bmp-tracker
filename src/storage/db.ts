import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import {
  DB_NAME,
  DB_VERSION,
  DEFAULT_SETTINGS,
  LEGACY_STORAGE_KEY,
  MAX_PATIENTS,
  SCHEMA_VERSION,
} from '../constants/ward';
import { createDemoPatients } from '../data/demoData';
import type { AppSettings, AppState, PatientPlan } from '../types/bmp';
import { normalizePatient, normalizeSettings } from '../utils/backupMerge';

interface WardBmpDBSchema extends DBSchema {
  meta: {
    key: string;
    value: {
      key: string;
      settings?: AppSettings;
      schemaVersion?: number;
      initialized?: boolean;
      updatedAt?: string;
    };
  };
  patients: {
    key: string;
    value: PatientPlan;
  };
}

export interface StorageDiagnostics {
  engine: 'indexeddb' | 'localstorage';
  persisted: boolean;
  migratedFromLegacy: boolean;
}

let dbPromise: Promise<IDBPDatabase<WardBmpDBSchema>> | null = null;

function getDb(): Promise<IDBPDatabase<WardBmpDBSchema>> {
  if (!dbPromise) {
    dbPromise = openDB<WardBmpDBSchema>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('meta')) {
          db.createObjectStore('meta', { keyPath: 'key' });
        }
        if (!db.objectStoreNames.contains('patients')) {
          db.createObjectStore('patients', { keyPath: 'id' });
        }
      },
    });
  }
  return dbPromise;
}

export async function requestPersistentStorage(): Promise<boolean> {
  try {
    if (navigator.storage && navigator.storage.persisted) {
      const already = await navigator.storage.persisted();
      if (already) return true;
      if (navigator.storage.persist) {
        return await navigator.storage.persist();
      }
    }
  } catch {
    // Some browsers disallow persist() in private mode
  }
  return false;
}

function tryReadLegacyLocalStorage(): AppState | null {
  try {
    const raw = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || !Array.isArray(parsed.patients)) return null;
    const patients = parsed.patients
      .map(normalizePatient)
      .filter((p): p is PatientPlan => p !== null)
      .slice(0, MAX_PATIENTS);
    return {
      schemaVersion: SCHEMA_VERSION,
      settings: normalizeSettings(parsed.settings),
      patients,
    };
  } catch {
    return null;
  }
}

export async function loadAppState(): Promise<{
  state: AppState;
  diagnostics: StorageDiagnostics;
}> {
  const persisted = await requestPersistentStorage();

  try {
    const db = await getDb();
    const metaRecord = await db.get('meta', 'app');

    if (metaRecord?.initialized) {
      const patients = await db.getAll('patients');
      return {
        state: {
          schemaVersion: metaRecord.schemaVersion ?? SCHEMA_VERSION,
          settings: normalizeSettings(metaRecord.settings),
          patients: patients
            .map(normalizePatient)
            .filter((p): p is PatientPlan => p !== null),
        },
        diagnostics: {
          engine: 'indexeddb',
          persisted,
          migratedFromLegacy: false,
        },
      };
    }

    // First run on IndexedDB: migrate from legacy localStorage if present
    const legacy = tryReadLegacyLocalStorage();
    const initialState: AppState = legacy ?? {
      schemaVersion: SCHEMA_VERSION,
      settings: { ...DEFAULT_SETTINGS },
      patients: createDemoPatients(),
    };

    await saveAppState(initialState);

    return {
      state: initialState,
      diagnostics: {
        engine: 'indexeddb',
        persisted,
        migratedFromLegacy: Boolean(legacy),
      },
    };
  } catch (err) {
    console.warn('IndexedDB unavailable, falling back to localStorage:', err);
    const legacy = tryReadLegacyLocalStorage();
    const fallbackState: AppState = legacy ?? {
      schemaVersion: SCHEMA_VERSION,
      settings: { ...DEFAULT_SETTINGS },
      patients: createDemoPatients(),
    };
    try {
      localStorage.setItem(LEGACY_STORAGE_KEY, JSON.stringify(fallbackState));
    } catch {
      // Ignore storage quota error on fallback
    }
    return {
      state: fallbackState,
      diagnostics: {
        engine: 'localstorage',
        persisted: false,
        migratedFromLegacy: false,
      },
    };
  }
}

export async function saveAppState(state: AppState): Promise<void> {
  try {
    const db = await getDb();
    const tx = db.transaction(['meta', 'patients'], 'readwrite');
    const metaStore = tx.objectStore('meta');
    const patientsStore = tx.objectStore('patients');

    await metaStore.put({
      key: 'app',
      settings: state.settings,
      schemaVersion: SCHEMA_VERSION,
      initialized: true,
      updatedAt: new Date().toISOString(),
    });

    await patientsStore.clear();
    for (const patient of state.patients.slice(0, MAX_PATIENTS)) {
      await patientsStore.put(patient);
    }

    await tx.done;
  } catch (err) {
    console.warn('IndexedDB write failed, saving to localStorage fallback:', err);
    localStorage.setItem(LEGACY_STORAGE_KEY, JSON.stringify(state));
  }
}

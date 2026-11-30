import { Capacitor } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';
import { openDB, type IDBPDatabase } from 'idb';
import type { AppSettings, CaseRecord } from '../types';
import { defaultControl, normalizeControl } from './control';

export interface StoredState {
  cases: CaseRecord[];
  settings: AppSettings;
  control: ReturnType<typeof defaultControl>;
}

export function defaultSettings(): AppSettings {
  // Access `import.meta.env.*` directly (no alias) so Vite can statically
  // replace each value at build time. Aliasing `import.meta` leaves the
  // access untouched in production bundles, where `import.meta.env` is
  // undefined and the app would crash before rendering.
  return {
    llm: {
      provider: import.meta.env.VITE_LLM_PROVIDER === 'gemini' ? 'gemini' : 'openai',
      endpoint: import.meta.env.VITE_LLM_ENDPOINT ?? 'https://api.openai.com/v1',
      model: import.meta.env.VITE_LLM_MODEL ?? 'gpt-4o-mini',
      apiKey: import.meta.env.VITE_LLM_API_KEY ?? ''
    },
    control: {
      endpoint: import.meta.env.VITE_CONTROL_ENDPOINT ?? '',
      currentUserId: ''
    }
  };
}

function defaultState(): StoredState {
  return { cases: [], settings: defaultSettings(), control: defaultControl() };
}

function parseState(raw: string | null): StoredState {
  if (!raw) {
    return defaultState();
  }
  try {
    const parsed = JSON.parse(raw) as Partial<StoredState>;
    const settings = defaultSettings();
    if (parsed.settings?.llm) {
      settings.llm = parsed.settings.llm;
    }
    if (parsed.settings?.control) {
      settings.control = {
        endpoint: parsed.settings.control.endpoint ?? settings.control.endpoint,
        currentUserId: parsed.settings.control.currentUserId ?? ''
      };
    }
    return {
      cases: Array.isArray(parsed.cases) ? parsed.cases : [],
      settings,
      control: normalizeControl(parsed.control)
    };
  } catch {
    return defaultState();
  }
}

interface StateAdapter {
  load(): Promise<StoredState>;
  save(state: StoredState): Promise<void>;
}

class IndexedDbAdapter implements StateAdapter {
  private database: Promise<IDBPDatabase>;

  constructor() {
    this.database = openDB('bhashakatha', 1, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('state')) {
          db.createObjectStore('state');
        }
      }
    });
  }

  async load(): Promise<StoredState> {
    const db = await this.database;
    const raw = (await db.get('state', 'app')) as string | undefined;
    return parseState(raw ?? null);
  }

  async save(state: StoredState): Promise<void> {
    const db = await this.database;
    await db.put('state', JSON.stringify(state), 'app');
  }
}

class PreferencesAdapter implements StateAdapter {
  async load(): Promise<StoredState> {
    const result = await Preferences.get({ key: 'bhashakatha.state' });
    return parseState(result.value);
  }

  async save(state: StoredState): Promise<void> {
    await Preferences.set({ key: 'bhashakatha.state', value: JSON.stringify(state) });
  }
}

export const storage: StateAdapter = Capacitor.isNativePlatform()
  ? new PreferencesAdapter()
  : new IndexedDbAdapter();

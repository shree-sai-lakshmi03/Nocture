import {
  ActiveTimerState,
  NocturneDatabase,
  UserSettings,
} from '../types/nocturne';

const DB_NAME = 'nocturne_sanctuary_db';
const DB_VERSION = 1;
const STORE_KEYS: (keyof NocturneDatabase)[] = [
  'settings',
  'sessions',
  'activities',
  'tasks',
  'habits',
  'habitLogs',
  'moods',
  'journals',
  'health',
  'learning',
  'digitalLife',
  'finances',
  'growth',
  'alarms',
];

const ARRAY_KEYS: Exclude<keyof NocturneDatabase, 'settings'>[] = [
  'sessions',
  'activities',
  'tasks',
  'habits',
  'habitLogs',
  'moods',
  'journals',
  'health',
  'learning',
  'digitalLife',
  'finances',
  'growth',
  'alarms',
];

const ACTIVE_TIMER_KEY = 'nocturne_active_timer_v1';
const FALLBACK_DB_KEY = 'nocturne_fallback_db_v1';

export const DEFAULT_SETTINGS: UserSettings = {
  name: 'Sovereign',
  title: 'Keeper of the Night',
  dailyFocusGoalMinutes: 180,
  weeklyFocusGoalMinutes: 1200,
  dailyTaskGoal: 5,
  monthlyBudgetLimit: 1500,
  preferredTimeFormat: '12h',
  timerTheme: 'velvet_sanctuary',
  alarmSound: 'cathedral_bell',
  alarmVolume: 0.75,
  gradualEscalation: true,
  enableVibration: true,
  enableSystemNotifications: true,
  keepScreenAwake: true,
  customCategories: [],
  modules: {
    productivity: true,
    habits: true,
    mood: true,
    health: true,
    learning: true,
    digitalLife: true,
    finance: true,
    growth: true,
  },
  journalPinHash: '',
  fontStyle: 'cormorant',
  vampirePersonality: 'romantic',
  messageFrequency: 'balanced',
  silentMode: false,
  onboardingDismissed: false,
};

export function createEmptyDatabase(): NocturneDatabase {
  return {
    settings: {
      ...DEFAULT_SETTINGS,
      modules: { ...DEFAULT_SETTINGS.modules },
      customCategories: [],
    },
    sessions: [],
    activities: [],
    tasks: [],
    habits: [],
    habitLogs: [],
    moods: [],
    journals: [],
    health: [],
    learning: [],
    digitalLife: [],
    finances: [],
    growth: [],
    alarms: [
      {
        id: 'alarm_planning',
        label: 'Evening Planning & Chronicle',
        time: '21:00',
        category: 'planning',
        sound: 'velvet_chime',
        enabled: false,
        recurringDays: [0, 1, 2, 3, 4, 5, 6],
      },
      {
        id: 'alarm_bedtime',
        label: 'Rest & Sanctuary Shutdown',
        time: '23:30',
        category: 'bedtime',
        sound: 'midnight_harp',
        enabled: false,
        recurringDays: [0, 1, 2, 3, 4, 5, 6],
      },
    ],
  };
}

/** Strips any legacy demo records that may have been persisted previously. */
function stripLegacyDemoRecords(db: NocturneDatabase): { clean: NocturneDatabase; changed: boolean } {
  let changed = false;
  const demoHabitIds = new Set<string>();
  const cleanArray = <T extends object>(arr: T[]): T[] => {
    if (!Array.isArray(arr)) return [];
    const filtered: T[] = [];
    for (const item of arr) {
      if (item && typeof item === 'object' && (item as { isDemo?: boolean }).isDemo) {
        changed = true;
        if (typeof (item as { id?: unknown }).id === 'string') {
          demoHabitIds.add((item as { id: string }).id);
        }
        continue;
      }
      if (item && typeof item === 'object') {
        filtered.push(item);
      }
    }
    return filtered;
  };

  const habits = cleanArray(db.habits);
  const rawHabitLogs = Array.isArray(db.habitLogs) ? db.habitLogs : [];
  const habitLogs = rawHabitLogs.filter((l) => {
    if (l && demoHabitIds.has(l.habitId)) {
      changed = true;
      return false;
    }
    return Boolean(l);
  });

  const clean: NocturneDatabase = {
    settings: {
      ...DEFAULT_SETTINGS,
      ...(db.settings || {}),
      modules: {
        ...DEFAULT_SETTINGS.modules,
        ...((db.settings && db.settings.modules) || {}),
      },
    },
    sessions: cleanArray(db.sessions),
    activities: cleanArray(db.activities),
    tasks: cleanArray(db.tasks),
    habits,
    habitLogs,
    moods: cleanArray(db.moods),
    journals: cleanArray(db.journals),
    health: cleanArray(db.health),
    learning: cleanArray(db.learning),
    digitalLife: cleanArray(db.digitalLife),
    finances: cleanArray(db.finances),
    growth: cleanArray(db.growth),
    alarms: Array.isArray(db.alarms) ? db.alarms : createEmptyDatabase().alarms,
  };

  return { clean, changed };
}

function openIDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      for (const store of STORE_KEYS) {
        if (!db.objectStoreNames.contains(store)) {
          db.createObjectStore(store);
        }
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function loadDatabase(): Promise<NocturneDatabase> {
  const empty = createEmptyDatabase();
  try {
    const db = await openIDB();
    const result: NocturneDatabase = { ...empty };
    await Promise.all(
      STORE_KEYS.map(
        (key) =>
          new Promise<void>((resolve) => {
            const tx = db.transaction(key, 'readonly');
            const store = tx.objectStore(key);
            const req = store.get('data');
            req.onsuccess = () => {
              if (req.result !== undefined) {
                (result as unknown as Record<string, unknown>)[key] =
                  key === 'settings'
                    ? {
                        ...DEFAULT_SETTINGS,
                        ...(req.result as Partial<UserSettings>),
                        modules: {
                          ...DEFAULT_SETTINGS.modules,
                          ...((req.result as Partial<UserSettings>).modules || {}),
                        },
                      }
                    : req.result;
              }
              resolve();
            };
            req.onerror = () => resolve();
          })
      )
    );
    db.close();
    const { clean, changed } = stripLegacyDemoRecords(result);
    if (changed) {
      await saveFullDatabase(clean);
    }
    return clean;
  } catch {
    try {
      const raw = localStorage.getItem(FALLBACK_DB_KEY);
      if (!raw) return empty;
      const parsed = JSON.parse(raw) as Partial<NocturneDatabase>;
      const merged: NocturneDatabase = {
        ...empty,
        ...parsed,
        settings: {
          ...DEFAULT_SETTINGS,
          ...(parsed.settings || {}),
          modules: {
            ...DEFAULT_SETTINGS.modules,
            ...((parsed.settings && parsed.settings.modules) || {}),
          },
        },
      };
      const { clean, changed } = stripLegacyDemoRecords(merged);
      if (changed) {
        localStorage.setItem(FALLBACK_DB_KEY, JSON.stringify(clean));
      }
      return clean;
    } catch {
      return empty;
    }
  }
}

export async function saveDatabaseKey<K extends keyof NocturneDatabase>(
  key: K,
  value: NocturneDatabase[K]
): Promise<void> {
  try {
    const db = await openIDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(key, 'readwrite');
      const store = tx.objectStore(key);
      store.put(value, 'data');
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
    db.close();
  } catch {
    try {
      const raw = localStorage.getItem(FALLBACK_DB_KEY);
      const current = raw ? JSON.parse(raw) : {};
      current[key] = value;
      localStorage.setItem(FALLBACK_DB_KEY, JSON.stringify(current));
    } catch {
      // ignore storage quota errors
    }
  }
}

export async function saveFullDatabase(dbData: NocturneDatabase): Promise<void> {
  try {
    const db = await openIDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_KEYS, 'readwrite');
      for (const key of STORE_KEYS) {
        tx.objectStore(key).put(dbData[key], 'data');
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
    db.close();
  } catch {
    try {
      localStorage.setItem(FALLBACK_DB_KEY, JSON.stringify(dbData));
    } catch {
      // ignore storage quota errors
    }
  }
}

export async function wipeAllDatabaseData(): Promise<NocturneDatabase> {
  const empty = createEmptyDatabase();
  await saveFullDatabase(empty);
  clearActiveTimer();
  return empty;
}

function mergeArrayById<T extends { id: string }>(existing: T[], incoming: T[]): T[] {
  const map = new Map<string, T>();
  for (const item of existing) {
    if (item && typeof item.id === 'string') map.set(item.id, item);
  }
  for (const item of incoming) {
    if (item && typeof item.id === 'string') map.set(item.id, item);
  }
  return Array.from(map.values());
}

/** Validates, normalizes, and persists an exported JSON backup. */
export async function importDatabaseJSON(
  rawJson: string,
  currentDb: NocturneDatabase,
  mode: 'replace' | 'merge'
): Promise<NocturneDatabase> {
  const parsed = JSON.parse(rawJson) as unknown;
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Backup file must contain a valid Nocturne JSON object.');
  }

  const candidate = parsed as Partial<NocturneDatabase>;
  const hasAnyKnownKey = STORE_KEYS.some((k) => k in candidate);
  if (!hasAnyKnownKey) {
    throw new Error('JSON file does not match Nocturne backup format.');
  }

  const empty = createEmptyDatabase();
  const normalizedInput: NocturneDatabase = {
    settings: {
      ...empty.settings,
      ...(candidate.settings && typeof candidate.settings === 'object' ? candidate.settings : {}),
      modules: {
        ...empty.settings.modules,
        ...(candidate.settings?.modules && typeof candidate.settings.modules === 'object'
          ? candidate.settings.modules
          : {}),
      },
    },
    sessions: Array.isArray(candidate.sessions) ? candidate.sessions : [],
    activities: Array.isArray(candidate.activities) ? candidate.activities : [],
    tasks: Array.isArray(candidate.tasks) ? candidate.tasks : [],
    habits: Array.isArray(candidate.habits) ? candidate.habits : [],
    habitLogs: Array.isArray(candidate.habitLogs) ? candidate.habitLogs : [],
    moods: Array.isArray(candidate.moods) ? candidate.moods : [],
    journals: Array.isArray(candidate.journals) ? candidate.journals : [],
    health: Array.isArray(candidate.health) ? candidate.health : [],
    learning: Array.isArray(candidate.learning) ? candidate.learning : [],
    digitalLife: Array.isArray(candidate.digitalLife) ? candidate.digitalLife : [],
    finances: Array.isArray(candidate.finances) ? candidate.finances : [],
    growth: Array.isArray(candidate.growth) ? candidate.growth : [],
    alarms: Array.isArray(candidate.alarms) ? candidate.alarms : empty.alarms,
  };

  const { clean: cleanIncoming } = stripLegacyDemoRecords(normalizedInput);

  let nextDb: NocturneDatabase;
  if (mode === 'replace') {
    nextDb = cleanIncoming;
  } else {
    nextDb = {
      settings: {
        ...currentDb.settings,
        ...(candidate.settings || {}),
        modules: {
          ...currentDb.settings.modules,
          ...(candidate.settings?.modules || {}),
        },
      },
      sessions: mergeArrayById(currentDb.sessions, cleanIncoming.sessions),
      activities: mergeArrayById(currentDb.activities, cleanIncoming.activities),
      tasks: mergeArrayById(currentDb.tasks, cleanIncoming.tasks),
      habits: mergeArrayById(currentDb.habits, cleanIncoming.habits),
      habitLogs: mergeArrayById(currentDb.habitLogs, cleanIncoming.habitLogs),
      moods: mergeArrayById(currentDb.moods, cleanIncoming.moods),
      journals: mergeArrayById(currentDb.journals, cleanIncoming.journals),
      health: mergeArrayById(currentDb.health, cleanIncoming.health),
      learning: mergeArrayById(currentDb.learning, cleanIncoming.learning),
      digitalLife: mergeArrayById(currentDb.digitalLife, cleanIncoming.digitalLife),
      finances: mergeArrayById(currentDb.finances, cleanIncoming.finances),
      growth: mergeArrayById(currentDb.growth, cleanIncoming.growth),
      alarms: mergeArrayById(currentDb.alarms, cleanIncoming.alarms),
    };
  }

  for (const key of ARRAY_KEYS) {
    if (!Array.isArray(nextDb[key])) {
      nextDb[key] = [] as never;
    }
  }

  await saveFullDatabase(nextDb);
  return nextDb;
}

/** Hashes a diary passcode with SHA-256 via Web Crypto API. */
export async function hashPasscode(pin: string): Promise<string> {
  const trimmed = pin.trim();
  if (!trimmed) return '';
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoded = new TextEncoder().encode(`nocturne_diary_v1:${trimmed}`);
    const digest = await crypto.subtle.digest('SHA-256', encoded);
    const hex = Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
    return `sha256:${hex}`;
  }
  return trimmed;
}

/** Verifies a diary passcode against either a SHA-256 hash or legacy plaintext value. */
export async function verifyPasscode(input: string, storedHash: string): Promise<boolean> {
  if (!storedHash) return true;
  if (storedHash.startsWith('sha256:')) {
    const computed = await hashPasscode(input);
    return computed === storedHash;
  }
  return input === storedHash;
}

export function saveActiveTimer(state: ActiveTimerState | null): void {
  try {
    if (!state) {
      localStorage.removeItem(ACTIVE_TIMER_KEY);
    } else {
      localStorage.setItem(ACTIVE_TIMER_KEY, JSON.stringify(state));
    }
  } catch {
    // ignore
  }
}

export function loadActiveTimer(): ActiveTimerState | null {
  try {
    const raw = localStorage.getItem(ACTIVE_TIMER_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as ActiveTimerState;
  } catch {
    return null;
  }
}

export function clearActiveTimer(): void {
  try {
    localStorage.removeItem(ACTIVE_TIMER_KEY);
  } catch {
    // ignore
  }
}

export function exportDatabaseJSON(db: NocturneDatabase): string {
  return JSON.stringify(db, null, 2);
}

export function exportCSV(rows: Record<string, unknown>[]): string {
  if (rows.length === 0) return '';
  const headers = Array.from(
    rows.reduce<Set<string>>((set, row) => {
      Object.keys(row).forEach((k) => set.add(k));
      return set;
    }, new Set())
  );
  const escape = (val: unknown): string => {
    const str = val === null || val === undefined ? '' : typeof val === 'object' ? JSON.stringify(val) : String(val);
    return `"${str.replace(/"/g, '""')}"`;
  };
  return [
    headers.join(','),
    ...rows.map((r) => headers.map((h) => escape(r[h])).join(',')),
  ].join('\n');
}

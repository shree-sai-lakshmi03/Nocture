import {
  ActiveTimerState,
  NocturneDatabase,
  UserSettings,
} from '../types/nocturne';
import { dateOffsetISO, todayISO, uid } from '../utils/time';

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
    settings: { ...DEFAULT_SETTINGS },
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
    const result = { ...empty };
    await Promise.all(
      STORE_KEYS.map(
        (key) =>
          new Promise<void>((resolve) => {
            const tx = db.transaction(key, 'readonly');
            const store = tx.objectStore(key);
            const req = store.get('data');
            req.onsuccess = () => {
              if (req.result !== undefined) {
                (result as Record<string, unknown>)[key] =
                  key === 'settings'
                    ? { ...DEFAULT_SETTINGS, ...(req.result as Partial<UserSettings>) }
                    : req.result;
              }
              resolve();
            };
            req.onerror = () => resolve();
          })
      )
    );
    db.close();
    return result;
  } catch {
    try {
      const raw = localStorage.getItem(FALLBACK_DB_KEY);
      if (!raw) return empty;
      const parsed = JSON.parse(raw) as Partial<NocturneDatabase>;
      return {
        ...empty,
        ...parsed,
        settings: { ...DEFAULT_SETTINGS, ...(parsed.settings || {}) },
      };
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
      const req = store.put(value, 'data');
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
    db.close();
  } catch {
    // fallback to localStorage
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
  await Promise.all(STORE_KEYS.map((key) => saveDatabaseKey(key, dbData[key])));
}

export async function wipeAllDatabaseData(): Promise<NocturneDatabase> {
  const empty = createEmptyDatabase();
  await saveFullDatabase(empty);
  clearActiveTimer();
  return empty;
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

export function buildDemoData(): Partial<NocturneDatabase> {
  const today = todayISO();
  const yesterday = dateOffsetISO(-1);
  const twoDaysAgo = dateOffsetISO(-2);
  const now = Date.now();

  const h1 = uid('hab');
  const h2 = uid('hab');
  const h3 = uid('hab');

  const demoSessions = [
    {
      id: uid('sess'),
      name: 'Arcane Literature & Synthesis',
      taskTitle: 'Annotate Thesis Chapter III',
      mode: 'countdown' as const,
      theme: 'velvet_sanctuary' as const,
      startTime: now - 4 * 3600 * 1000,
      expectedEndTime: now - 3 * 3600 * 1000,
      actualEndTime: now - 3 * 3600 * 1000,
      targetDurationMs: 3600 * 1000,
      pausedTotalMs: 0,
      totalFocusMs: 52 * 60 * 1000,
      totalDistractedMs: 8 * 60 * 1000,
      distractions: [
        {
          id: uid('dist'),
          sessionId: 'demo',
          startTime: now - 3.5 * 3600 * 1000,
          endTime: now - 3.5 * 3600 * 1000 + 8 * 60 * 1000,
          durationMs: 8 * 60 * 1000,
          focusTimeBeforeMs: 30 * 60 * 1000,
          category: 'Phone' as const,
          notes: 'Checked incoming message',
        },
      ],
      focusQuality: 87,
      notes: 'Deep evening concentration by candlelight.',
      completed: true,
      isDemo: true,
    },
    {
      id: uid('sess'),
      name: 'Midnight Deep Work',
      taskTitle: 'Refine Observatory Architecture',
      mode: 'countdown' as const,
      theme: 'antique_library' as const,
      startTime: now - 28 * 3600 * 1000,
      expectedEndTime: now - 26.5 * 3600 * 1000,
      actualEndTime: now - 26.5 * 3600 * 1000,
      targetDurationMs: 90 * 60 * 1000,
      pausedTotalMs: 0,
      totalFocusMs: 85 * 60 * 1000,
      totalDistractedMs: 5 * 60 * 1000,
      distractions: [
        {
          id: uid('dist'),
          sessionId: 'demo2',
          startTime: now - 27.3 * 3600 * 1000,
          endTime: now - 27.3 * 3600 * 1000 + 5 * 60 * 1000,
          durationMs: 5 * 60 * 1000,
          focusTimeBeforeMs: 42 * 60 * 1000,
          category: 'Daydreaming' as const,
          notes: 'Drifted off briefly',
        },
      ],
      focusQuality: 94,
      notes: 'Unbroken flow after midnight.',
      completed: true,
      isDemo: true,
    },
  ];

  const demoActivities = [
    {
      id: uid('act'),
      date: today,
      startTime: '07:30',
      endTime: '08:15',
      durationMinutes: 45,
      category: 'Personal care',
      subcategory: 'Morning Ritual',
      notes: 'Skincare, espresso, and quiet reading.',
      mood: 'Serene',
      energyLevel: 7,
      productivityRating: 8,
      tags: ['ritual', 'morning'],
      isDemo: true,
    },
    {
      id: uid('act'),
      date: today,
      startTime: '09:00',
      endTime: '11:30',
      durationMinutes: 150,
      category: 'Working',
      subcategory: 'Deep Craft',
      notes: 'Primary morning focus block.',
      mood: 'Focused',
      energyLevel: 8,
      productivityRating: 9,
      tags: ['deep-work'],
      isDemo: true,
    },
    {
      id: uid('act'),
      date: today,
      startTime: '12:30',
      endTime: '13:15',
      durationMinutes: 45,
      category: 'Eating',
      subcategory: 'Midday Meal',
      notes: 'Slow lunch away from screens.',
      mood: 'Calm',
      energyLevel: 7,
      productivityRating: 6,
      tags: ['nourishment'],
      isDemo: true,
    },
    {
      id: uid('act'),
      date: today,
      startTime: '17:30',
      endTime: '18:30',
      durationMinutes: 60,
      category: 'Reading',
      subcategory: 'Philosophy',
      notes: 'Read 34 pages in the study.',
      mood: 'Contemplative',
      energyLevel: 6,
      productivityRating: 8,
      tags: ['library'],
      isDemo: true,
    },
  ];

  const demoTasks = [
    {
      id: uid('task'),
      title: 'Annotate Thesis Chapter III',
      scope: 'daily' as const,
      priority: 'high' as const,
      deadline: today,
      category: 'Studying',
      estimatedMinutes: 60,
      actualMinutes: 52,
      completed: true,
      completedAt: today,
      recurring: 'none' as const,
      subtasks: [
        { id: uid('sub'), title: 'Highlight primary citations', completed: true },
        { id: uid('sub'), title: 'Draft margin commentary', completed: true },
      ],
      notes: 'Link directly to evening focus session.',
      reminderTime: '19:00',
      createdAt: yesterday,
      isDemo: true,
    },
    {
      id: uid('task'),
      title: 'Curate Weekly Reading List',
      scope: 'weekly' as const,
      priority: 'medium' as const,
      deadline: dateOffsetISO(3),
      category: 'Reading',
      estimatedMinutes: 45,
      actualMinutes: 0,
      completed: false,
      completedAt: null,
      recurring: 'weekly' as const,
      subtasks: [
        { id: uid('sub'), title: 'Select two essays', completed: false },
      ],
      notes: 'Keep evenings analog after 10 PM.',
      reminderTime: '20:00',
      createdAt: twoDaysAgo,
      isDemo: true,
    },
  ];

  const demoHabits = [
    { id: h1, name: 'Candlelit Evening Reading', frequency: 'daily' as const, category: 'Reading', targetCount: 1, reminderTime: '21:30', createdAt: twoDaysAgo, isDemo: true },
    { id: h2, name: 'Nocturnal Skincare Ritual', frequency: 'daily' as const, category: 'Skincare', targetCount: 1, reminderTime: '22:30', createdAt: twoDaysAgo, isDemo: true },
    { id: h3, name: '2L Still Water', frequency: 'daily' as const, category: 'Health', targetCount: 1, reminderTime: '16:00', createdAt: twoDaysAgo, isDemo: true },
  ];

  const demoHabitLogs = [
    { id: uid('hl'), habitId: h1, date: today, completed: true, count: 1 },
    { id: uid('hl'), habitId: h1, date: yesterday, completed: true, count: 1 },
    { id: uid('hl'), habitId: h1, date: twoDaysAgo, completed: true, count: 1 },
    { id: uid('hl'), habitId: h2, date: yesterday, completed: true, count: 1 },
    { id: uid('hl'), habitId: h3, date: today, completed: true, count: 1 },
  ];

  const demoMoods = [
    {
      id: uid('mood'),
      date: today,
      timestamp: now - 2 * 3600 * 1000,
      mood: 'Serene & Focused',
      emotionalState: 'Composed',
      stressLevel: 3,
      anxietyLevel: 2,
      motivation: 8,
      energy: 7,
      mentalClarity: 9,
      notes: 'Quiet rain outside; steady mental clarity.',
      isDemo: true,
    },
    {
      id: uid('mood'),
      date: yesterday,
      timestamp: now - 26 * 3600 * 1000,
      mood: 'Melancholic but Creative',
      emotionalState: 'Reflective',
      stressLevel: 4,
      anxietyLevel: 3,
      motivation: 7,
      energy: 6,
      mentalClarity: 8,
      notes: 'Channelled quietness into writing.',
      isDemo: true,
    },
  ];

  const demoJournals = [
    {
      id: uid('jrn'),
      date: today,
      createdAt: now - 3600 * 1000,
      type: 'Evening Journal' as const,
      title: 'Notes from the Velvet Study',
      content:
        'Spent an unhurried evening in deep study. Notice how much sharper my attention becomes once the lamps are dimmed and notifications are banished. Tomorrow I shall guard the first two hours of morning with the same discipline.',
      mood: 'Serene & Focused',
      tags: ['sanctuary', 'discipline', 'evening'],
      isDemo: true,
    },
  ];

  const demoHealth = [
    {
      id: uid('hlth'),
      date: today,
      sleepHours: 7.5,
      sleepQuality: 8,
      waterMl: 2100,
      mealsNotes: 'Warm soup, roasted vegetables, herbal tea.',
      exerciseMinutes: 35,
      walkingSteps: 6400,
      restMinutes: 40,
      skincareDone: true,
      personalCareNotes: 'Evening serum & cold water rinse.',
      customGoalNotes: 'No caffeine after 15:00.',
      isDemo: true,
    },
  ];

  const demoLearning = [
    {
      id: uid('lrn'),
      date: today,
      subject: 'Classical Aesthetics',
      minutesSpent: 75,
      topicCompleted: 'Sublime & Romanticism',
      bookTitle: 'The Birth of Tragedy',
      pagesRead: 34,
      courseName: 'Independent Study',
      skillLearned: 'Comparative textual annotation',
      isRevision: false,
      notes: 'Rich parallels with gothic architecture.',
      isDemo: true,
    },
  ];

  const demoDigitalLife = [
    {
      id: uid('dig'),
      date: today,
      socialMediaMinutes: 18,
      entertainmentMinutes: 35,
      gamingMinutes: 0,
      browsingMinutes: 22,
      digitalDistractionsCount: 2,
      screenTimeTotalMinutes: 210,
      appNotes: 'Kept social feeds under 20 minutes.',
      isDemo: true,
    },
  ];

  const demoFinances = [
    {
      id: uid('fin'),
      date: today,
      type: 'expense' as const,
      amount: 28,
      category: 'Books & Stationery',
      description: 'Fountain pen ink & archival notebook',
      isDemo: true,
    },
    {
      id: uid('fin'),
      date: yesterday,
      type: 'savings' as const,
      amount: 250,
      category: 'Sanctuary Reserve',
      description: 'Monthly automated reserve',
      isDemo: true,
    },
  ];

  const demoGrowth = [
    {
      id: uid('grw'),
      date: today,
      title: '100 Hours of Unbroken Deep Study',
      type: 'goal' as const,
      status: 'active' as const,
      targetDate: dateOffsetISO(30),
      progress: 42,
      thingsLearned: 'Distraction intervals drop sharply when phone is in another room.',
      thingsImproved: 'Evening wind-down consistency.',
      thingsToChange: 'Eliminate mid-afternoon aimless browsing.',
      notes: 'Measured purely by verified focus sessions.',
      isDemo: true,
    },
  ];

  return {
    sessions: demoSessions,
    activities: demoActivities,
    tasks: demoTasks,
    habits: demoHabits,
    habitLogs: demoHabitLogs,
    moods: demoMoods,
    journals: demoJournals,
    health: demoHealth,
    learning: demoLearning,
    digitalLife: demoDigitalLife,
    finances: demoFinances,
    growth: demoGrowth,
  };
}

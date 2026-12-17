import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  AlarmItem,
  AlarmSoundId,
  ActiveTimerState,
  ActivityEntry,
  DigitalLifeEntry,
  DistractionCategory,
  DistractionInterval,
  FinanceEntry,
  FocusSession,
  GrowthEntry,
  HabitItem,
  HabitLog,
  HealthEntry,
  InsightsCategory,
  JournalEntry,
  LearningEntry,
  MoodEntry,
  MoreChamber,
  NocturneDatabase,
  PrimaryNav,
  StopwatchLap,
  TaskItem,
  TimerMode,
  TimerTheme,
  UserSettings,
} from '../types/nocturne';
import {
  clearActiveTimer,
  createEmptyDatabase,
  importDatabaseJSON,
  loadActiveTimer,
  loadDatabase,
  saveActiveTimer,
  saveDatabaseKey,
  wipeAllDatabaseData,
} from '../db/storage';
import { audioEngine, sendSystemNotification } from '../utils/audio';
import { uid } from '../utils/time';

interface StartTimerConfig {
  name: string;
  taskId?: string;
  taskTitle?: string;
  mode: TimerMode;
  durationMs: number | null;
  customStartTime?: number;
  customEndTime?: number;
  theme?: TimerTheme;
  overtimeEnabled?: boolean;
}

interface UndoItem {
  id: string;
  label: string;
  restore: () => void;
}

interface NocturneContextValue {
  db: NocturneDatabase;
  loaded: boolean;
  nav: PrimaryNav;
  setNav: (nav: PrimaryNav) => void;
  moreChamber: MoreChamber;
  setMoreChamber: (c: MoreChamber) => void;
  openChamber: (c: MoreChamber) => void;
  insightsCategory: InsightsCategory;
  setInsightsCategory: (c: InsightsCategory) => void;

  activeTimer: ActiveTimerState | null;
  lastCompletedSession: FocusSession | null;
  clearLastCompletedSession: () => void;
  nowMs: number;
  isFullscreenFocus: boolean;
  setIsFullscreenFocus: (v: boolean) => void;
  ringingAlarmLabel: string | null;
  dismissAlarm: () => void;
  snoozeAlarm: (minutes?: number) => void;
  undoToast: UndoItem | null;
  triggerUndo: () => void;
  dismissUndo: () => void;

  // Timer Actions
  startFocusTimer: (config: StartTimerConfig) => void;
  pauseFocusTimer: () => void;
  resumeFocusTimer: () => void;
  restartFocusTimer: () => void;
  recordLap: (label?: string) => void;
  updateSessionNotes: (notes: string) => void;
  flagDistraction: (category?: DistractionCategory, notes?: string) => void;
  updateActiveDistractionMeta: (category: DistractionCategory, notes: string) => void;
  resumeFromDistraction: () => void;
  endFocusTimer: (notes?: string) => FocusSession | null;
  discardActiveTimer: () => void;
  startFocusWithTask: (task: TaskItem) => void;

  // CRUD helpers
  updateSettings: (patch: Partial<UserSettings>) => void;
  addSession: (s: FocusSession) => void;
  updateSession: (s: FocusSession) => void;
  deleteSession: (id: string) => void;

  addActivity: (a: ActivityEntry) => void;
  updateActivity: (a: ActivityEntry) => void;
  deleteActivity: (id: string) => void;

  addTask: (t: TaskItem) => void;
  updateTask: (t: TaskItem) => void;
  deleteTask: (id: string) => void;

  addHabit: (h: HabitItem) => void;
  deleteHabit: (id: string) => void;
  toggleHabitLog: (habitId: string, date: string) => void;

  addMood: (m: MoodEntry) => void;
  deleteMood: (id: string) => void;

  addJournal: (j: JournalEntry) => void;
  updateJournal: (j: JournalEntry) => void;
  deleteJournal: (id: string) => void;

  upsertHealth: (h: HealthEntry) => void;
  deleteHealth: (id: string) => void;

  addLearning: (l: LearningEntry) => void;
  deleteLearning: (id: string) => void;

  addDigitalLife: (d: DigitalLifeEntry) => void;
  deleteDigitalLife: (id: string) => void;

  addFinance: (f: FinanceEntry) => void;
  deleteFinance: (id: string) => void;

  addGrowth: (g: GrowthEntry) => void;
  updateGrowth: (g: GrowthEntry) => void;
  deleteGrowth: (id: string) => void;

  addAlarm: (a: AlarmItem) => void;
  updateAlarm: (a: AlarmItem) => void;
  deleteAlarm: (id: string) => void;

  importBackup: (rawJson: string, mode: 'replace' | 'merge') => Promise<{ ok: boolean; error?: string }>;
  wipeAllData: () => Promise<void>;
}

const NocturneContext = createContext<NocturneContextValue | null>(null);

function normalizeRestoredTimer(raw: ActiveTimerState | null): ActiveTimerState | null {
  if (!raw) return null;
  return {
    ...raw,
    laps: Array.isArray(raw.laps) ? raw.laps : [],
    sessionNotes: raw.sessionNotes || '',
    overtimeEnabled: Boolean(raw.overtimeEnabled || raw.mode === 'overtime'),
  };
}

export const NocturneProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [db, setDb] = useState<NocturneDatabase>(createEmptyDatabase);
  const [loaded, setLoaded] = useState(false);
  const [nav, setNav] = useState<PrimaryNav>('home');
  const [moreChamber, setMoreChamber] = useState<MoreChamber>('menu');
  const [insightsCategory, setInsightsCategory] = useState<InsightsCategory>('productivity');

  const [activeTimer, setActiveTimer] = useState<ActiveTimerState | null>(() =>
    normalizeRestoredTimer(loadActiveTimer())
  );
  const [lastCompletedSession, setLastCompletedSession] = useState<FocusSession | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [isFullscreenFocus, setIsFullscreenFocus] = useState(false);
  const [ringingAlarmLabel, setRingingAlarmLabel] = useState<string | null>(null);
  const [undoToast, setUndoToast] = useState<UndoItem | null>(null);

  const wakeLockRef = useRef<WakeLockSentinel | null>(null);
  const lastAlarmMinuteRef = useRef<string>('');
  const ringingAlarmMetaRef = useRef<{ label: string; sound: AlarmSoundId } | null>(null);
  const snoozedAlarmsRef = useRef<{ id: string; label: string; sound: AlarmSoundId; triggerAtMs: number }[]>([]);
  const savedSessionIdsRef = useRef<Set<string>>(new Set());
  const undoTimerRef = useRef<number | null>(null);
  const dbRef = useRef<NocturneDatabase>(db);

  // Monotonic + wall-clock hybrid anchors
  const wallAnchorRef = useRef<number>(Date.now());
  const monoAnchorRef = useRef<number>(
    typeof performance !== 'undefined' ? performance.now() : 0
  );

  const getAccurateNow = useCallback((): number => {
    const wallNow = Date.now();
    if (typeof performance === 'undefined') return wallNow;
    const monoNow = performance.now();
    const monoProjected = wallAnchorRef.current + (monoNow - monoAnchorRef.current);
    // If OS sleep/background caused > 1.5s divergence, re-anchor to wall clock
    if (Math.abs(wallNow - monoProjected) > 1500) {
      wallAnchorRef.current = wallNow;
      monoAnchorRef.current = monoNow;
      return wallNow;
    }
    return Math.round(monoProjected);
  }, []);

  useEffect(() => {
    loadDatabase().then((data) => {
      dbRef.current = data;
      setDb(data);
      data.sessions.forEach((s) => savedSessionIdsRef.current.add(s.id));
      setLoaded(true);
    });
  }, []);

  useEffect(() => {
    saveActiveTimer(activeTimer);
  }, [activeTimer]);

  // Accurate monotonic tick + instant snap on visibility restore
  useEffect(() => {
    const syncClock = () => {
      wallAnchorRef.current = Date.now();
      if (typeof performance !== 'undefined') {
        monoAnchorRef.current = performance.now();
      }
      setNowMs(Date.now());
    };
    const interval = window.setInterval(() => {
      setNowMs(getAccurateNow());
    }, 150);
    document.addEventListener('visibilitychange', syncClock);
    window.addEventListener('focus', syncClock);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', syncClock);
      window.removeEventListener('focus', syncClock);
    };
  }, [getAccurateNow]);

  // Screen Wake Lock during active focus
  useEffect(() => {
    const shouldLock =
      db.settings.keepScreenAwake &&
      activeTimer &&
      (activeTimer.status === 'running' || activeTimer.status === 'distracted');

    if (shouldLock && 'wakeLock' in navigator) {
      navigator.wakeLock
        .request('screen')
        .then((sentinel) => {
          wakeLockRef.current = sentinel;
        })
        .catch(() => {});
    } else if (!shouldLock && wakeLockRef.current) {
      wakeLockRef.current.release().catch(() => {});
      wakeLockRef.current = null;
    }

    return () => {
      if (wakeLockRef.current) {
        wakeLockRef.current.release().catch(() => {});
        wakeLockRef.current = null;
      }
    };
  }, [activeTimer?.status, db.settings.keepScreenAwake]);

  const persistKey = useCallback(
    <K extends keyof NocturneDatabase>(
      key: K,
      updater: (prev: NocturneDatabase[K]) => NocturneDatabase[K]
    ) => {
      const nextVal = updater(dbRef.current[key]);
      dbRef.current = { ...dbRef.current, [key]: nextVal };
      setDb((prev) => ({ ...prev, [key]: nextVal }));
      void saveDatabaseKey(key, nextVal);
    },
    []
  );

  const showUndo = useCallback((label: string, restore: () => void) => {
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    setUndoToast({ id: uid('undo'), label, restore });
    undoTimerRef.current = window.setTimeout(() => {
      setUndoToast(null);
    }, 8000);
  }, []);

  const triggerUndo = useCallback(() => {
    if (!undoToast) return;
    undoToast.restore();
    setUndoToast(null);
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
  }, [undoToast]);

  const dismissUndo = useCallback(() => {
    setUndoToast(null);
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
  }, []);

  const archiveTimerSession = useCallback(
    (timer: ActiveTimerState, endEpoch: number, overrideNotes?: string): FocusSession | null => {
      if (savedSessionIdsRef.current.has(timer.sessionId)) {
        return null;
      }
      savedSessionIdsRef.current.add(timer.sessionId);

      const finalDistractions = [...timer.distractions];
      if (timer.status === 'distracted' && timer.activeDistractionStart) {
        const dDur = Math.max(0, endEpoch - timer.activeDistractionStart);
        const priorDist = finalDistractions.reduce((a, d) => a + d.durationMs, 0);
        finalDistractions.push({
          id: uid('dist'),
          sessionId: timer.sessionId,
          startTime: timer.activeDistractionStart,
          endTime: endEpoch,
          durationMs: dDur,
          focusTimeBeforeMs: Math.max(
            0,
            timer.activeDistractionStart - timer.startTime - timer.pausedTotalMs - priorDist
          ),
          category: timer.activeDistractionCategory,
          notes: timer.activeDistractionNotes,
        });
      }

      let pausedTotalMs = timer.pausedTotalMs;
      if (timer.status === 'paused' && timer.pausedAt) {
        pausedTotalMs += Math.max(0, endEpoch - timer.pausedAt);
      }

      const totalDistractedMs = finalDistractions.reduce((acc, d) => acc + d.durationMs, 0);
      const totalFocusMs = Math.max(0, endEpoch - timer.startTime - pausedTotalMs - totalDistractedMs);
      const overtimeMs =
        timer.overtimeEnabled && timer.expectedEndTime !== null && endEpoch > timer.expectedEndTime
          ? endEpoch - timer.expectedEndTime
          : 0;
      const activeSpan = totalFocusMs + totalDistractedMs;
      const focusQuality = activeSpan > 0 ? Math.round((totalFocusMs / activeSpan) * 100) : 100;

      const session: FocusSession = {
        id: timer.sessionId,
        name: timer.name,
        taskId: timer.taskId,
        taskTitle: timer.taskTitle,
        mode: timer.mode,
        theme: timer.theme,
        startTime: timer.startTime,
        expectedEndTime: timer.expectedEndTime,
        actualEndTime: endEpoch,
        targetDurationMs: timer.targetDurationMs,
        pausedTotalMs,
        totalFocusMs,
        totalDistractedMs,
        overtimeMs,
        laps: timer.laps,
        distractions: finalDistractions,
        focusQuality,
        notes: overrideNotes !== undefined ? overrideNotes : timer.sessionNotes,
        completed: true,
      };

      persistKey('sessions', (prev) => {
        if (prev.some((s) => s.id === session.id)) return prev;
        return [session, ...prev];
      });

      if (timer.taskId) {
        const addedMins = Math.round(totalFocusMs / 60000);
        persistKey('tasks', (prev) =>
          prev.map((t) =>
            t.id === timer.taskId ? { ...t, actualMinutes: t.actualMinutes + addedMins } : t
          )
        );
      }

      return session;
    },
    [persistKey]
  );

  // Watch timer target completion (Countdown, Overtime, or Stopwatch with optional target)
  useEffect(() => {
    if (!activeTimer) return;
    if (
      activeTimer.status === 'running' &&
      activeTimer.expectedEndTime !== null &&
      !activeTimer.alarmFired &&
      nowMs >= activeTimer.expectedEndTime
    ) {
      if (activeTimer.mode === 'overtime' || activeTimer.overtimeEnabled) {
        // Play chime once / notify, continue running into overtime
        setActiveTimer((prev) => (prev ? { ...prev, alarmFired: true } : null));
        audioEngine.playOnce(db.settings.alarmSound, db.settings.alarmVolume);
        if (db.settings.enableVibration && 'vibrate' in navigator) {
          try {
            navigator.vibrate([220, 120, 220]);
          } catch {}
        }
        if (db.settings.enableSystemNotifications) {
          sendSystemNotification(
            'NOCTURNE — Target Reached (Overtime Active)',
            `"${activeTimer.name}" reached zero and continues in overtime.`
          );
        }
      } else if (activeTimer.mode === 'stopwatch') {
        // Optional target duration on stopwatch
        setActiveTimer((prev) => (prev ? { ...prev, alarmFired: true } : null));
        audioEngine.playOnce(db.settings.alarmSound, db.settings.alarmVolume);
        if (db.settings.enableSystemNotifications) {
          sendSystemNotification(
            'NOCTURNE — Stopwatch Target Reached',
            `"${activeTimer.name}" reached its target duration.`
          );
        }
      } else {
        // Standard Countdown completion -> auto-save & show completion screen
        const completedEpoch = activeTimer.expectedEndTime;
        const saved = archiveTimerSession(activeTimer, completedEpoch);
        if (saved) setLastCompletedSession(saved);
        setActiveTimer((prev) =>
          prev ? { ...prev, status: 'completed', alarmFired: true } : null
        );
        setRingingAlarmLabel(`Vigil Complete: ${activeTimer.name}`);
        audioEngine.startAlarmLoop(
          db.settings.alarmSound,
          db.settings.alarmVolume,
          db.settings.gradualEscalation,
          db.settings.enableVibration
        );
        if (db.settings.enableSystemNotifications) {
          sendSystemNotification(
            'NOCTURNE — The Eternal Hour',
            `Your session "${activeTimer.name}" has concluded.`
          );
        }
      }
    }
  }, [activeTimer, nowMs, db.settings, archiveTimerSession]);

  // Recurring & snoozed alarms check
  useEffect(() => {
    const triggerAlarm = (label: string, sound: AlarmSoundId) => {
      ringingAlarmMetaRef.current = { label, sound };
      setRingingAlarmLabel(label);
      audioEngine.startAlarmLoop(
        sound,
        db.settings.alarmVolume,
        db.settings.gradualEscalation,
        db.settings.enableVibration
      );
      if (db.settings.enableSystemNotifications) {
        sendSystemNotification('NOCTURNE — Sanctuary Alarm', label);
      }
    };

    const timer = window.setInterval(() => {
      const nowEpoch = Date.now();
      const dueSnoozeIndex = snoozedAlarmsRef.current.findIndex((s) => nowEpoch >= s.triggerAtMs);
      if (dueSnoozeIndex !== -1) {
        const [due] = snoozedAlarmsRef.current.splice(dueSnoozeIndex, 1);
        triggerAlarm(due.label, due.sound);
        return;
      }

      const d = new Date(nowEpoch);
      const hhmm = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(
        2,
        '0'
      )}`;
      const day = d.getDay();
      if (lastAlarmMinuteRef.current === hhmm) return;
      const match = db.alarms.find(
        (a) =>
          a.enabled &&
          a.time === hhmm &&
          (a.recurringDays.length === 0 || a.recurringDays.includes(day))
      );
      if (match) {
        lastAlarmMinuteRef.current = hhmm;
        triggerAlarm(match.label, match.sound);
      }
    }, 5000);
    return () => clearInterval(timer);
  }, [db.alarms, db.settings]);

  const dismissAlarm = useCallback(() => {
    audioEngine.stopAlarm();
    setRingingAlarmLabel(null);
    ringingAlarmMetaRef.current = null;
    if (activeTimer?.status === 'completed') {
      setActiveTimer(null);
      clearActiveTimer();
    }
  }, [activeTimer?.status]);

  const snoozeAlarm = useCallback(
    (minutes = 5) => {
      audioEngine.stopAlarm();
      setRingingAlarmLabel(null);
      const now = getAccurateNow();
      if (activeTimer && activeTimer.status === 'completed') {
        ringingAlarmMetaRef.current = null;
        // Start a fresh snooze extension session
        const nextId = uid('sess');
        setActiveTimer({
          ...activeTimer,
          sessionId: nextId,
          status: 'running',
          startTime: now,
          expectedEndTime: now + minutes * 60 * 1000,
          targetDurationMs: minutes * 60 * 1000,
          pausedAt: null,
          pausedTotalMs: 0,
          distractions: [],
          activeDistractionStart: null,
          alarmFired: false,
        });
        setLastCompletedSession(null);
      } else if (ringingAlarmMetaRef.current) {
        const meta = ringingAlarmMetaRef.current;
        ringingAlarmMetaRef.current = null;
        snoozedAlarmsRef.current.push({
          id: uid('snooze'),
          label: `${meta.label} (Snoozed)`,
          sound: meta.sound,
          triggerAtMs: Date.now() + minutes * 60 * 1000,
        });
      }
    },
    [activeTimer, getAccurateNow]
  );

  const openChamber = useCallback((chamber: MoreChamber) => {
    setMoreChamber(chamber);
    setNav('more');
  }, []);

  const clearLastCompletedSession = useCallback(() => {
    setLastCompletedSession(null);
  }, []);

  const startFocusTimer = useCallback(
    (config: StartTimerConfig) => {
      audioEngine.stopAlarm();
      setRingingAlarmLabel(null);
      setLastCompletedSession(null);
      const now = config.customStartTime ?? Date.now();
      wallAnchorRef.current = now;
      if (typeof performance !== 'undefined') monoAnchorRef.current = performance.now();

      let expectedEndTime: number | null = null;
      if (
        (config.mode === 'countdown' || config.mode === 'overtime') &&
        config.durationMs
      ) {
        expectedEndTime = now + config.durationMs;
      } else if (config.mode === 'stopwatch' && config.durationMs && config.durationMs > 0) {
        expectedEndTime = now + config.durationMs;
      } else if (config.mode === 'custom_window' && config.customEndTime) {
        expectedEndTime = config.customEndTime;
      }

      const next: ActiveTimerState = {
        sessionId: uid('sess'),
        name: config.name.trim() || 'Sanctuary Vigil',
        taskId: config.taskId,
        taskTitle: config.taskTitle,
        mode: config.mode,
        theme: config.theme || db.settings.timerTheme,
        status: 'running',
        startTime: now,
        expectedEndTime,
        targetDurationMs:
          expectedEndTime !== null ? Math.max(1000, expectedEndTime - now) : config.durationMs,
        pausedAt: null,
        pausedTotalMs: 0,
        distractions: [],
        activeDistractionStart: null,
        activeDistractionCategory: 'Phone',
        activeDistractionNotes: '',
        laps: [],
        sessionNotes: '',
        alarmFired: false,
        overtimeEnabled: config.mode === 'overtime' || Boolean(config.overtimeEnabled),
      };
      setActiveTimer(next);
      setNowMs(now);
    },
    [db.settings.timerTheme]
  );

  const pauseFocusTimer = useCallback(() => {
    const now = getAccurateNow();
    setActiveTimer((prev) => {
      if (!prev || prev.status !== 'running') return prev;
      return { ...prev, status: 'paused', pausedAt: now };
    });
  }, [getAccurateNow]);

  const resumeFocusTimer = useCallback(() => {
    const now = getAccurateNow();
    setActiveTimer((prev) => {
      if (!prev || prev.status !== 'paused' || !prev.pausedAt) return prev;
      const pauseDelta = Math.max(0, now - prev.pausedAt);
      return {
        ...prev,
        status: 'running',
        pausedAt: null,
        pausedTotalMs: prev.pausedTotalMs + pauseDelta,
        expectedEndTime: prev.expectedEndTime !== null ? prev.expectedEndTime + pauseDelta : null,
      };
    });
  }, [getAccurateNow]);

  const restartFocusTimer = useCallback(() => {
    audioEngine.stopAlarm();
    setRingingAlarmLabel(null);
    setLastCompletedSession(null);
    const now = Date.now();
    wallAnchorRef.current = now;
    if (typeof performance !== 'undefined') monoAnchorRef.current = performance.now();

    setActiveTimer((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        sessionId: uid('sess'),
        status: 'running',
        startTime: now,
        expectedEndTime: prev.targetDurationMs ? now + prev.targetDurationMs : null,
        pausedAt: null,
        pausedTotalMs: 0,
        distractions: [],
        activeDistractionStart: null,
        laps: [],
        alarmFired: false,
      };
    });
    setNowMs(now);
  }, []);

  const recordLap = useCallback(
    (label?: string) => {
      const now = getAccurateNow();
      setActiveTimer((prev) => {
        if (!prev || prev.status !== 'running') return prev;
        const priorDistracted = prev.distractions.reduce((a, d) => a + d.durationMs, 0);
        const splitMs = Math.max(0, now - prev.startTime - prev.pausedTotalMs - priorDistracted);
        const lastSplit = prev.laps.length > 0 ? prev.laps[prev.laps.length - 1].splitMs : 0;
        const nextLap: StopwatchLap = {
          id: uid('lap'),
          index: prev.laps.length + 1,
          splitMs,
          lapMs: Math.max(0, splitMs - lastSplit),
          timestamp: now,
          label,
        };
        return { ...prev, laps: [...prev.laps, nextLap] };
      });
    },
    [getAccurateNow]
  );

  const updateSessionNotes = useCallback((notes: string) => {
    setActiveTimer((prev) => (prev ? { ...prev, sessionNotes: notes } : null));
  }, []);

  const flagDistraction = useCallback(
    (category: DistractionCategory = 'Phone', notes = '') => {
      const now = getAccurateNow();
      setActiveTimer((prev) => {
        if (!prev || prev.status === 'distracted' || prev.status === 'completed') return prev;
        let pausedTotalMs = prev.pausedTotalMs;
        let expectedEndTime = prev.expectedEndTime;
        if (prev.status === 'paused' && prev.pausedAt) {
          const d = Math.max(0, now - prev.pausedAt);
          pausedTotalMs += d;
          if (expectedEndTime !== null) expectedEndTime += d;
        }
        return {
          ...prev,
          status: 'distracted',
          pausedAt: null,
          pausedTotalMs,
          expectedEndTime,
          activeDistractionStart: now,
          activeDistractionCategory: category,
          activeDistractionNotes: notes,
        };
      });
    },
    [getAccurateNow]
  );

  const updateActiveDistractionMeta = useCallback(
    (category: DistractionCategory, notes: string) => {
      setActiveTimer((prev) =>
        prev
          ? {
              ...prev,
              activeDistractionCategory: category,
              activeDistractionNotes: notes,
            }
          : null
      );
    },
    []
  );

  const resumeFromDistraction = useCallback(() => {
    const now = getAccurateNow();
    setActiveTimer((prev) => {
      if (!prev || prev.status !== 'distracted' || !prev.activeDistractionStart) return prev;
      const distDuration = Math.max(0, now - prev.activeDistractionStart);
      const priorDistracted = prev.distractions.reduce((acc, d) => acc + d.durationMs, 0);
      const focusTimeBeforeMs = Math.max(
        0,
        prev.activeDistractionStart - prev.startTime - prev.pausedTotalMs - priorDistracted
      );

      const newInterval: DistractionInterval = {
        id: uid('dist'),
        sessionId: prev.sessionId,
        startTime: prev.activeDistractionStart,
        endTime: now,
        durationMs: distDuration,
        focusTimeBeforeMs,
        category: prev.activeDistractionCategory,
        notes: prev.activeDistractionNotes,
      };

      const nextExpectedEnd =
        prev.expectedEndTime !== null ? prev.expectedEndTime + distDuration : null;

      return {
        ...prev,
        status: 'running',
        expectedEndTime: nextExpectedEnd,
        distractions: [...prev.distractions, newInterval],
        activeDistractionStart: null,
        activeDistractionNotes: '',
      };
    });
  }, [getAccurateNow]);

  const endFocusTimer = useCallback(
    (notes?: string): FocusSession | null => {
      if (!activeTimer) return null;
      audioEngine.stopAlarm();
      setRingingAlarmLabel(null);
      const now = getAccurateNow();
      const saved = archiveTimerSession(activeTimer, now, notes);
      if (saved) setLastCompletedSession(saved);
      setActiveTimer(null);
      clearActiveTimer();
      setIsFullscreenFocus(false);
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }
      return saved;
    },
    [activeTimer, archiveTimerSession, getAccurateNow]
  );

  const discardActiveTimer = useCallback(() => {
    audioEngine.stopAlarm();
    setRingingAlarmLabel(null);
    setActiveTimer(null);
    clearActiveTimer();
    setIsFullscreenFocus(false);
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
  }, []);

  const startFocusWithTask = useCallback(
    (task: TaskItem) => {
      startFocusTimer({
        name: task.title,
        taskId: task.id,
        taskTitle: task.title,
        mode: 'countdown',
        durationMs: (task.estimatedMinutes || 25) * 60 * 1000,
      });
      setNav('focus');
    },
    [startFocusTimer]
  );

  const updateSettings = useCallback(
    (patch: Partial<UserSettings>) => {
      const sanitized: Partial<UserSettings> = { ...patch };
      if (typeof sanitized.dailyFocusGoalMinutes === 'number' && !Number.isNaN(sanitized.dailyFocusGoalMinutes)) {
        sanitized.dailyFocusGoalMinutes = Math.max(1, Math.round(sanitized.dailyFocusGoalMinutes));
      }
      if (typeof sanitized.weeklyFocusGoalMinutes === 'number' && !Number.isNaN(sanitized.weeklyFocusGoalMinutes)) {
        sanitized.weeklyFocusGoalMinutes = Math.max(1, Math.round(sanitized.weeklyFocusGoalMinutes));
      }
      if (typeof sanitized.dailyTaskGoal === 'number' && !Number.isNaN(sanitized.dailyTaskGoal)) {
        sanitized.dailyTaskGoal = Math.max(1, Math.round(sanitized.dailyTaskGoal));
      }
      if (typeof sanitized.monthlyBudgetLimit === 'number' && !Number.isNaN(sanitized.monthlyBudgetLimit)) {
        sanitized.monthlyBudgetLimit = Math.max(0, sanitized.monthlyBudgetLimit);
      }
      persistKey('settings', (prev) => ({ ...prev, ...sanitized }));
    },
    [persistKey]
  );

  const addSession = useCallback(
    (s: FocusSession) => persistKey('sessions', (prev) => [s, ...prev]),
    [persistKey]
  );
  const updateSession = useCallback(
    (s: FocusSession) =>
      persistKey('sessions', (prev) => prev.map((x) => (x.id === s.id ? s : x))),
    [persistKey]
  );
  const deleteSession = useCallback(
    (id: string) => {
      const target = db.sessions.find((x) => x.id === id);
      persistKey('sessions', (prev) => prev.filter((x) => x.id !== id));
      if (target) {
        showUndo(`Removed session "${target.name}"`, () =>
          persistKey('sessions', (prev) => [target, ...prev])
        );
      }
    },
    [db.sessions, persistKey, showUndo]
  );

  const addActivity = useCallback(
    (a: ActivityEntry) => persistKey('activities', (prev) => [a, ...prev]),
    [persistKey]
  );
  const updateActivity = useCallback(
    (a: ActivityEntry) =>
      persistKey('activities', (prev) => prev.map((x) => (x.id === a.id ? a : x))),
    [persistKey]
  );
  const deleteActivity = useCallback(
    (id: string) => {
      const target = db.activities.find((x) => x.id === id);
      persistKey('activities', (prev) => prev.filter((x) => x.id !== id));
      if (target) {
        showUndo(`Removed "${target.category}"`, () =>
          persistKey('activities', (prev) => [target, ...prev])
        );
      }
    },
    [db.activities, persistKey, showUndo]
  );

  const addTask = useCallback(
    (t: TaskItem) => persistKey('tasks', (prev) => [t, ...prev]),
    [persistKey]
  );
  const updateTask = useCallback(
    (t: TaskItem) =>
      persistKey('tasks', (prev) => prev.map((x) => (x.id === t.id ? t : x))),
    [persistKey]
  );
  const deleteTask = useCallback(
    (id: string) => {
      const target = db.tasks.find((x) => x.id === id);
      persistKey('tasks', (prev) => prev.filter((x) => x.id !== id));
      if (target) {
        showUndo(`Removed task "${target.title}"`, () =>
          persistKey('tasks', (prev) => [target, ...prev])
        );
      }
    },
    [db.tasks, persistKey, showUndo]
  );

  const addHabit = useCallback(
    (h: HabitItem) => persistKey('habits', (prev) => [h, ...prev]),
    [persistKey]
  );
  const deleteHabit = useCallback(
    (id: string) => {
      const target = db.habits.find((x) => x.id === id);
      const targetLogs = db.habitLogs.filter((l) => l.habitId === id);
      persistKey('habits', (prev) => prev.filter((x) => x.id !== id));
      persistKey('habitLogs', (prev) => prev.filter((l) => l.habitId !== id));
      if (target) {
        showUndo(`Removed habit "${target.name}"`, () => {
          persistKey('habits', (prev) => [target, ...prev]);
          persistKey('habitLogs', (prev) => [...targetLogs, ...prev]);
        });
      }
    },
    [db.habits, db.habitLogs, persistKey, showUndo]
  );
  const toggleHabitLog = useCallback(
    (habitId: string, date: string) => {
      persistKey('habitLogs', (prev) => {
        const existing = prev.find((l) => l.habitId === habitId && l.date === date);
        if (existing) {
          return prev.map((l) => (l.id === existing.id ? { ...l, completed: !l.completed } : l));
        }
        const nextLog: HabitLog = {
          id: uid('hl'),
          habitId,
          date,
          completed: true,
          count: 1,
        };
        return [nextLog, ...prev];
      });
    },
    [persistKey]
  );

  const addMood = useCallback(
    (m: MoodEntry) => persistKey('moods', (prev) => [m, ...prev]),
    [persistKey]
  );
  const deleteMood = useCallback(
    (id: string) => {
      const target = db.moods.find((x) => x.id === id);
      persistKey('moods', (prev) => prev.filter((x) => x.id !== id));
      if (target) {
        showUndo('Removed mood entry', () => persistKey('moods', (prev) => [target, ...prev]));
      }
    },
    [db.moods, persistKey, showUndo]
  );

  const addJournal = useCallback(
    (j: JournalEntry) => persistKey('journals', (prev) => [j, ...prev]),
    [persistKey]
  );
  const updateJournal = useCallback(
    (j: JournalEntry) =>
      persistKey('journals', (prev) => prev.map((x) => (x.id === j.id ? j : x))),
    [persistKey]
  );
  const deleteJournal = useCallback(
    (id: string) => {
      const target = db.journals.find((x) => x.id === id);
      persistKey('journals', (prev) => prev.filter((x) => x.id !== id));
      if (target) {
        showUndo(`Removed diary "${target.title}"`, () =>
          persistKey('journals', (prev) => [target, ...prev])
        );
      }
    },
    [db.journals, persistKey, showUndo]
  );

  const upsertHealth = useCallback(
    (h: HealthEntry) =>
      persistKey('health', (prev) => {
        const exists = prev.some((x) => x.id === h.id);
        return exists ? prev.map((x) => (x.id === h.id ? h : x)) : [h, ...prev];
      }),
    [persistKey]
  );
  const deleteHealth = useCallback(
    (id: string) => persistKey('health', (prev) => prev.filter((x) => x.id !== id)),
    [persistKey]
  );

  const addLearning = useCallback(
    (l: LearningEntry) => persistKey('learning', (prev) => [l, ...prev]),
    [persistKey]
  );
  const deleteLearning = useCallback(
    (id: string) => persistKey('learning', (prev) => prev.filter((x) => x.id !== id)),
    [persistKey]
  );

  const addDigitalLife = useCallback(
    (d: DigitalLifeEntry) => persistKey('digitalLife', (prev) => [d, ...prev]),
    [persistKey]
  );
  const deleteDigitalLife = useCallback(
    (id: string) => persistKey('digitalLife', (prev) => prev.filter((x) => x.id !== id)),
    [persistKey]
  );

  const addFinance = useCallback(
    (f: FinanceEntry) => persistKey('finances', (prev) => [f, ...prev]),
    [persistKey]
  );
  const deleteFinance = useCallback(
    (id: string) => persistKey('finances', (prev) => prev.filter((x) => x.id !== id)),
    [persistKey]
  );

  const addGrowth = useCallback(
    (g: GrowthEntry) => persistKey('growth', (prev) => [g, ...prev]),
    [persistKey]
  );
  const updateGrowth = useCallback(
    (g: GrowthEntry) =>
      persistKey('growth', (prev) => prev.map((x) => (x.id === g.id ? g : x))),
    [persistKey]
  );
  const deleteGrowth = useCallback(
    (id: string) => persistKey('growth', (prev) => prev.filter((x) => x.id !== id)),
    [persistKey]
  );

  const addAlarm = useCallback(
    (a: AlarmItem) => persistKey('alarms', (prev) => [a, ...prev]),
    [persistKey]
  );
  const updateAlarm = useCallback(
    (a: AlarmItem) =>
      persistKey('alarms', (prev) => prev.map((x) => (x.id === a.id ? a : x))),
    [persistKey]
  );
  const deleteAlarm = useCallback(
    (id: string) => persistKey('alarms', (prev) => prev.filter((x) => x.id !== id)),
    [persistKey]
  );

  const importBackup = useCallback(
    async (rawJson: string, mode: 'replace' | 'merge'): Promise<{ ok: boolean; error?: string }> => {
      try {
        const nextDb = await importDatabaseJSON(rawJson, dbRef.current, mode);
        dbRef.current = nextDb;
        savedSessionIdsRef.current.clear();
        nextDb.sessions.forEach((s) => savedSessionIdsRef.current.add(s.id));
        setDb(nextDb);
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'Failed to import JSON backup.',
        };
      }
    },
    []
  );

  const wipeAllData = useCallback(async () => {
    const fresh = await wipeAllDatabaseData();
    dbRef.current = fresh;
    savedSessionIdsRef.current.clear();
    setDb(fresh);
    setActiveTimer(null);
    setLastCompletedSession(null);
  }, []);

  return (
    <NocturneContext.Provider
      value={{
        db,
        loaded,
        nav,
        setNav,
        moreChamber,
        setMoreChamber,
        openChamber,
        insightsCategory,
        setInsightsCategory,
        activeTimer,
        lastCompletedSession,
        clearLastCompletedSession,
        nowMs,
        isFullscreenFocus,
        setIsFullscreenFocus,
        ringingAlarmLabel,
        dismissAlarm,
        snoozeAlarm,
        undoToast,
        triggerUndo,
        dismissUndo,
        startFocusTimer,
        pauseFocusTimer,
        resumeFocusTimer,
        restartFocusTimer,
        recordLap,
        updateSessionNotes,
        flagDistraction,
        updateActiveDistractionMeta,
        resumeFromDistraction,
        endFocusTimer,
        discardActiveTimer,
        startFocusWithTask,
        updateSettings,
        addSession,
        updateSession,
        deleteSession,
        addActivity,
        updateActivity,
        deleteActivity,
        addTask,
        updateTask,
        deleteTask,
        addHabit,
        deleteHabit,
        toggleHabitLog,
        addMood,
        deleteMood,
        addJournal,
        updateJournal,
        deleteJournal,
        upsertHealth,
        deleteHealth,
        addLearning,
        deleteLearning,
        addDigitalLife,
        deleteDigitalLife,
        addFinance,
        deleteFinance,
        addGrowth,
        updateGrowth,
        deleteGrowth,
        addAlarm,
        updateAlarm,
        deleteAlarm,
        importBackup,
        wipeAllData,
      }}
    >
      {children}
    </NocturneContext.Provider>
  );
};

export function useNocturne(): NocturneContextValue {
  const ctx = useContext(NocturneContext);
  if (!ctx) throw new Error('useNocturne must be used inside NocturneProvider');
  return ctx;
}

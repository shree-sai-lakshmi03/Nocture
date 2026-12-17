import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  Bell,
  BookOpen,
  CheckSquare,
  Compass,
  Database,
  Download,
  Flame,
  Heart,
  Plus,
  Settings,
  Trash2,
  Upload,
  User,
  Volume2,
} from 'lucide-react';
import { useNocturne } from '../context/NocturneContext';
import {
  AlarmItem,
  AlarmSoundId,
  MessageFrequency,
  ModuleToggles,
  MoreChamber,
  VampirePersonality,
} from '../types/nocturne';
import { exportCSV, exportDatabaseJSON, hashPasscode } from '../db/storage';
import { audioEngine } from '../utils/audio';
import { dateOffsetISO, dateToISO, formatDurationMs, uid } from '../utils/time';
import { GothicArchHeader } from './Ornaments';
import { JournalView } from './JournalView';
import { TasksView } from './TasksView';
import { HabitsView } from './HabitsView';
import { GoalsAndLifeView } from './GoalsAndLifeView';

const CHAMBER_CARDS: {
  id: MoreChamber;
  title: string;
  desc: string;
  icon: React.ComponentType<{ size?: number | string; color?: string }>;
}[] = [
  {
    id: 'journal',
    title: 'Private Diary',
    desc: 'Parchment-inspired sanctuary for reflections, gratitude, and tags.',
    icon: BookOpen,
  },
  {
    id: 'tasks',
    title: 'Task Manager',
    desc: 'Daily, weekly, monthly & long-term tasks with subtasks and Focus links.',
    icon: CheckSquare,
  },
  {
    id: 'habits',
    title: 'Habit Rituals',
    desc: 'Build daily, weekly, and monthly habits with streak calendars.',
    icon: Flame,
  },
  {
    id: 'trackers',
    title: 'Life Trackers',
    desc: 'Optional logs for sleep, food, water, mood, study, screen time & finance.',
    icon: Heart,
  },
  {
    id: 'goals',
    title: 'Goals & Reviews',
    desc: 'Milestones, achievements, and monthly self-reflections.',
    icon: Compass,
  },
  {
    id: 'records',
    title: 'Personal Records',
    desc: 'Your all-time milestones: longest focus, streaks, and reading peaks.',
    icon: Award,
  },
  {
    id: 'profile',
    title: 'Profile & Personality',
    desc: 'Identity, daily goals, and Nocturne’s vampire voice & frequency.',
    icon: User,
  },
  {
    id: 'settings',
    title: 'Settings & Alarms',
    desc: 'Recurring alarms, timer themes, module toggles, and diary passcode.',
    icon: Settings,
  },
  {
    id: 'data',
    title: 'Data & Sovereignty',
    desc: 'JSON backup export & import, CSV exports, and complete wipe.',
    icon: Database,
  },
];

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const isChamberVisible = (id: MoreChamber, modules: ModuleToggles): boolean => {
  if (id === 'habits') return modules.habits;
  if (id === 'goals') return modules.growth;
  if (id === 'trackers') {
    return (
      modules.growth ||
      modules.mood ||
      modules.health ||
      modules.learning ||
      modules.digitalLife ||
      modules.finance
    );
  }
  return true;
};

export const MoreChambersView: React.FC = () => {
  const {
    db,
    moreChamber,
    setMoreChamber,
    updateSettings,
    addAlarm,
    updateAlarm,
    deleteAlarm,
    importBackup,
    wipeAllData,
  } = useNocturne();

  const [alarmLabel, setAlarmLabel] = useState('');
  const [alarmTime, setAlarmTime] = useState('22:00');
  const [alarmCategory, setAlarmCategory] = useState<AlarmItem['category']>('custom');
  const [alarmSound, setAlarmSound] = useState<AlarmSoundId>('velvet_chime');
  const [alarmDays, setAlarmDays] = useState<number[]>([0, 1, 2, 3, 4, 5, 6]);
  const [newPin, setNewPin] = useState('');
  const [pinSavedMsg, setPinSavedMsg] = useState('');
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [importFeedback, setImportFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [confirmWipe, setConfirmWipe] = useState(false);

  const toggleAlarmDay = (dayIndex: number) => {
    setAlarmDays((prev) =>
      prev.includes(dayIndex) ? prev.filter((d) => d !== dayIndex) : [...prev, dayIndex].sort()
    );
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const res = await importBackup(text, importMode);
      if (res.ok) {
        setImportFeedback({
          ok: true,
          text: `Backup restored (${importMode === 'merge' ? 'merged with existing records' : 'replaced database'}).`,
        });
      } else {
        setImportFeedback({ ok: false, text: res.error || 'Import failed.' });
      }
    } catch {
      setImportFeedback({ ok: false, text: 'Could not read the selected file.' });
    }
  };

  const downloadFile = (filename: string, content: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Personal Records calculations
  const records = useMemo(() => {
    const longestFocusMs = db.sessions.reduce(
      (max, s) => (s.totalFocusMs > max ? s.totalFocusMs : max),
      0
    );
    const totalLifetimeMs = db.sessions.reduce((acc, s) => acc + s.totalFocusMs, 0);
    const bestQuality = db.sessions.reduce(
      (max, s) => (s.focusQuality > max ? s.focusQuality : max),
      0
    );
    const totalPages = db.learning.reduce((acc, l) => acc + l.pagesRead, 0);

    // Best day focus
    const byDay = new Map<string, number>();
    db.sessions.forEach((s) => {
      const iso = dateToISO(new Date(s.startTime));
      byDay.set(iso, (byDay.get(iso) || 0) + s.totalFocusMs);
    });
    let bestDayMs = 0;
    let bestDayIso = '—';
    byDay.forEach((ms, iso) => {
      if (ms > bestDayMs) {
        bestDayMs = ms;
        bestDayIso = iso;
      }
    });

    // Current streak
    let streak = 0;
    for (let i = 0; i < 90; i++) {
      const dIso = dateOffsetISO(-i);
      const ok =
        db.sessions.some((s) => dateToISO(new Date(s.startTime)) === dIso && s.totalFocusMs > 0) ||
        db.habitLogs.some((l) => l.date === dIso && l.completed);
      if (ok) streak += 1;
      else if (i > 0) break;
    }

    return { longestFocusMs, totalLifetimeMs, bestQuality, totalPages, bestDayMs, bestDayIso, streak };
  }, [db]);

  if (moreChamber !== 'menu') {
    return (
      <div className="animate-fade-in">
        <div style={{ marginBottom: 14 }}>
          <button className="btn-ghost" onClick={() => setMoreChamber('menu')}>
            <ArrowLeft size={15} /> Back to Private Chambers
          </button>
        </div>

        {moreChamber === 'journal' && <JournalView />}
        {moreChamber === 'tasks' && <TasksView />}
        {moreChamber === 'habits' && <HabitsView />}
        {(moreChamber === 'trackers' || moreChamber === 'goals') && <GoalsAndLifeView />}

        {moreChamber === 'records' && (
          <div>
            <GothicArchHeader
              title="Personal Records"
              subtitle="Enduring milestones carved from your actual sessions and logs."
            />
            <div className="grid-3">
              <div className="gothic-card gothic-card-arch">
                <div className="nocturne-label">Longest Unbroken Session</div>
                <div className="font-serif-num text-gold" style={{ fontSize: '2.2rem' }}>
                  {formatDurationMs(records.longestFocusMs, false)}
                </div>
              </div>
              <div className="gothic-card gothic-card-arch">
                <div className="nocturne-label">Highest Single-Day Focus</div>
                <div className="font-serif-num text-gold" style={{ fontSize: '2.2rem' }}>
                  {formatDurationMs(records.bestDayMs, false)}
                </div>
                <div className="text-muted" style={{ fontSize: '0.8rem' }}>Date: {records.bestDayIso}</div>
              </div>
              <div className="gothic-card gothic-card-arch">
                <div className="nocturne-label">Total Lifetime Focus</div>
                <div className="font-serif-num" style={{ fontSize: '2.2rem' }}>
                  {formatDurationMs(records.totalLifetimeMs, false)}
                </div>
                <div className="text-muted" style={{ fontSize: '0.8rem' }}>{db.sessions.length} sessions</div>
              </div>
              <div className="gothic-card">
                <div className="nocturne-label">Current Discipline Streak</div>
                <div className="font-serif-num text-gold" style={{ fontSize: '2rem' }}>
                  {records.streak} nights
                </div>
              </div>
              <div className="gothic-card">
                <div className="nocturne-label">Peak Focus Quality</div>
                <div className="font-serif-num" style={{ fontSize: '2rem' }}>
                  {records.bestQuality}%
                </div>
              </div>
              <div className="gothic-card">
                <div className="nocturne-label">Total Pages Read</div>
                <div className="font-serif-num text-gold" style={{ fontSize: '2rem' }}>
                  {records.totalPages}
                </div>
              </div>
            </div>
          </div>
        )}

        {moreChamber === 'profile' && (
          <div>
            <GothicArchHeader
              title="Profile & Nocturne Personality"
              subtitle="Shape your title, daily thresholds, and the voice that accompanies your nights."
            />
            <div className="grid-2">
              <div className="gothic-card">
                <h3 style={{ fontSize: '1.35rem', marginBottom: 14 }}>Identity &amp; Targets</h3>
                <div style={{ display: 'grid', gap: 12 }}>
                  <div>
                    <label className="nocturne-label">Name</label>
                    <input
                      className="nocturne-input"
                      value={db.settings.name}
                      onChange={(e) => updateSettings({ name: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="nocturne-label">Title</label>
                    <input
                      className="nocturne-input"
                      value={db.settings.title}
                      onChange={(e) => updateSettings({ title: e.target.value })}
                    />
                  </div>
                  <div className="grid-2">
                    <div>
                      <label className="nocturne-label">Daily Focus Goal (min)</label>
                      <input
                        type="number"
                        min={1}
                        className="nocturne-input"
                        value={db.settings.dailyFocusGoalMinutes}
                        onChange={(e) => updateSettings({ dailyFocusGoalMinutes: Number(e.target.value) })}
                      />
                    </div>
                    <div>
                      <label className="nocturne-label">Weekly Focus Goal (min)</label>
                      <input
                        type="number"
                        min={1}
                        className="nocturne-input"
                        value={db.settings.weeklyFocusGoalMinutes}
                        onChange={(e) => updateSettings({ weeklyFocusGoalMinutes: Number(e.target.value) })}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="gothic-card">
                <h3 style={{ fontSize: '1.35rem', marginBottom: 14 }}>Vampire Personality</h3>
                <div style={{ display: 'grid', gap: 12 }}>
                  <div>
                    <label className="nocturne-label">Tone</label>
                    <select
                      className="nocturne-select"
                      value={db.settings.vampirePersonality}
                      onChange={(e) =>
                        updateSettings({ vampirePersonality: e.target.value as VampirePersonality })
                      }
                    >
                      <option value="romantic">Romantic (“There you are, darling…”)</option>
                      <option value="flirty">Flirty (“Try not to get distracted thinking about me.”)</option>
                      <option value="mysterious">Mysterious (“Time pools like ink in the quiet hours.”)</option>
                      <option value="sarcastic">Sarcastic (“Oh, you remembered you have ambitions.”)</option>
                      <option value="strict">Strict (“Discipline is the true aristocracy.”)</option>
                      <option value="comforting">Comforting (“Breathe, dear one. Tonight moves at your pace.”)</option>
                    </select>
                  </div>
                  <div>
                    <label className="nocturne-label">Message Frequency</label>
                    <select
                      className="nocturne-select"
                      value={db.settings.messageFrequency}
                      onChange={(e) =>
                        updateSettings({ messageFrequency: e.target.value as MessageFrequency })
                      }
                    >
                      <option value="frequent">Frequent</option>
                      <option value="balanced">Balanced (Recommended)</option>
                      <option value="rare">Rare (Key moments only)</option>
                      <option value="silent">Silent</option>
                    </select>
                  </div>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: '0.88rem', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={db.settings.silentMode}
                      onChange={(e) => updateSettings({ silentMode: e.target.checked })}
                    />
                    Silent Mode (hide all personality whispers)
                  </label>
                </div>
              </div>
            </div>
          </div>
        )}

        {moreChamber === 'settings' && (
          <div>
            <GothicArchHeader
              title="Settings & Alarms"
              subtitle="Configure time display, diary security, active life modules, and scheduled alarms."
            />
            <div className="grid-2" style={{ marginBottom: 20 }}>
              <div className="gothic-card">
                <h3 style={{ fontSize: '1.3rem', marginBottom: 12 }}>Preferences &amp; Security</h3>
                <div style={{ display: 'grid', gap: 12 }}>
                  <div>
                    <label className="nocturne-label">Time Format</label>
                    <select
                      className="nocturne-select"
                      value={db.settings.preferredTimeFormat}
                      onChange={(e) =>
                        updateSettings({ preferredTimeFormat: e.target.value as '12h' | '24h' })
                      }
                    >
                      <option value="12h">12-Hour (AM/PM)</option>
                      <option value="24h">24-Hour</option>
                    </select>
                  </div>
                  <div>
                    <label className="nocturne-label">
                      Private Diary Passcode ({db.settings.journalPinHash ? 'Locked with SHA-256' : 'Unlocked'})
                    </label>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      <input
                        type="password"
                        className="nocturne-input"
                        style={{ flex: 1, minWidth: 160 }}
                        placeholder={db.settings.journalPinHash ? 'Enter new passcode...' : 'Set a passcode...'}
                        value={newPin}
                        onChange={(e) => {
                          setNewPin(e.target.value);
                          setPinSavedMsg('');
                        }}
                      />
                      <button
                        type="button"
                        className="btn-gold"
                        disabled={!newPin.trim()}
                        onClick={async () => {
                          const hashed = await hashPasscode(newPin);
                          updateSettings({ journalPinHash: hashed });
                          setNewPin('');
                          setPinSavedMsg('Passcode encrypted and saved.');
                        }}
                      >
                        Save
                      </button>
                      {db.settings.journalPinHash && (
                        <button
                          type="button"
                          className="btn-ghost"
                          onClick={() => {
                            updateSettings({ journalPinHash: '' });
                            setNewPin('');
                            setPinSavedMsg('Passcode removed.');
                          }}
                        >
                          Clear
                        </button>
                      )}
                    </div>
                    {pinSavedMsg && (
                      <div className="text-gold" style={{ fontSize: '0.78rem', marginTop: 6 }}>
                        {pinSavedMsg}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="gothic-card">
                <h3 style={{ fontSize: '1.3rem', marginBottom: 12 }}>Optional Tracking Modules</h3>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  {(
                    [
                      ['productivity', 'Productivity'],
                      ['habits', 'Habits'],
                      ['mood', 'Mood'],
                      ['health', 'Wellness'],
                      ['learning', 'Learning'],
                      ['digitalLife', 'Digital Life'],
                      ['finance', 'Finance'],
                      ['growth', 'Growth'],
                    ] as [keyof ModuleToggles, string][]
                  ).map(([k, label]) => (
                    <label key={k} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.86rem', cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={db.settings.modules[k]}
                        onChange={(e) =>
                          updateSettings({
                            modules: { ...db.settings.modules, [k]: e.target.checked },
                          })
                        }
                      />
                      {label}
                    </label>
                  ))}
                </div>
              </div>
            </div>

            <div className="gothic-card">
              <h3 style={{ fontSize: '1.3rem', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
                <Bell size={17} color="#B99A69" /> Scheduled Alarms
              </h3>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!alarmLabel.trim()) return;
                  addAlarm({
                    id: uid('alm'),
                    label: alarmLabel.trim(),
                    time: alarmTime,
                    category: alarmCategory,
                    sound: alarmSound,
                    enabled: true,
                    recurringDays: alarmDays.length > 0 ? alarmDays : [0, 1, 2, 3, 4, 5, 6],
                  });
                  setAlarmLabel('');
                }}
                style={{ display: 'grid', gap: 10, marginBottom: 14 }}
              >
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'flex-end' }}>
                  <div style={{ flex: 2, minWidth: 180 }}>
                    <label className="nocturne-label">Label</label>
                    <input className="nocturne-input" value={alarmLabel} onChange={(e) => setAlarmLabel(e.target.value)} required />
                  </div>
                  <div>
                    <label className="nocturne-label">Time</label>
                    <input type="time" className="nocturne-input" value={alarmTime} onChange={(e) => setAlarmTime(e.target.value)} />
                  </div>
                  <div>
                    <label className="nocturne-label">Sound</label>
                    <select className="nocturne-select" value={alarmSound} onChange={(e) => setAlarmSound(e.target.value as AlarmSoundId)}>
                      <option value="cathedral_bell">Cathedral Bell</option>
                      <option value="velvet_chime">Velvet Chime</option>
                      <option value="midnight_harp">Midnight Harp</option>
                      <option value="pocket_watch_gong">Pocket Watch Gong</option>
                      <option value="candlelight_drone">Candlelight Drone</option>
                    </select>
                  </div>
                  <button type="button" className="btn-ghost" onClick={() => audioEngine.playOnce(alarmSound, db.settings.alarmVolume)}>
                    <Volume2 size={14} /> Preview
                  </button>
                  <button type="submit" className="btn-gold">
                    <Plus size={14} /> Add
                  </button>
                </div>
                <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
                  <span className="nocturne-label" style={{ margin: 0, marginRight: 4 }}>Repeat Days:</span>
                  {WEEKDAYS.map((dayName, idx) => {
                    const selected = alarmDays.includes(idx);
                    return (
                      <button
                        key={dayName}
                        type="button"
                        onClick={() => toggleAlarmDay(idx)}
                        className={selected ? 'btn-gold' : 'btn-ghost'}
                        style={{ padding: '4px 9px', fontSize: '0.75rem' }}
                      >
                        {dayName}
                      </button>
                    );
                  })}
                </div>
              </form>
              <div style={{ display: 'grid', gap: 8 }}>
                {db.alarms.map((a) => (
                  <div
                    key={a.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '8px 12px',
                      borderRadius: 6,
                      border: '1px solid var(--gold-hairline)',
                      gap: 8,
                      flexWrap: 'wrap',
                    }}
                  >
                    <div>
                      <strong className="font-mono-num text-gold" style={{ marginRight: 10 }}>{a.time}</strong>
                      <span>{a.label}</span>
                      <span className="text-muted" style={{ fontSize: '0.76rem', marginLeft: 10 }}>
                        {a.recurringDays.length === 0 || a.recurringDays.length === 7
                          ? 'Every day'
                          : a.recurringDays.map((d) => WEEKDAYS[d]).join(', ')}
                      </span>
                    </div>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                      <input
                        type="checkbox"
                        checked={a.enabled}
                        onChange={(e) => updateAlarm({ ...a, enabled: e.target.checked })}
                      />
                      <button className="btn-ghost" style={{ padding: '4px 7px' }} onClick={() => deleteAlarm(a.id)}>
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {moreChamber === 'data' && (
          <div>
            <GothicArchHeader
              title="Data Management & Privacy"
              subtitle="Every record stays locally in your browser. Export backups or import a saved JSON archive to transfer between devices or live links."
            />
            <div className="gothic-card" style={{ display: 'grid', gap: 18 }}>
              <div>
                <div className="nocturne-label" style={{ marginBottom: 8 }}>Export Backups</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                  <button
                    className="btn-gold"
                    onClick={() =>
                      downloadFile(
                        `nocturne-backup-${new Date().toISOString().slice(0, 10)}.json`,
                        exportDatabaseJSON(db),
                        'application/json'
                      )
                    }
                  >
                    <Download size={15} /> Export Full JSON Backup
                  </button>
                  <button
                    className="btn-ghost"
                    onClick={() =>
                      downloadFile(
                        'nocturne-sessions.csv',
                        exportCSV(db.sessions as unknown as Record<string, unknown>[]),
                        'text/csv'
                      )
                    }
                  >
                    Export Sessions CSV
                  </button>
                  <button
                    className="btn-ghost"
                    onClick={() =>
                      downloadFile(
                        'nocturne-activities.csv',
                        exportCSV(db.activities as unknown as Record<string, unknown>[]),
                        'text/csv'
                      )
                    }
                  >
                    Export Activities CSV
                  </button>
                  <button
                    className="btn-ghost"
                    onClick={() =>
                      downloadFile(
                        'nocturne-tasks.csv',
                        exportCSV(db.tasks as unknown as Record<string, unknown>[]),
                        'text/csv'
                      )
                    }
                  >
                    Export Tasks CSV
                  </button>
                </div>
              </div>

              <div style={{ paddingTop: 14, borderTop: '1px solid var(--gold-hairline)' }}>
                <div className="nocturne-label" style={{ marginBottom: 8 }}>Restore / Import JSON Backup</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
                  <select
                    className="nocturne-select"
                    style={{ width: 'auto' }}
                    value={importMode}
                    onChange={(e) => setImportMode(e.target.value as 'merge' | 'replace')}
                  >
                    <option value="merge">Merge with existing data</option>
                    <option value="replace">Replace all existing data</option>
                  </select>
                  <label className="btn-ghost" style={{ cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <Upload size={14} /> Choose JSON Backup
                    <input
                      type="file"
                      accept=".json,application/json"
                      style={{ display: 'none' }}
                      onChange={handleImportFile}
                    />
                  </label>
                </div>
                {importFeedback && (
                  <div
                    style={{
                      marginTop: 8,
                      fontSize: '0.84rem',
                      color: importFeedback.ok ? '#B99A69' : '#eab2bd',
                    }}
                  >
                    {importFeedback.text}
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, paddingTop: 14, borderTop: '1px solid var(--gold-hairline)' }}>
                {!confirmWipe ? (
                  <button className="btn-danger" onClick={() => setConfirmWipe(true)}>
                    <Trash2 size={15} /> Delete All Data
                  </button>
                ) : (
                  <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                    <span style={{ color: '#eab2bd', fontSize: '0.86rem' }}>
                      Erase all Nocturne records permanently?
                    </span>
                    <button
                      className="btn-danger"
                      onClick={async () => {
                        await wipeAllData();
                        setConfirmWipe(false);
                      }}
                    >
                      Confirm Erase
                    </button>
                    <button className="btn-ghost" onClick={() => setConfirmWipe(false)}>
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Main Private Chambers Directory
  return (
    <div className="animate-fade-in">
      <GothicArchHeader
        title="The Private Chambers"
        subtitle="An entire universe of personal tracking, tucked calmly behind focused doors."
      />

      <div className="grid-3">
        {CHAMBER_CARDS.filter((c) => isChamberVisible(c.id, db.settings.modules)).map((c) => {
          const Icon = c.icon;
          return (
            <button
              key={c.id}
              onClick={() => setMoreChamber(c.id)}
              className="gothic-card"
              style={{
                textAlign: 'left',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
                color: 'var(--text-ivory)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <Icon size={20} color="#B99A69" />
                <h3 style={{ fontSize: '1.3rem' }}>{c.title}</h3>
              </div>
              <p className="text-muted" style={{ fontSize: '0.85rem', margin: 0 }}>
                {c.desc}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
};

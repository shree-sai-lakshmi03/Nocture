import React, { useState } from 'react';
import { Bell, Download, Plus, Shield, Trash2 } from 'lucide-react';
import { useNocturne } from '../context/NocturneContext';
import { AlarmItem, AlarmSoundId, ModuleToggles } from '../types/nocturne';
import { exportCSV, exportDatabaseJSON } from '../db/storage';
import { uid } from '../utils/time';
import { GothicArchHeader, OrnamentalDivider } from './Ornaments';

export const ProfileView: React.FC = () => {
  const {
    db,
    updateSettings,
    addAlarm,
    updateAlarm,
    deleteAlarm,
    clearDemoFromDb,
    hasDemoData,
    wipeAllData,
  } = useNocturne();

  const [alarmLabel, setAlarmLabel] = useState('');
  const [alarmTime, setAlarmTime] = useState('22:00');
  const [alarmCategory, setAlarmCategory] = useState<AlarmItem['category']>('custom');
  const [alarmSound, setAlarmSound] = useState<AlarmSoundId>('velvet_chime');
  const [confirmWipe, setConfirmWipe] = useState(false);

  const downloadFile = (filename: string, content: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const moduleLabels: { key: keyof ModuleToggles; label: string }[] = [
    { key: 'productivity', label: 'Productivity & Focus' },
    { key: 'habits', label: 'Habit Rituals' },
    { key: 'mood', label: 'Mood & Emotional Weather' },
    { key: 'health', label: 'Health & Wellness' },
    { key: 'learning', label: 'Learning & Library' },
    { key: 'digitalLife', label: 'Digital Life Ledger' },
    { key: 'finance', label: 'Personal Finance' },
    { key: 'growth', label: 'Personal Growth & Reviews' },
  ];

  return (
    <div className="animate-fade-in">
      <GothicArchHeader
        title="Profile, Alarms & Sanctuary Privacy"
        subtitle="Tailor Nocturne to your nocturnal rhythm, manage recurring alarms, and export or purge your private records."
      />

      <div className="grid-2" style={{ marginBottom: 22 }}>
        {/* Personalization */}
        <div className="gothic-card">
          <h3 style={{ fontSize: '1.35rem', marginBottom: 14 }}>Identity &amp; Goals</h3>
          <div style={{ display: 'grid', gap: 12 }}>
            <div className="grid-2">
              <div>
                <label className="nocturne-label">Your Name</label>
                <input
                  className="nocturne-input"
                  value={db.settings.name}
                  onChange={(e) => updateSettings({ name: e.target.value })}
                />
              </div>
              <div>
                <label className="nocturne-label">Aristocratic Title</label>
                <input
                  className="nocturne-input"
                  value={db.settings.title}
                  onChange={(e) => updateSettings({ title: e.target.value })}
                />
              </div>
            </div>

            <div className="grid-3">
              <div>
                <label className="nocturne-label">Daily Focus Goal (min)</label>
                <input
                  type="number"
                  className="nocturne-input"
                  value={db.settings.dailyFocusGoalMinutes}
                  onChange={(e) => updateSettings({ dailyFocusGoalMinutes: Number(e.target.value) })}
                />
              </div>
              <div>
                <label className="nocturne-label">Weekly Focus (min)</label>
                <input
                  type="number"
                  className="nocturne-input"
                  value={db.settings.weeklyFocusGoalMinutes}
                  onChange={(e) => updateSettings({ weeklyFocusGoalMinutes: Number(e.target.value) })}
                />
              </div>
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
            </div>

            <div>
              <label className="nocturne-label">Private Diary Passcode (leave empty to disable)</label>
              <input
                type="password"
                className="nocturne-input"
                placeholder="Optional passcode..."
                value={db.settings.journalPinHash}
                onChange={(e) => updateSettings({ journalPinHash: e.target.value })}
              />
            </div>
          </div>
        </div>

        {/* Tracking Modules Toggle */}
        <div className="gothic-card">
          <h3 style={{ fontSize: '1.35rem', marginBottom: 14 }}>Tracking Modules</h3>
          <p className="text-taupe" style={{ fontSize: '0.84rem', marginBottom: 12 }}>
            Enable or disable individual life-tracking modules at any time.
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            {moduleLabels.map((m) => (
              <label
                key={m.key}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '8px 10px',
                  borderRadius: 6,
                  border: '1px solid var(--gold-hairline)',
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                }}
              >
                <input
                  type="checkbox"
                  checked={db.settings.modules[m.key]}
                  onChange={(e) =>
                    updateSettings({
                      modules: { ...db.settings.modules, [m.key]: e.target.checked },
                    })
                  }
                />
                {m.label}
              </label>
            ))}
          </div>
        </div>
      </div>

      {/* Alarm & Notification Centre */}
      <div className="gothic-card" style={{ marginBottom: 22 }}>
        <h3 style={{ fontSize: '1.35rem', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
          <Bell size={18} color="#B69A65" /> Alarm &amp; Notification Centre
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
              recurringDays: [0, 1, 2, 3, 4, 5, 6],
            });
            setAlarmLabel('');
          }}
          style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'flex-end', marginBottom: 16 }}
        >
          <div style={{ flex: 2, minWidth: 180 }}>
            <label className="nocturne-label">Alarm Label</label>
            <input className="nocturne-input" value={alarmLabel} onChange={(e) => setAlarmLabel(e.target.value)} placeholder="e.g., Bedtime Sanctuary Bell" required />
          </div>
          <div>
            <label className="nocturne-label">Time</label>
            <input type="time" className="nocturne-input" value={alarmTime} onChange={(e) => setAlarmTime(e.target.value)} />
          </div>
          <div>
            <label className="nocturne-label">Category</label>
            <select className="nocturne-select" value={alarmCategory} onChange={(e) => setAlarmCategory(e.target.value as AlarmItem['category'])}>
              <option value="planning">Daily Planning</option>
              <option value="bedtime">Bedtime</option>
              <option value="wakeup">Wake-up</option>
              <option value="habit">Habit Reminder</option>
              <option value="task">Task Reminder</option>
              <option value="custom">Custom</option>
            </select>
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
          <button type="submit" className="btn-gold">
            <Plus size={15} /> Add Alarm
          </button>
        </form>

        <div style={{ display: 'grid', gap: 8 }}>
          {db.alarms.map((a) => (
            <div
              key={a.id}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '10px 12px',
                borderRadius: 6,
                border: '1px solid var(--gold-hairline)',
              }}
            >
              <div>
                <strong className="font-mono-num text-gold" style={{ marginRight: 10 }}>{a.time}</strong>
                <span>{a.label}</span>
                <span className="nocturne-pill" style={{ marginLeft: 8 }}>{a.category}</span>
              </div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <label style={{ fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: 5, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={a.enabled}
                    onChange={(e) => updateAlarm({ ...a, enabled: e.target.checked })}
                  />
                  Active
                </label>
                <button className="btn-ghost" style={{ padding: '4px 7px' }} onClick={() => deleteAlarm(a.id)}>
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <OrnamentalDivider label="Data Sovereignty & Privacy" />

      {/* Data & Privacy */}
      <div className="gothic-card">
        <h3 style={{ fontSize: '1.35rem', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 8 }}>
          <Shield size={18} color="#B69A65" /> Backup, Export &amp; Account Purge
        </h3>
        <p className="text-taupe" style={{ fontSize: '0.86rem', marginBottom: 16 }}>
          All records reside locally in your browser's IndexedDB and localStorage. Nothing is transmitted to external servers.
        </p>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 18 }}>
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
                'nocturne-focus-sessions.csv',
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

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, paddingTop: 14, borderTop: '1px solid var(--gold-hairline)' }}>
          {hasDemoData && (
            <button className="btn-ghost" onClick={clearDemoFromDb}>
              Remove Demo Records Only
            </button>
          )}
          {!confirmWipe ? (
            <button className="btn-danger" onClick={() => setConfirmWipe(true)}>
              <Trash2 size={15} /> Delete All Account Data
            </button>
          ) : (
            <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              <span style={{ color: '#e2a5af', fontSize: '0.86rem' }}>Permanently erase all Nocturne records?</span>
              <button
                className="btn-danger"
                onClick={async () => {
                  await wipeAllData();
                  setConfirmWipe(false);
                }}
              >
                Confirm Complete Purge
              </button>
              <button className="btn-ghost" onClick={() => setConfirmWipe(false)}>
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

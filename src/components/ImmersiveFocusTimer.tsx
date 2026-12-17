import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  FileText,
  Flag,
  History,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Square,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import { useNocturne } from '../context/NocturneContext';
import {
  DISTRACTION_CATEGORIES,
  DistractionCategory,
  DistractionInterval,
  FocusSession,
  TimerMode,
  TimerTheme,
} from '../types/nocturne';
import {
  formatClockTime,
  formatCountdownMs,
  formatDurationLabel,
  formatDurationMs,
  uid,
} from '../utils/time';
import { audioEngine, requestNotificationPermission } from '../utils/audio';
import { getVampireWhisper } from '../utils/personality';
import { GothicArchHeader, VampireWhisper } from './Ornaments';

const THEME_STYLES: Record<
  TimerTheme,
  { label: string; bg: string; ring: string; glow: string }
> = {
  velvet_sanctuary: {
    label: 'Velvet Sanctuary',
    bg: 'radial-gradient(circle at 50% 38%, rgba(112,43,59,0.36) 0%, #090809 72%)',
    ring: '#B99A69',
    glow: 'rgba(185, 154, 105, 0.2)',
  },
  blood_moon: {
    label: 'Blood Moon Eclipse',
    bg: 'radial-gradient(circle at 50% 38%, rgba(142,32,48,0.44) 0%, #080607 70%)',
    ring: '#d48692',
    glow: 'rgba(142, 32, 48, 0.34)',
  },
  antique_library: {
    label: 'Antique Library',
    bg: 'radial-gradient(circle at 50% 38%, rgba(185,154,105,0.18) 0%, #0d0a09 75%)',
    ring: '#d4b786',
    glow: 'rgba(185, 154, 105, 0.24)',
  },
  obsidian_void: {
    label: 'Obsidian Void',
    bg: 'radial-gradient(circle at 50% 42%, rgba(45,32,40,0.3) 0%, #050405 74%)',
    ring: '#E8DED1',
    glow: 'rgba(232, 222, 209, 0.14)',
  },
};

export const ImmersiveFocusTimer: React.FC = () => {
  const {
    db,
    activeTimer,
    lastCompletedSession,
    clearLastCompletedSession,
    nowMs,
    isFullscreenFocus,
    setIsFullscreenFocus,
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
    dismissAlarm,
    snoozeAlarm,
    updateSession,
    deleteSession,
    updateSettings,
  } = useNocturne();

  // Setup state
  const [sessionName, setSessionName] = useState('Midnight Deep Study');
  const [selectedTaskId, setSelectedTaskId] = useState('');
  const [mode, setMode] = useState<'countdown' | 'stopwatch' | 'overtime'>('countdown');
  const [hours, setHours] = useState(0);
  const [minutes, setMinutes] = useState(50);
  const [seconds, setSeconds] = useState(0);
  const [stopwatchTargetMins, setStopwatchTargetMins] = useState(0);
  const [theme, setTheme] = useState<TimerTheme>(db.settings.timerTheme);

  // Progressive disclosure drawers
  const [showSoundDrawer, setShowSoundDrawer] = useState(false);
  const [showNotesDrawer, setShowNotesDrawer] = useState(false);
  const [idleSubTab, setIdleSubTab] = useState<'presets' | 'history' | 'alarms'>('presets');

  const [notifStatus, setNotifStatus] = useState<string>(
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'
  );

  // Manual distraction edit on completion report
  const [newDistMins, setNewDistMins] = useState(5);
  const [newDistCat, setNewDistCat] = useState<DistractionCategory>('Phone');
  const [newDistNotes, setNewDistNotes] = useState('');

  const openTasks = db.tasks.filter((t) => !t.completed);

  const handleStart = () => {
    const linked = db.tasks.find((t) => t.id === selectedTaskId);
    const totalMs = (hours * 3600 + minutes * 60 + seconds) * 1000;
    const targetForStopwatch = stopwatchTargetMins > 0 ? stopwatchTargetMins * 60 * 1000 : null;

    startFocusTimer({
      name: sessionName.trim() || linked?.title || 'Sanctuary Vigil',
      taskId: linked?.id,
      taskTitle: linked?.title,
      mode: mode as TimerMode,
      durationMs: mode === 'stopwatch' ? targetForStopwatch : Math.max(1000, totalMs),
      theme,
      overtimeEnabled: mode === 'overtime',
    });
  };

  const toggleFullscreen = async () => {
    const next = !isFullscreenFocus;
    setIsFullscreenFocus(next);
    try {
      if (next && document.documentElement.requestFullscreen && !document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else if (!next && document.fullscreenElement) {
        await document.exitFullscreen();
      }
    } catch {
      // CSS fullscreen still applies cleanly
    }
  };

  const liveStats = useMemo(() => {
    if (!activeTimer) return null;
    const effectiveNow =
      activeTimer.status === 'paused' && activeTimer.pausedAt
        ? activeTimer.pausedAt
        : activeTimer.status === 'distracted' && activeTimer.activeDistractionStart
        ? activeTimer.activeDistractionStart
        : nowMs;

    const priorDistractedMs = activeTimer.distractions.reduce((a, d) => a + d.durationMs, 0);
    const activeDistractionMs =
      activeTimer.status === 'distracted' && activeTimer.activeDistractionStart
        ? Math.max(0, nowMs - activeTimer.activeDistractionStart)
        : 0;
    const totalDistractedMs = priorDistractedMs + activeDistractionMs;

    const elapsedFocusMs = Math.max(
      0,
      effectiveNow - activeTimer.startTime - activeTimer.pausedTotalMs - priorDistractedMs
    );

    let mainDisplay = '00:00';
    let remainingMs = 0;
    let overtimeMs = 0;
    let progressPct = 0;

    if (activeTimer.mode === 'stopwatch') {
      mainDisplay = formatDurationMs(elapsedFocusMs, true, true);
      if (activeTimer.targetDurationMs && activeTimer.targetDurationMs > 0) {
        progressPct = Math.min(
          100,
          Math.round((elapsedFocusMs / activeTimer.targetDurationMs) * 100)
        );
      } else {
        progressPct = Math.round(((elapsedFocusMs % 60000) / 60000) * 100);
      }
    } else if (activeTimer.expectedEndTime !== null) {
      const diff = activeTimer.expectedEndTime - effectiveNow;
      if (diff >= 0) {
        remainingMs = diff;
        mainDisplay = formatCountdownMs(diff);
        const totalTarget = activeTimer.targetDurationMs || 1;
        progressPct = Math.min(
          100,
          Math.max(0, Math.round(((totalTarget - diff) / totalTarget) * 100))
        );
      } else if (activeTimer.overtimeEnabled || activeTimer.mode === 'overtime') {
        overtimeMs = Math.abs(diff);
        mainDisplay = `+${formatDurationMs(overtimeMs, true, false)}`;
        progressPct = 100;
      } else {
        mainDisplay = '00:00';
        progressPct = 100;
      }
    }

    const totalSpan = elapsedFocusMs + totalDistractedMs;
    const focusQuality = totalSpan > 0 ? Math.round((elapsedFocusMs / totalSpan) * 100) : 100;

    return {
      mainDisplay,
      elapsedFocusMs,
      remainingMs,
      overtimeMs,
      totalDistractedMs,
      activeDistractionMs,
      progressPct,
      focusQuality,
    };
  }, [activeTimer, nowMs]);

  const handleAddManualDistraction = (session: FocusSession) => {
    const durMs = Math.max(1, newDistMins) * 60 * 1000;
    const interval: DistractionInterval = {
      id: uid('dist'),
      sessionId: session.id,
      startTime: session.startTime + Math.round(session.totalFocusMs / 2),
      endTime: session.startTime + Math.round(session.totalFocusMs / 2) + durMs,
      durationMs: durMs,
      focusTimeBeforeMs: Math.round(session.totalFocusMs / 2),
      category: newDistCat,
      notes: newDistNotes || 'Manually added',
    };
    const nextDistractions = [...session.distractions, interval];
    const totalDistractedMs = nextDistractions.reduce((a, d) => a + d.durationMs, 0);
    const totalFocusMs = Math.max(0, session.totalFocusMs - durMs);
    const span = totalFocusMs + totalDistractedMs;
    const updated: FocusSession = {
      ...session,
      distractions: nextDistractions,
      totalDistractedMs,
      totalFocusMs,
      focusQuality: span > 0 ? Math.round((totalFocusMs / span) * 100) : 100,
    };
    updateSession(updated);
    setNewDistNotes('');
  };

  const handleDeleteDistraction = (session: FocusSession, distId: string) => {
    const removed = session.distractions.find((d) => d.id === distId);
    const nextDistractions = session.distractions.filter((d) => d.id !== distId);
    const totalDistractedMs = nextDistractions.reduce((a, d) => a + d.durationMs, 0);
    const totalFocusMs = session.totalFocusMs + (removed ? removed.durationMs : 0);
    const span = totalFocusMs + totalDistractedMs;
    updateSession({
      ...session,
      distractions: nextDistractions,
      totalDistractedMs,
      totalFocusMs,
      focusQuality: span > 0 ? Math.round((totalFocusMs / span) * 100) : 100,
    });
  };

  // Completion Screen (Countdown auto-finished or manually ended)
  if (lastCompletedSession && (!activeTimer || activeTimer.status === 'completed')) {
    const liveSession =
      db.sessions.find((s) => s.id === lastCompletedSession.id) || lastCompletedSession;
    const whisper = getVampireWhisper(db.settings, 'completing_focus');

    return (
      <div className="animate-fade-in">
        <div
          className="gothic-card gothic-card-arch parchment-surface"
          style={{
            maxWidth: 780,
            margin: '12px auto',
            textAlign: 'center',
            padding: '36px 28px',
          }}
        >
          <div className="nocturne-label text-gold">Vigil Concluded &amp; Archived</div>
          <h1 style={{ fontSize: 'clamp(2rem, 4vw, 2.8rem)', margin: '6px 0 10px' }}>
            {liveSession.name}
          </h1>
          {whisper && (
            <div style={{ marginBottom: 20 }}>
              <VampireWhisper message={whisper} />
            </div>
          )}

          <div
            className="font-serif-num"
            style={{
              fontSize: 'clamp(3rem, 7vw, 4.4rem)',
              color: '#B99A69',
              lineHeight: 1,
              marginBottom: 8,
            }}
          >
            {formatDurationMs(liveSession.totalFocusMs, true)}
          </div>
          <div className="text-muted" style={{ fontSize: '0.88rem', marginBottom: 24 }}>
            Net Productive Focus · Saved automatically to your Chronicle
          </div>

          <div className="grid-3" style={{ marginBottom: 24, textAlign: 'left' }}>
            <div className="gothic-card" style={{ padding: 14 }}>
              <div className="nocturne-label">Focus Quality</div>
              <div className="font-serif-num text-gold" style={{ fontSize: '1.6rem' }}>
                {liveSession.focusQuality}%
              </div>
            </div>
            <div className="gothic-card" style={{ padding: 14 }}>
              <div className="nocturne-label">Distracted Time</div>
              <div className="font-serif-num" style={{ fontSize: '1.6rem', color: '#e9b2bd' }}>
                {formatDurationMs(liveSession.totalDistractedMs, false)}
              </div>
            </div>
            <div className="gothic-card" style={{ padding: 14 }}>
              <div className="nocturne-label">Interruptions</div>
              <div className="font-serif-num" style={{ fontSize: '1.6rem' }}>
                {liveSession.distractions.length}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap', marginBottom: 22 }}>
            <button
              className="btn-gold"
              onClick={() => {
                dismissAlarm();
                clearLastCompletedSession();
                startFocusTimer({
                  name: liveSession.name,
                  taskId: liveSession.taskId,
                  taskTitle: liveSession.taskTitle,
                  mode: liveSession.mode,
                  durationMs: liveSession.targetDurationMs,
                  theme: liveSession.theme,
                });
              }}
            >
              <RotateCcw size={15} /> Restart Immediately
            </button>
            {activeTimer?.status === 'completed' && (
              <button className="btn-burgundy" onClick={() => snoozeAlarm(5)}>
                Snooze 5 Min
              </button>
            )}
            <button
              className="btn-ghost"
              onClick={() => {
                dismissAlarm();
                clearLastCompletedSession();
              }}
            >
              Dismiss
            </button>
          </div>

          {/* Interruption History + manual correction */}
          <div style={{ textAlign: 'left', borderTop: '1px solid var(--gold-hairline)', paddingTop: 18 }}>
            <div className="nocturne-label">Interruption History</div>
            {liveSession.distractions.length === 0 ? (
              <p className="text-muted" style={{ fontSize: '0.86rem' }}>
                Unbroken concentration—zero distractions recorded.
              </p>
            ) : (
              <div style={{ display: 'grid', gap: 8, marginBottom: 14 }}>
                {liveSession.distractions.map((d) => (
                  <div
                    key={d.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '8px 12px',
                      borderRadius: 6,
                      border: '1px solid var(--gold-hairline)',
                      fontSize: '0.84rem',
                      gap: 10,
                      flexWrap: 'wrap',
                    }}
                  >
                    <div>
                      <span className="nocturne-pill nocturne-pill-wine" style={{ marginRight: 8 }}>
                        {d.category}
                      </span>
                      <span className="font-mono-num">
                        {formatClockTime(d.startTime, db.settings.preferredTimeFormat)} –{' '}
                        {d.endTime ? formatClockTime(d.endTime, db.settings.preferredTimeFormat) : 'Now'}
                      </span>
                      {d.notes && <span className="text-muted"> · {d.notes}</span>}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span className="font-mono-num text-gold">{formatDurationMs(d.durationMs, false)}</span>
                      <button
                        className="btn-ghost"
                        style={{ padding: '4px 7px' }}
                        onClick={() => handleDeleteDistraction(liveSession, d.id)}
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'flex-end' }}>
              <div>
                <label className="nocturne-label">Log Missed Distraction (min)</label>
                <input
                  type="number"
                  min={1}
                  className="nocturne-input"
                  style={{ width: 96 }}
                  value={newDistMins}
                  onChange={(e) => setNewDistMins(Number(e.target.value))}
                />
              </div>
              <div>
                <label className="nocturne-label">Category</label>
                <select
                  className="nocturne-select"
                  value={newDistCat}
                  onChange={(e) => setNewDistCat(e.target.value as DistractionCategory)}
                >
                  {DISTRACTION_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div style={{ flex: 1, minWidth: 140 }}>
                <label className="nocturne-label">Note</label>
                <input
                  className="nocturne-input"
                  placeholder="Optional note..."
                  value={newDistNotes}
                  onChange={(e) => setNewDistNotes(e.target.value)}
                />
              </div>
              <button className="btn-ghost" onClick={() => handleAddManualDistraction(liveSession)}>
                <Plus size={14} /> Add
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Active Immersive Focus View (Occupies nearly the entire screen!)
  if (activeTimer && liveStats) {
    const themeCfg = THEME_STYLES[activeTimer.theme || 'velvet_sanctuary'];
    const radius = 152;
    const circumference = 2 * Math.PI * radius;
    const dashOffset = circumference * (1 - liveStats.progressPct / 100);

    const activeWhisper =
      activeTimer.status === 'distracted'
        ? getVampireWhisper(db.settings, 'distraction')
        : liveStats.elapsedFocusMs < 20000
        ? getVampireWhisper(db.settings, 'starting_focus', {
            durationLabel: formatDurationLabel(activeTimer.targetDurationMs),
            seed: Math.floor(activeTimer.startTime / 1000),
          })
        : getVampireWhisper(db.settings, 'during_focus', {
            seed: Math.floor(nowMs / 180000),
          });

    return (
      <div
        style={{
          position: isFullscreenFocus ? 'fixed' : 'relative',
          inset: isFullscreenFocus ? 0 : undefined,
          zIndex: isFullscreenFocus ? 90 : 1,
          minHeight: isFullscreenFocus ? '100vh' : 'calc(100vh - 64px)',
          background: themeCfg.bg,
          borderRadius: isFullscreenFocus ? 0 : 20,
          border: isFullscreenFocus ? 'none' : '1px solid var(--gold-hairline)',
          padding: '22px 24px 30px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'space-between',
          overflowY: 'auto',
          boxShadow: 'inset 0 0 120px rgba(0,0,0,0.6)',
        }}
      >
        {/* Top bar */}
        <div
          style={{
            width: '100%',
            maxWidth: 1040,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
            flexWrap: 'wrap',
          }}
        >
          <div>
            <div style={{ fontSize: '0.73rem', letterSpacing: '0.2em', textTransform: 'uppercase', color: '#B99A69' }}>
              {activeTimer.status === 'distracted'
                ? 'Interruption Flagged'
                : activeTimer.status === 'paused'
                ? 'Paused'
                : liveStats.overtimeMs > 0
                ? 'Overtime Active'
                : activeTimer.mode === 'stopwatch'
                ? 'Stopwatch Vigil'
                : 'Eternal Hour Active'}
            </div>
            <h2 style={{ fontSize: '1.65rem' }}>{activeTimer.name}</h2>
            {activeTimer.taskTitle && (
              <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                Linked Task: {activeTimer.taskTitle}
              </div>
            )}
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              className="btn-ghost"
              onClick={() => setShowNotesDrawer((v) => !v)}
              title="Session notes"
            >
              <FileText size={15} /> Notes
            </button>
            <button
              className="btn-ghost"
              onClick={() => setShowSoundDrawer((v) => !v)}
              title="Sound settings"
            >
              <Volume2 size={15} /> Sound
            </button>
            <button className="btn-ghost" onClick={toggleFullscreen}>
              {isFullscreenFocus ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
              {isFullscreenFocus ? 'Exit' : 'Fullscreen'}
            </button>
          </div>
        </div>

        {/* Progressive disclosure drawers */}
        {showNotesDrawer && (
          <div className="gothic-card" style={{ width: '100%', maxWidth: 640, marginTop: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
              <span className="nocturne-label">Session Notes</span>
              <button className="btn-ghost" style={{ padding: '2px 7px' }} onClick={() => setShowNotesDrawer(false)}>
                <X size={13} />
              </button>
            </div>
            <textarea
              rows={3}
              className="nocturne-textarea"
              placeholder="Capture thoughts or observations without leaving your vigil..."
              value={activeTimer.sessionNotes}
              onChange={(e) => updateSessionNotes(e.target.value)}
            />
          </div>
        )}

        {showSoundDrawer && (
          <div className="gothic-card" style={{ width: '100%', maxWidth: 640, marginTop: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
              <span className="nocturne-label">Sound &amp; Theme</span>
              <button className="btn-ghost" style={{ padding: '2px 7px' }} onClick={() => setShowSoundDrawer(false)}>
                <X size={13} />
              </button>
            </div>
            <div className="grid-2">
              <div>
                <label className="nocturne-label">Alarm Sound</label>
                <div style={{ display: 'flex', gap: 6 }}>
                  <select
                    className="nocturne-select"
                    value={db.settings.alarmSound}
                    onChange={(e) =>
                      updateSettings({ alarmSound: e.target.value as typeof db.settings.alarmSound })
                    }
                  >
                    <option value="cathedral_bell">Cathedral Bell</option>
                    <option value="velvet_chime">Velvet Chime</option>
                    <option value="midnight_harp">Midnight Harp</option>
                    <option value="pocket_watch_gong">Pocket Watch Gong</option>
                    <option value="candlelight_drone">Candlelight Drone</option>
                  </select>
                  <button
                    className="btn-ghost"
                    onClick={() => audioEngine.playOnce(db.settings.alarmSound, db.settings.alarmVolume)}
                  >
                    Test
                  </button>
                </div>
              </div>
              <div>
                <label className="nocturne-label">Volume ({Math.round(db.settings.alarmVolume * 100)}%)</label>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={db.settings.alarmVolume}
                  onChange={(e) => updateSettings({ alarmVolume: Number(e.target.value) })}
                  style={{ width: '100%', accentColor: '#B99A69', marginTop: 8 }}
                />
              </div>
            </div>
          </div>
        )}

        {/* Centerpiece Antique Clock */}
        <div
          style={{
            position: 'relative',
            width: 'min(390px, 88vw)',
            height: 'min(390px, 88vw)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '12px 0',
          }}
        >
          <div
            className="animate-candle"
            style={{
              position: 'absolute',
              inset: -28,
              borderRadius: '50%',
              background: `radial-gradient(circle, ${themeCfg.glow} 0%, transparent 70%)`,
              pointerEvents: 'none',
            }}
          />

          <svg viewBox="0 0 360 360" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}>
            <circle cx="180" cy="180" r="168" fill="none" stroke="rgba(185,154,105,0.2)" strokeWidth="1" strokeDasharray="3 6" />
            <circle cx="180" cy="180" r={radius} fill="none" stroke="rgba(185,154,105,0.12)" strokeWidth="5" />
            <circle
              cx="180"
              cy="180"
              r={radius}
              fill="none"
              stroke={
                activeTimer.status === 'distracted'
                  ? '#a84d5e'
                  : liveStats.overtimeMs > 0
                  ? '#d48692'
                  : themeCfg.ring
              }
              strokeWidth="5"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              transform="rotate(-90 180 180)"
              style={{ transition: 'stroke-dashoffset 0.25s linear' }}
            />
            {Array.from({ length: 12 }).map((_, i) => {
              const angle = (i * 30 * Math.PI) / 180;
              const x1 = 180 + Math.sin(angle) * 134;
              const y1 = 180 - Math.cos(angle) * 134;
              const x2 = 180 + Math.sin(angle) * 143;
              const y2 = 180 - Math.cos(angle) * 143;
              return (
                <line
                  key={i}
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke="rgba(185,154,105,0.45)"
                  strokeWidth={i % 3 === 0 ? '2' : '1'}
                />
              );
            })}
          </svg>

          <div style={{ textAlign: 'center', zIndex: 2, padding: '0 24px' }}>
            <div
              className="font-serif-num"
              style={{
                fontSize: 'clamp(3.3rem, 8.5vw, 5.1rem)',
                fontWeight: 500,
                lineHeight: 1,
                letterSpacing: '0.03em',
                color:
                  activeTimer.status === 'distracted'
                    ? '#eab2bd'
                    : liveStats.overtimeMs > 0
                    ? '#d48692'
                    : '#E8DED1',
              }}
            >
              {activeTimer.status === 'distracted'
                ? formatDurationMs(liveStats.activeDistractionMs)
                : liveStats.mainDisplay}
            </div>
            <div
              style={{
                fontSize: '0.78rem',
                color: '#B99A69',
                letterSpacing: '0.18em',
                textTransform: 'uppercase',
                marginTop: 10,
              }}
            >
              {activeTimer.status === 'distracted'
                ? 'Distraction Elapsed'
                : liveStats.overtimeMs > 0
                ? 'Overtime Beyond Vigil'
                : activeTimer.mode === 'stopwatch'
                ? 'Elapsed Focus'
                : `${liveStats.progressPct}% Complete`}
            </div>
          </div>
        </div>

        {/* Vampire Whisper */}
        {activeWhisper && (
          <div style={{ marginBottom: 14 }}>
            <VampireWhisper message={activeWhisper} />
          </div>
        )}

        {/* Active Distraction Confession Card */}
        {activeTimer.status === 'distracted' && (
          <div
            className="gothic-card"
            style={{
              width: '100%',
              maxWidth: 640,
              marginBottom: 16,
              borderColor: 'rgba(168, 77, 94, 0.55)',
              background: 'rgba(28, 14, 18, 0.94)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
              <AlertTriangle size={17} color="#eab2bd" />
              <h3 style={{ fontSize: '1.2rem', color: '#eab2bd' }}>
                What pulled your attention away?
              </h3>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
              {DISTRACTION_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  onClick={() => updateActiveDistractionMeta(cat, activeTimer.activeDistractionNotes)}
                  className={
                    activeTimer.activeDistractionCategory === cat ? 'btn-burgundy' : 'btn-ghost'
                  }
                  style={{ padding: '5px 10px', fontSize: '0.78rem' }}
                >
                  {cat}
                </button>
              ))}
            </div>
            <input
              className="nocturne-input"
              placeholder="Optional note..."
              value={activeTimer.activeDistractionNotes}
              onChange={(e) =>
                updateActiveDistractionMeta(activeTimer.activeDistractionCategory, e.target.value)
              }
              style={{ marginBottom: 12 }}
            />
            <button
              className="btn-gold"
              onClick={resumeFromDistraction}
              style={{ width: '100%', padding: '12px' }}
            >
              <Play size={15} fill="#090809" /> Resume Focus &amp; Log Interruption
            </button>
          </div>
        )}

        {/* Controls */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'center', marginBottom: 18 }}>
          {activeTimer.status === 'running' && (
            <>
              <button className="btn-ghost" onClick={pauseFocusTimer}>
                <Pause size={15} /> Pause
              </button>
              {activeTimer.mode === 'stopwatch' && (
                <button className="btn-ghost" onClick={() => recordLap()}>
                  <Flag size={15} /> Lap / Split
                </button>
              )}
              <button className="btn-danger" onClick={() => flagDistraction('Phone', '')}>
                <AlertTriangle size={15} /> Flag Distraction
              </button>
            </>
          )}
          {activeTimer.status === 'paused' && (
            <>
              <button className="btn-gold" onClick={resumeFocusTimer}>
                <Play size={15} fill="#090809" /> Resume
              </button>
              <button className="btn-danger" onClick={() => flagDistraction('Phone', '')}>
                <AlertTriangle size={15} /> Flag Distraction
              </button>
            </>
          )}
          <button className="btn-ghost" onClick={restartFocusTimer}>
            <RotateCcw size={15} /> Restart
          </button>
          <button className="btn-burgundy" onClick={() => endFocusTimer()}>
            <Square size={14} /> End &amp; Save
          </button>
          <button className="btn-ghost" onClick={discardActiveTimer} title="Discard without saving">
            Reset
          </button>
        </div>

        {/* Laps table if Stopwatch has laps */}
        {activeTimer.mode === 'stopwatch' && activeTimer.laps.length > 0 && (
          <div className="gothic-card" style={{ width: '100%', maxWidth: 640, marginBottom: 14, padding: '12px 16px' }}>
            <div className="nocturne-label">Laps &amp; Splits</div>
            <div style={{ display: 'grid', gap: 6, maxHeight: 140, overflowY: 'auto' }}>
              {[...activeTimer.laps].reverse().map((lap) => (
                <div
                  key={lap.id}
                  style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem' }}
                  className="font-mono-num"
                >
                  <span className="text-muted">Lap {lap.index}</span>
                  <span>+{formatDurationMs(lap.lapMs, true, true)}</span>
                  <span className="text-gold">Split {formatDurationMs(lap.splitMs, true, true)}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Telemetry Strip */}
        <div className="grid-4" style={{ width: '100%', maxWidth: 980, gap: 10 }}>
          <div className="gothic-card" style={{ padding: '10px 14px' }}>
            <div className="nocturne-label">Start → Expected End</div>
            <div className="font-mono-num" style={{ fontSize: '0.86rem' }}>
              {formatClockTime(activeTimer.startTime, db.settings.preferredTimeFormat)} →{' '}
              {activeTimer.expectedEndTime
                ? formatClockTime(activeTimer.expectedEndTime, db.settings.preferredTimeFormat)
                : 'Open'}
            </div>
          </div>
          <div className="gothic-card" style={{ padding: '10px 14px' }}>
            <div className="nocturne-label">Elapsed Focus</div>
            <div className="font-mono-num text-gold" style={{ fontSize: '0.9rem' }}>
              {formatDurationMs(liveStats.elapsedFocusMs, true)}
            </div>
          </div>
          <div className="gothic-card" style={{ padding: '10px 14px' }}>
            <div className="nocturne-label">Remaining / Overtime</div>
            <div className="font-mono-num" style={{ fontSize: '0.9rem' }}>
              {activeTimer.mode === 'stopwatch'
                ? activeTimer.targetDurationMs
                  ? formatCountdownMs(Math.max(0, activeTimer.targetDurationMs - liveStats.elapsedFocusMs))
                  : 'Open'
                : liveStats.overtimeMs > 0
                ? `+${formatDurationMs(liveStats.overtimeMs)}`
                : formatCountdownMs(liveStats.remainingMs)}
            </div>
          </div>
          <div className="gothic-card" style={{ padding: '10px 14px' }}>
            <div className="nocturne-label">Distractions · Quality</div>
            <div className="font-mono-num" style={{ fontSize: '0.9rem' }}>
              {activeTimer.distractions.length} · <span className="text-gold">{liveStats.focusQuality}%</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Idle / Configuration Screen
  return (
    <div className="animate-fade-in">
      <GothicArchHeader
        title="The Eternal Hour"
        subtitle="Countdown, Stopwatch, or Overtime—engineered with monotonic timestamp precision."
        rightSlot={
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              className={idleSubTab === 'presets' ? 'btn-burgundy' : 'btn-ghost'}
              onClick={() => setIdleSubTab('presets')}
            >
              Timer Setup
            </button>
            <button
              className={idleSubTab === 'history' ? 'btn-burgundy' : 'btn-ghost'}
              onClick={() => setIdleSubTab('history')}
            >
              <History size={14} /> Sessions ({db.sessions.length})
            </button>
            <button
              className={idleSubTab === 'alarms' ? 'btn-burgundy' : 'btn-ghost'}
              onClick={() => setIdleSubTab('alarms')}
            >
              <Volume2 size={14} /> Alarms
            </button>
          </div>
        }
      />

      {idleSubTab === 'presets' && (
        <div className="gothic-card gothic-card-arch" style={{ maxWidth: 760, margin: '0 auto' }}>
          <div style={{ display: 'grid', gap: 16 }}>
            {/* Mode Picker */}
            <div>
              <label className="nocturne-label">Timer Mode</label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 8 }}>
                {(
                  [
                    ['countdown', 'Countdown', 'Stops & rings at 00:00'],
                    ['overtime', 'Countdown + Overtime', 'Chimes at 00:00 & counts up'],
                    ['stopwatch', 'Stopwatch', 'Counts up with laps & splits'],
                  ] as const
                ).map(([m, title, desc]) => (
                  <button
                    key={m}
                    onClick={() => setMode(m)}
                    style={{
                      textAlign: 'left',
                      padding: '12px 14px',
                      borderRadius: 8,
                      border: `1px solid ${mode === m ? '#B99A69' : 'var(--gold-hairline)'}`,
                      background: mode === m ? 'rgba(81,33,45,0.42)' : 'rgba(255,255,255,0.015)',
                      color: 'var(--text-ivory)',
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ fontFamily: 'var(--font-serif)', fontSize: '1.1rem', color: mode === m ? '#B99A69' : '#E8DED1' }}>
                      {title}
                    </div>
                    <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: 2 }}>{desc}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid-2">
              <div>
                <label className="nocturne-label">Session Name</label>
                <input
                  className="nocturne-input"
                  value={sessionName}
                  onChange={(e) => setSessionName(e.target.value)}
                  placeholder="e.g., Thesis Chapter IV"
                />
              </div>
              <div>
                <label className="nocturne-label">Link Task (Optional)</label>
                <select
                  className="nocturne-select"
                  value={selectedTaskId}
                  onChange={(e) => {
                    setSelectedTaskId(e.target.value);
                    const found = db.tasks.find((t) => t.id === e.target.value);
                    if (found) {
                      setSessionName(found.title);
                      setHours(Math.floor((found.estimatedMinutes || 25) / 60));
                      setMinutes((found.estimatedMinutes || 25) % 60);
                      setSeconds(0);
                    }
                  }}
                >
                  <option value="">— Unlinked Vigil —</option>
                  {openTasks.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title} ({t.estimatedMinutes}m)
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {mode !== 'stopwatch' ? (
              <div>
                <label className="nocturne-label">Duration Presets &amp; Custom Time</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
                  {[
                    { label: '30s', h: 0, m: 0, s: 30 },
                    { label: '5m', h: 0, m: 5, s: 0 },
                    { label: '25m', h: 0, m: 25, s: 0 },
                    { label: '50m', h: 0, m: 50, s: 0 },
                    { label: '90m', h: 1, m: 30, s: 0 },
                    { label: '2h', h: 2, m: 0, s: 0 },
                  ].map((p) => (
                    <button
                      key={p.label}
                      className="btn-ghost"
                      style={{ padding: '5px 12px', fontSize: '0.82rem' }}
                      onClick={() => {
                        setHours(p.h);
                        setMinutes(p.m);
                        setSeconds(p.s);
                      }}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
                <div className="grid-3">
                  <div>
                    <span className="nocturne-label">Hours</span>
                    <input
                      type="number"
                      min={0}
                      max={99}
                      className="nocturne-input"
                      value={hours}
                      onChange={(e) => setHours(Math.max(0, Number(e.target.value)))}
                    />
                  </div>
                  <div>
                    <span className="nocturne-label">Minutes</span>
                    <input
                      type="number"
                      min={0}
                      max={59}
                      className="nocturne-input"
                      value={minutes}
                      onChange={(e) => setMinutes(Math.max(0, Number(e.target.value)))}
                    />
                  </div>
                  <div>
                    <span className="nocturne-label">Seconds</span>
                    <input
                      type="number"
                      min={0}
                      max={59}
                      className="nocturne-input"
                      value={seconds}
                      onChange={(e) => setSeconds(Math.max(0, Number(e.target.value)))}
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div>
                <label className="nocturne-label">Optional Target Duration (Minutes, 0 = Open)</label>
                <input
                  type="number"
                  min={0}
                  className="nocturne-input"
                  value={stopwatchTargetMins}
                  onChange={(e) => setStopwatchTargetMins(Math.max(0, Number(e.target.value)))}
                />
              </div>
            )}

            <div>
              <label className="nocturne-label">Atmospheric Theme</label>
              <select
                className="nocturne-select"
                value={theme}
                onChange={(e) => setTheme(e.target.value as TimerTheme)}
              >
                {Object.entries(THEME_STYLES).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.label}
                  </option>
                ))}
              </select>
            </div>

            <button
              className="btn-gold"
              onClick={handleStart}
              style={{ width: '100%', padding: '14px', fontSize: '1.12rem' }}
            >
              <Play size={18} fill="#090809" /> Begin {mode === 'stopwatch' ? 'Stopwatch' : 'Focus Vigil'}
            </button>
          </div>
        </div>
      )}

      {idleSubTab === 'history' && (
        <div className="gothic-card">
          <h3 style={{ fontSize: '1.35rem', marginBottom: 14 }}>Archived Focus Sessions</h3>
          {db.sessions.length === 0 ? (
            <p className="text-muted">No focus sessions recorded yet.</p>
          ) : (
            <div style={{ display: 'grid', gap: 10 }}>
              {db.sessions.map((s) => (
                <div
                  key={s.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '12px 14px',
                    borderRadius: 8,
                    border: '1px solid var(--gold-hairline)',
                    gap: 12,
                    flexWrap: 'wrap',
                  }}
                >
                  <div>
                    <div style={{ fontSize: '0.96rem' }}>
                      <strong>{s.name}</strong> {s.isDemo && <span className="nocturne-pill">Demo</span>}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      {new Date(s.startTime).toLocaleString()} · Quality {s.focusQuality}% ·{' '}
                      {s.distractions.length} distractions
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span className="font-mono-num text-gold">{formatDurationMs(s.totalFocusMs, false)}</span>
                    <button className="btn-ghost" style={{ padding: '4px 8px' }} onClick={() => deleteSession(s.id)}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {idleSubTab === 'alarms' && (
        <div className="gothic-card" style={{ maxWidth: 720, margin: '0 auto' }}>
          <h3 style={{ fontSize: '1.35rem', marginBottom: 14 }}>Alarm &amp; Background Behavior</h3>
          <div style={{ display: 'grid', gap: 14 }}>
            <div>
              <label className="nocturne-label">Alarm Sound</label>
              <div style={{ display: 'flex', gap: 8 }}>
                <select
                  className="nocturne-select"
                  value={db.settings.alarmSound}
                  onChange={(e) =>
                    updateSettings({ alarmSound: e.target.value as typeof db.settings.alarmSound })
                  }
                >
                  <option value="cathedral_bell">Cathedral Bell</option>
                  <option value="velvet_chime">Velvet Chime</option>
                  <option value="midnight_harp">Midnight Harp</option>
                  <option value="pocket_watch_gong">Pocket Watch Gong</option>
                  <option value="candlelight_drone">Candlelight Drone</option>
                </select>
                <button
                  className="btn-ghost"
                  onClick={() => audioEngine.playOnce(db.settings.alarmSound, db.settings.alarmVolume)}
                >
                  <Volume2 size={15} /> Preview
                </button>
              </div>
            </div>

            <div>
              <label className="nocturne-label">Volume ({Math.round(db.settings.alarmVolume * 100)}%)</label>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={db.settings.alarmVolume}
                onChange={(e) => updateSettings({ alarmVolume: Number(e.target.value) })}
                style={{ width: '100%', accentColor: '#B99A69' }}
              />
            </div>

            <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: '0.88rem', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={db.settings.gradualEscalation}
                onChange={(e) => updateSettings({ gradualEscalation: e.target.checked })}
              />
              Gradual alarm escalation
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: '0.88rem', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={db.settings.enableVibration}
                onChange={(e) => updateSettings({ enableVibration: e.target.checked })}
              />
              Vibrate where supported
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: '0.88rem', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={db.settings.keepScreenAwake}
                onChange={(e) => updateSettings({ keepScreenAwake: e.target.checked })}
              />
              Keep screen awake during active focus (Screen Wake Lock API)
            </label>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 10, borderTop: '1px solid var(--gold-hairline)' }}>
              <span style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                Browser Notifications: <strong style={{ color: 'var(--text-ivory)' }}>{notifStatus}</strong>
              </span>
              <button
                className="btn-ghost"
                onClick={async () => {
                  const res = await requestNotificationPermission();
                  setNotifStatus(res);
                }}
              >
                <Bell size={14} /> Request Permission
              </button>
            </div>

            <div
              style={{
                padding: '10px 14px',
                borderRadius: 8,
                background: 'rgba(185,154,105,0.06)',
                border: '1px solid rgba(185,154,105,0.22)',
                fontSize: '0.8rem',
                color: 'var(--text-muted)',
              }}
            >
              <strong className="text-gold">Platform Note:</strong> Nocturne uses monotonic +
              wall-clock timestamps so elapsed and remaining time stay accurate even if you switch
              tabs or refresh. However, web browsers may pause Web Audio or background scripts if a
              tab is completely closed or a phone enters deep sleep; keep this tab open for audible
              alarms.
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

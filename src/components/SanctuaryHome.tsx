import React, { useMemo } from 'react';
import {
  CheckCircle2,
  Circle,
  Clock,
  Flame,
  Play,
  Sparkles,
  Timer,
  X,
} from 'lucide-react';
import { useNocturne } from '../context/NocturneContext';
import { GothicArchHeader } from './Ornaments';
import {
  dateOffsetISO,
  dateToISO,
  formatClockTime,
  formatDurationMs,
  formatMinutesHuman,
  getGreeting,
  todayISO,
} from '../utils/time';
import { getVampireWhisper } from '../utils/personality';

export const SanctuaryHome: React.FC = () => {
  const {
    db,
    nowMs,
    setNav,
    openChamber,
    activeTimer,
    startFocusTimer,
    startFocusWithTask,
    toggleHabitLog,
    updateTask,
    updateSettings,
    loadDemoIntoDb,
    clearDemoFromDb,
    hasDemoData,
  } = useNocturne();

  const today = todayISO();
  const nowDate = new Date(nowMs);
  const greeting = getGreeting(nowDate.getHours());

  const todaySessions = useMemo(
    () => db.sessions.filter((s) => dateToISO(new Date(s.startTime)) === today),
    [db.sessions, today]
  );

  const todayFocusMs = todaySessions.reduce((acc, s) => acc + s.totalFocusMs, 0);
  const todayActivities = db.activities.filter((a) => a.date === today);
  const totalLoggedActivityMins = todayActivities.reduce((acc, a) => acc + a.durationMinutes, 0);

  const dailyGoalMins = db.settings.dailyFocusGoalMinutes || 180;
  const focusGoalPct = Math.min(100, Math.round((todayFocusMs / 60000 / dailyGoalMins) * 100));

  const streak = useMemo(() => {
    let count = 0;
    for (let i = 0; i < 90; i++) {
      const dIso = dateOffsetISO(-i);
      const hasSess = db.sessions.some(
        (s) => dateToISO(new Date(s.startTime)) === dIso && s.totalFocusMs > 0
      );
      const hasHab = db.habitLogs.some((l) => l.date === dIso && l.completed);
      if (hasSess || hasHab) count += 1;
      else if (i > 0) break;
    }
    return count;
  }, [db.sessions, db.habitLogs]);

  const openTasks = db.tasks.filter((t) => !t.completed).slice(0, 4);
  const dailyHabits = db.habits.filter((h) => h.frequency === 'daily');
  const habitsDoneToday = dailyHabits.filter((h) =>
    db.habitLogs.some((l) => l.habitId === h.id && l.date === today && l.completed)
  ).length;

  const isEmpty =
    db.sessions.length === 0 &&
    db.activities.length === 0 &&
    db.tasks.length === 0 &&
    db.habits.length === 0;

  const whisperContext =
    nowDate.getHours() >= 21 && focusGoalPct < 50 && todaySessions.length === 0
      ? 'missing_goal'
      : 'app_opening';
  const whisper = getVampireWhisper(db.settings, whisperContext);

  const quickStart = (minutes: number, label: string) => {
    startFocusTimer({
      name: label,
      mode: 'countdown',
      durationMs: minutes * 60 * 1000,
    });
    setNav('focus');
  };

  return (
    <div className="animate-fade-in">
      <GothicArchHeader
        title={`${greeting}, ${db.settings.name}`}
        subtitle={`${nowDate.toLocaleDateString(undefined, {
          weekday: 'long',
          month: 'long',
          day: 'numeric',
        })} · ${formatClockTime(nowDate, db.settings.preferredTimeFormat)}`}
        whisper={whisper}
        rightSlot={
          <button
            className="btn-gold"
            onClick={() => setNav('focus')}
            style={{ padding: '12px 24px' }}
          >
            <Play size={16} fill="#090809" />
            {activeTimer ? 'Resume Active Vigil' : 'Enter Eternal Hour'}
          </button>
        }
      />

      {/* Helpful first-time onboarding */}
      {isEmpty && !db.settings.onboardingDismissed && (
        <div
          className="gothic-card parchment-surface"
          style={{
            marginBottom: 20,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 16,
            flexWrap: 'wrap',
          }}
        >
          <div style={{ flex: 1, minWidth: 240 }}>
            <div className="nocturne-label text-gold">Welcome to Your Sanctuary</div>
            <p style={{ margin: '4px 0 0', color: 'var(--text-ivory)', fontSize: '0.93rem' }}>
              Begin cleanly with your first focus session, or load sample Demo Chronicle records to
              explore how timelines and insights come alive.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <button className="btn-gold" onClick={loadDemoIntoDb}>
              <Sparkles size={15} /> Load Demo Chronicle
            </button>
            <button
              className="btn-ghost"
              onClick={() => updateSettings({ onboardingDismissed: true })}
              aria-label="Dismiss welcome"
            >
              <X size={15} /> Dismiss
            </button>
          </div>
        </div>
      )}

      {hasDemoData && (
        <div
          className="gothic-card"
          style={{
            marginBottom: 18,
            padding: '10px 16px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 10,
            borderColor: 'rgba(185, 154, 105, 0.35)',
          }}
        >
          <span style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
            Sample <strong className="text-gold">Demo</strong> records are active alongside your own
            entries.
          </span>
          <button className="btn-ghost" style={{ padding: '4px 10px', fontSize: '0.78rem' }} onClick={clearDemoFromDb}>
            Clear Demo Data
          </button>
        </div>
      )}

      {/* Primary Hero: Daily Goal Arc + Quick Start Timer */}
      <div className="grid-2" style={{ marginBottom: 20 }}>
        <div
          className="gothic-card gothic-card-arch"
          style={{ display: 'flex', alignItems: 'center', gap: 24, flexWrap: 'wrap' }}
        >
          <div style={{ position: 'relative', width: 138, height: 138, flexShrink: 0 }}>
            <svg viewBox="0 0 140 140" width="138" height="138">
              <circle
                cx="70"
                cy="70"
                r="58"
                fill="none"
                stroke="rgba(185,154,105,0.14)"
                strokeWidth="7"
              />
              <circle
                cx="70"
                cy="70"
                r="58"
                fill="none"
                stroke="#B99A69"
                strokeWidth="7"
                strokeLinecap="round"
                strokeDasharray={2 * Math.PI * 58}
                strokeDashoffset={2 * Math.PI * 58 * (1 - focusGoalPct / 100)}
                transform="rotate(-90 70 70)"
                style={{ transition: 'stroke-dashoffset 0.8s ease' }}
              />
            </svg>
            <div
              style={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <span className="font-serif-num" style={{ fontSize: '2rem', color: '#B99A69', lineHeight: 1 }}>
                {focusGoalPct}%
              </span>
              <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.12em', marginTop: 4 }}>
                Daily Goal
              </span>
            </div>
          </div>

          <div style={{ flex: 1, minWidth: 180 }}>
            <div className="nocturne-label">Today's Vigil</div>
            <div className="font-serif-num" style={{ fontSize: '2.2rem', color: 'var(--text-ivory)', lineHeight: 1.05 }}>
              {formatDurationMs(todayFocusMs, false)}
            </div>
            <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginTop: 4 }}>
              Goal: {formatMinutesHuman(dailyGoalMins)} · {todaySessions.length}{' '}
              {todaySessions.length === 1 ? 'session' : 'sessions'}
            </div>
            <div style={{ display: 'flex', gap: 8, marginTop: 14, flexWrap: 'wrap' }}>
              <span className="nocturne-pill nocturne-pill-gold">
                <Flame size={12} /> {streak} {streak === 1 ? 'night' : 'nights'} streak
              </span>
              <span className="nocturne-pill">
                {formatMinutesHuman(totalLoggedActivityMins)} chronicled
              </span>
            </div>
          </div>
        </div>

        {/* Quick Start Timer */}
        <div className="gothic-card gothic-card-arch" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <div className="nocturne-label">Quick Start Timer</div>
            <h3 style={{ fontSize: '1.45rem', marginBottom: 8 }}>Begin a Deliberate Hour</h3>
            <p className="text-muted" style={{ fontSize: '0.86rem', margin: '0 0 16px' }}>
              Launch an immersive focus session in a single tap.
            </p>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <button className="btn-burgundy" onClick={() => quickStart(25, 'Twenty-Five Minute Vigil')}>
              <Timer size={14} /> 25m
            </button>
            <button className="btn-burgundy" onClick={() => quickStart(50, 'Fifty Minute Deep Study')}>
              <Timer size={14} /> 50m
            </button>
            <button className="btn-burgundy" onClick={() => quickStart(90, 'Ninety Minute Immersion')}>
              <Timer size={14} /> 90m
            </button>
            <button
              className="btn-ghost"
              onClick={() => {
                startFocusTimer({
                  name: 'Open Stopwatch Vigil',
                  mode: 'stopwatch',
                  durationMs: null,
                });
                setNav('focus');
              }}
            >
              <Clock size={14} /> Stopwatch
            </button>
            <button className="btn-ghost" onClick={() => setNav('focus')}>
              Custom…
            </button>
          </div>
        </div>
      </div>

      {/* Focused 3-column Daily Overview */}
      <div className="grid-3">
        {/* Activity Summary */}
        <div className="gothic-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <h3 style={{ fontSize: '1.25rem' }}>Activity Summary</h3>
            <button
              className="btn-ghost"
              style={{ padding: '4px 10px', fontSize: '0.78rem' }}
              onClick={() => setNav('timeline')}
            >
              Timeline
            </button>
          </div>
          {todayActivities.length === 0 && todaySessions.length === 0 ? (
            <p className="text-muted" style={{ fontSize: '0.86rem', margin: 0 }}>
              Nothing logged today yet. Start a timer or record an activity in Timeline.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {todayActivities.slice(0, 3).map((a) => (
                <div
                  key={a.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    padding: '8px 10px',
                    borderLeft: '2px solid #B99A69',
                    background: 'rgba(255,255,255,0.02)',
                    borderRadius: '0 6px 6px 0',
                    fontSize: '0.86rem',
                  }}
                >
                  <span>{a.category}</span>
                  <span className="font-mono-num text-muted">{a.durationMinutes}m</span>
                </div>
              ))}
              {todaySessions.slice(0, 2).map((s) => (
                <div
                  key={s.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    padding: '8px 10px',
                    borderLeft: '2px solid #702B3B',
                    background: 'rgba(81,33,45,0.18)',
                    borderRadius: '0 6px 6px 0',
                    fontSize: '0.86rem',
                  }}
                >
                  <span>{s.name}</span>
                  <span className="font-mono-num text-gold">{formatDurationMs(s.totalFocusMs, false)}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Task Preview */}
        <div className="gothic-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <h3 style={{ fontSize: '1.25rem' }}>Task Preview</h3>
            <button
              className="btn-ghost"
              style={{ padding: '4px 10px', fontSize: '0.78rem' }}
              onClick={() => openChamber('tasks')}
            >
              Manage
            </button>
          </div>
          {openTasks.length === 0 ? (
            <p className="text-muted" style={{ fontSize: '0.86rem', margin: 0 }}>
              All clear. Add tasks in More → Task Manager when ready.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {openTasks.map((t) => (
                <div
                  key={t.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '8px 10px',
                    borderRadius: 6,
                    border: '1px solid var(--gold-hairline)',
                  }}
                >
                  <button
                    onClick={() =>
                      updateTask({ ...t, completed: true, completedAt: today })
                    }
                    style={{ background: 'none', border: 'none', color: '#B99A69', cursor: 'pointer', padding: 0 }}
                    title="Complete task"
                  >
                    <Circle size={17} />
                  </button>
                  <div style={{ flex: 1, minWidth: 0, fontSize: '0.86rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {t.title}
                  </div>
                  <button
                    className="btn-ghost"
                    style={{ padding: '3px 8px', fontSize: '0.74rem' }}
                    onClick={() => startFocusWithTask(t)}
                  >
                    <Play size={11} /> Focus
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Habit Progress */}
        <div className="gothic-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <h3 style={{ fontSize: '1.25rem' }}>
              Habits ({habitsDoneToday}/{dailyHabits.length})
            </h3>
            <button
              className="btn-ghost"
              style={{ padding: '4px 10px', fontSize: '0.78rem' }}
              onClick={() => openChamber('habits')}
            >
              Rituals
            </button>
          </div>
          {dailyHabits.length === 0 ? (
            <p className="text-muted" style={{ fontSize: '0.86rem', margin: 0 }}>
              No daily rituals defined yet. Create habits in More → Habits &amp; Goals.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {dailyHabits.map((h) => {
                const done = db.habitLogs.some(
                  (l) => l.habitId === h.id && l.date === today && l.completed
                );
                return (
                  <button
                    key={h.id}
                    onClick={() => toggleHabitLog(h.id, today)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      padding: '8px 10px',
                      borderRadius: 6,
                      border: `1px solid ${done ? 'rgba(185,154,105,0.4)' : 'var(--gold-hairline)'}`,
                      background: done ? 'rgba(185,154,105,0.08)' : 'transparent',
                      color: 'var(--text-ivory)',
                      cursor: 'pointer',
                      textAlign: 'left',
                      fontSize: '0.86rem',
                    }}
                  >
                    {done ? <CheckCircle2 size={17} color="#B99A69" /> : <Circle size={17} color="#A99A91" />}
                    <span style={{ textDecoration: done ? 'line-through' : 'none', opacity: done ? 0.72 : 1 }}>
                      {h.name}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

import React, { useEffect, useMemo, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { useNocturne } from '../context/NocturneContext';
import { InsightsCategory, ModuleToggles } from '../types/nocturne';
import {
  dateOffsetISO,
  dateToISO,
  formatDurationMs,
  formatMinutesHuman,
  todayISO,
} from '../utils/time';
import { getVampireWhisper } from '../utils/personality';
import { GothicArchHeader, OrnamentalDivider } from './Ornaments';

type Period = 'day' | 'week' | 'month' | 'year' | 'custom';

const CATEGORIES: { id: InsightsCategory; label: string }[] = [
  { id: 'productivity', label: 'Productivity' },
  { id: 'time', label: 'Time Analytics' },
  { id: 'habits', label: 'Habits' },
  { id: 'wellness', label: 'Wellness' },
  { id: 'learning', label: 'Learning' },
  { id: 'digital', label: 'Digital Usage' },
  { id: 'growth', label: 'Personal Growth' },
  { id: 'finance', label: 'Finance' },
];

const isCategoryEnabled = (id: InsightsCategory, modules: ModuleToggles): boolean => {
  switch (id) {
    case 'productivity':
    case 'time':
      return modules.productivity;
    case 'habits':
      return modules.habits;
    case 'wellness':
      return modules.health || modules.mood;
    case 'learning':
      return modules.learning;
    case 'digital':
      return modules.digitalLife;
    case 'growth':
      return modules.growth;
    case 'finance':
      return modules.finance;
  }
};

export const ObservatoryView: React.FC = () => {
  const { db, insightsCategory, setInsightsCategory } = useNocturne();
  const [period, setPeriod] = useState<Period>('week');
  const [customStart, setCustomStart] = useState(dateOffsetISO(-14));
  const [customEnd, setCustomEnd] = useState(todayISO());

  const enabledCategories = useMemo(
    () => CATEGORIES.filter((c) => isCategoryEnabled(c.id, db.settings.modules)),
    [db.settings.modules]
  );

  useEffect(() => {
    if (enabledCategories.length > 0 && !enabledCategories.some((c) => c.id === insightsCategory)) {
      setInsightsCategory(enabledCategories[0].id);
    }
  }, [enabledCategories, insightsCategory, setInsightsCategory]);

  const { startIso, endIso } = useMemo(() => {
    const today = todayISO();
    if (period === 'day') return { startIso: today, endIso: today };
    if (period === 'week') return { startIso: dateOffsetISO(-6), endIso: today };
    if (period === 'month') return { startIso: dateOffsetISO(-29), endIso: today };
    if (period === 'year') return { startIso: dateOffsetISO(-364), endIso: today };
    return { startIso: customStart, endIso: customEnd };
  }, [period, customStart, customEnd]);

  const inRange = (iso: string) => iso >= startIso && iso <= endIso;

  const sessions = useMemo(
    () => db.sessions.filter((s) => inRange(dateToISO(new Date(s.startTime)))),
    [db.sessions, startIso, endIso]
  );
  const activities = useMemo(
    () => db.activities.filter((a) => inRange(a.date)),
    [db.activities, startIso, endIso]
  );
  const moods = useMemo(() => db.moods.filter((m) => inRange(m.date)), [db.moods, startIso, endIso]);
  const health = useMemo(() => db.health.filter((h) => inRange(h.date)), [db.health, startIso, endIso]);
  const learning = useMemo(() => db.learning.filter((l) => inRange(l.date)), [db.learning, startIso, endIso]);
  const digital = useMemo(() => db.digitalLife.filter((d) => inRange(d.date)), [db.digitalLife, startIso, endIso]);
  const finances = useMemo(() => db.finances.filter((f) => inRange(f.date)), [db.finances, startIso, endIso]);

  const totalFocusMs = sessions.reduce((a, s) => a + s.totalFocusMs, 0);
  const totalDistractedMs = sessions.reduce((a, s) => a + s.totalDistractedMs, 0);
  const avgFocusQuality =
    sessions.length > 0
      ? Math.round(sessions.reduce((a, s) => a + s.focusQuality, 0) / sessions.length)
      : 100;

  const longestSession = sessions.reduce<number>(
    (best, s) => (s.totalFocusMs > best ? s.totalFocusMs : best),
    0
  );

  // Best focus hours (24h curve)
  const hourlyFocus = useMemo(() => {
    const arr = Array.from({ length: 24 }, () => 0);
    sessions.forEach((s) => {
      const h = new Date(s.startTime).getHours();
      arr[h] += Math.round(s.totalFocusMs / 60000);
    });
    return arr;
  }, [sessions]);
  const maxHourly = Math.max(1, ...hourlyFocus);

  const activityDistribution = useMemo(() => {
    const map = new Map<string, number>();
    activities.forEach((a) => map.set(a.category, (map.get(a.category) || 0) + a.durationMinutes));
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [activities]);
  const maxActMins = Math.max(1, ...activityDistribution.map(([, m]) => m));

  const distractionBreakdown = useMemo(() => {
    const map = new Map<string, { count: number; ms: number }>();
    sessions.forEach((s) =>
      s.distractions.forEach((d) => {
        const cur = map.get(d.category) || { count: 0, ms: 0 };
        map.set(d.category, { count: cur.count + 1, ms: cur.ms + d.durationMs });
      })
    );
    return Array.from(map.entries()).sort((a, b) => b[1].ms - a[1].ms);
  }, [sessions]);

  const subjectHours = useMemo(() => {
    const map = new Map<string, number>();
    learning.forEach((l) => map.set(l.subject, (map.get(l.subject) || 0) + l.minutesSpent));
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [learning]);

  const whisper = getVampireWhisper(db.settings, 'insights');

  return (
    <div className="animate-fade-in">
      <GothicArchHeader
        title="The Observatory"
        subtitle="The mirror of your hours—organized by discipline so you see clearly without clutter."
        whisper={whisper}
        rightSlot={
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {(['day', 'week', 'month', 'year', 'custom'] as Period[]).map((p) => (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                className={period === p ? 'btn-burgundy' : 'btn-ghost'}
                style={{ textTransform: 'capitalize', fontSize: '0.82rem' }}
              >
                {p}
              </button>
            ))}
          </div>
        }
      />

      {period === 'custom' && (
        <div className="gothic-card" style={{ marginBottom: 18, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <div>
            <label className="nocturne-label">Start Date</label>
            <input type="date" className="nocturne-input" value={customStart} onChange={(e) => setCustomStart(e.target.value)} />
          </div>
          <div>
            <label className="nocturne-label">End Date</label>
            <input type="date" className="nocturne-input" value={customEnd} onChange={(e) => setCustomEnd(e.target.value)} />
          </div>
        </div>
      )}

      {/* Clean Analytics Category Pills (respects module toggles) */}
      {enabledCategories.length === 0 ? (
        <div className="gothic-card" style={{ marginBottom: 22 }}>
          <p className="text-muted" style={{ margin: 0 }}>
            All analytics modules are currently hidden in Settings &amp; Alarms. Enable at least one module to view Observatory insights.
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 22 }}>
          {enabledCategories.map((c) => (
            <button
              key={c.id}
              onClick={() => setInsightsCategory(c.id)}
              className={insightsCategory === c.id ? 'btn-gold' : 'btn-ghost'}
              style={{
                padding: '7px 14px',
                fontSize: '0.84rem',
                textTransform: 'none',
                letterSpacing: '0.02em',
              }}
            >
              {c.label}
            </button>
          ))}
        </div>
      )}

      {/* Category 1: PRODUCTIVITY */}
      {insightsCategory === 'productivity' && (
        <div style={{ display: 'grid', gap: 18 }}>
          <div className="grid-4">
            <div className="gothic-card">
              <div className="nocturne-label">Net Focus</div>
              <div className="font-serif-num text-gold" style={{ fontSize: '2rem' }}>
                {formatDurationMs(totalFocusMs, false)}
              </div>
              <div className="text-muted" style={{ fontSize: '0.78rem' }}>{sessions.length} sessions</div>
            </div>
            <div className="gothic-card">
              <div className="nocturne-label">Distracted Time</div>
              <div className="font-serif-num" style={{ fontSize: '2rem', color: '#eab2bd' }}>
                {formatDurationMs(totalDistractedMs, false)}
              </div>
              <div className="text-muted" style={{ fontSize: '0.78rem' }}>Focus Quality: {avgFocusQuality}%</div>
            </div>
            <div className="gothic-card">
              <div className="nocturne-label">Longest Session</div>
              <div className="font-serif-num" style={{ fontSize: '2rem' }}>
                {formatDurationMs(longestSession, false)}
              </div>
              <div className="text-muted" style={{ fontSize: '0.78rem' }}>In selected range</div>
            </div>
            <div className="gothic-card">
              <div className="nocturne-label">Task Completion</div>
              <div className="font-serif-num text-gold" style={{ fontSize: '2rem' }}>
                {db.tasks.length > 0
                  ? Math.round((db.tasks.filter((t) => t.completed).length / db.tasks.length) * 100)
                  : 0}
                %
              </div>
              <div className="text-muted" style={{ fontSize: '0.78rem' }}>
                {db.tasks.filter((t) => t.completed).length}/{db.tasks.length} tasks
              </div>
            </div>
          </div>

          <div className="gothic-card">
            <h3 style={{ fontSize: '1.3rem', marginBottom: 12 }}>Distraction Breakdown</h3>
            {distractionBreakdown.length === 0 ? (
              <p className="text-muted">No distractions logged in this range.</p>
            ) : (
              <div style={{ display: 'grid', gap: 8 }}>
                {distractionBreakdown.map(([cat, data]) => (
                  <div
                    key={cat}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      padding: '8px 12px',
                      borderRadius: 6,
                      border: '1px solid var(--gold-hairline)',
                    }}
                  >
                    <span>{cat}</span>
                    <span className="font-mono-num" style={{ color: '#eab2bd' }}>
                      {data.count}× · {formatDurationMs(data.ms, false)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Category 2: TIME ANALYTICS */}
      {insightsCategory === 'time' && (
        <div className="grid-2">
          <div className="gothic-card">
            <h3 style={{ fontSize: '1.3rem', marginBottom: 14 }}>Activity Distribution</h3>
            {activityDistribution.length === 0 ? (
              <p className="text-muted">No Chronicle activities in this range.</p>
            ) : (
              <div style={{ display: 'grid', gap: 10 }}>
                {activityDistribution.map(([cat, mins]) => (
                  <div key={cat}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', marginBottom: 4 }}>
                      <span>{cat}</span>
                      <span className="font-mono-num text-gold">{formatMinutesHuman(mins)}</span>
                    </div>
                    <div style={{ height: 8, background: 'rgba(255,255,255,0.05)', borderRadius: 4, overflow: 'hidden' }}>
                      <div
                        style={{
                          width: `${(mins / maxActMins) * 100}%`,
                          height: '100%',
                          background: 'linear-gradient(90deg, #51212D 0%, #B99A69 100%)',
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="gothic-card">
            <h3 style={{ fontSize: '1.3rem', marginBottom: 14 }}>Peak Focus Hours (24-Hour Curve)</h3>
            <svg viewBox="0 0 480 170" width="100%" height="170">
              {hourlyFocus.map((mins, hr) => {
                const barH = (mins / maxHourly) * 124;
                const x = hr * 20 + 2;
                return (
                  <g key={hr}>
                    <rect
                      x={x}
                      y={140 - barH}
                      width={14}
                      height={Math.max(2, barH)}
                      rx={2}
                      fill={mins > 0 ? '#B99A69' : 'rgba(185,154,105,0.12)'}
                    />
                    {hr % 4 === 0 && (
                      <text x={x + 7} y={158} textAnchor="middle" fill="#A99A91" fontSize="9" fontFamily="monospace">
                        {String(hr).padStart(2, '0')}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>
        </div>
      )}

      {/* Category 3: HABITS */}
      {insightsCategory === 'habits' && (
        <div className="gothic-card">
          <h3 style={{ fontSize: '1.3rem', marginBottom: 14 }}>Habit Consistency (Last 14 Days)</h3>
          {db.habits.length === 0 ? (
            <p className="text-muted">No habits defined yet.</p>
          ) : (
            <div style={{ display: 'grid', gap: 12 }}>
              {db.habits.map((h) => {
                const last14 = Array.from({ length: 14 }, (_, i) => dateOffsetISO(-(13 - i)));
                const doneCount = last14.filter((d) =>
                  db.habitLogs.some((l) => l.habitId === h.id && l.date === d && l.completed)
                ).length;
                const pct = Math.round((doneCount / 14) * 100);
                return (
                  <div key={h.id}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.88rem', marginBottom: 4 }}>
                      <span>{h.name}</span>
                      <span className="font-mono-num text-gold">{pct}% ({doneCount}/14)</span>
                    </div>
                    <div style={{ height: 8, background: 'rgba(255,255,255,0.05)', borderRadius: 4, overflow: 'hidden' }}>
                      <div style={{ width: `${pct}%`, height: '100%', background: '#B99A69' }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Category 4: WELLNESS */}
      {insightsCategory === 'wellness' && (
        <div className="grid-2">
          <div className="gothic-card">
            <h3 style={{ fontSize: '1.3rem', marginBottom: 12 }}>Sleep &amp; Physical Care</h3>
            {health.length === 0 ? (
              <p className="text-muted">No wellness logs in this range.</p>
            ) : (
              <div style={{ display: 'grid', gap: 8 }}>
                <div>
                  Avg Sleep:{' '}
                  <strong className="text-gold">
                    {(health.reduce((a, h) => a + h.sleepHours, 0) / health.length).toFixed(1)}h
                  </strong>
                </div>
                <div>
                  Avg Sleep Quality:{' '}
                  <strong>
                    {(health.reduce((a, h) => a + h.sleepQuality, 0) / health.length).toFixed(1)}/10
                  </strong>
                </div>
                <div>
                  Total Exercise:{' '}
                  <strong>{health.reduce((a, h) => a + h.exerciseMinutes, 0)}m</strong>
                </div>
              </div>
            )}
          </div>
          <div className="gothic-card">
            <h3 style={{ fontSize: '1.3rem', marginBottom: 12 }}>Mood &amp; Clarity Averages</h3>
            {moods.length === 0 ? (
              <p className="text-muted">No mood logs in this range.</p>
            ) : (
              <div style={{ display: 'grid', gap: 8 }}>
                <div>Clarity: <strong className="text-gold">{(moods.reduce((a, m) => a + m.mentalClarity, 0) / moods.length).toFixed(1)}/10</strong></div>
                <div>Energy: <strong>{(moods.reduce((a, m) => a + m.energy, 0) / moods.length).toFixed(1)}/10</strong></div>
                <div>Stress: <strong>{(moods.reduce((a, m) => a + m.stressLevel, 0) / moods.length).toFixed(1)}/10</strong></div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Category 5: LEARNING */}
      {insightsCategory === 'learning' && (
        <div className="gothic-card">
          <h3 style={{ fontSize: '1.3rem', marginBottom: 14 }}>Subject-Wise Study Hours</h3>
          {subjectHours.length === 0 ? (
            <p className="text-muted">No learning logs in this range.</p>
          ) : (
            <div style={{ display: 'grid', gap: 10 }}>
              {subjectHours.map(([sub, mins]) => (
                <div key={sub} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', border: '1px solid var(--gold-hairline)', borderRadius: 6 }}>
                  <span>{sub}</span>
                  <span className="font-mono-num text-gold">{formatMinutesHuman(mins)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Category 6: DIGITAL USAGE */}
      {insightsCategory === 'digital' && (
        <div className="gothic-card">
          <h3 style={{ fontSize: '1.3rem', marginBottom: 12 }}>Manual Screen-Time Summary</h3>
          {digital.length === 0 ? (
            <p className="text-muted">No digital usage entries in this range.</p>
          ) : (
            <div className="grid-4">
              <div><div className="nocturne-label">Social Media</div><div className="font-serif-num text-gold" style={{ fontSize: '1.6rem' }}>{formatMinutesHuman(digital.reduce((a, d) => a + d.socialMediaMinutes, 0))}</div></div>
              <div><div className="nocturne-label">Entertainment</div><div className="font-serif-num" style={{ fontSize: '1.6rem' }}>{formatMinutesHuman(digital.reduce((a, d) => a + d.entertainmentMinutes, 0))}</div></div>
              <div><div className="nocturne-label">Gaming</div><div className="font-serif-num" style={{ fontSize: '1.6rem' }}>{formatMinutesHuman(digital.reduce((a, d) => a + d.gamingMinutes, 0))}</div></div>
              <div><div className="nocturne-label">Browsing</div><div className="font-serif-num" style={{ fontSize: '1.6rem' }}>{formatMinutesHuman(digital.reduce((a, d) => a + d.browsingMinutes, 0))}</div></div>
            </div>
          )}
        </div>
      )}

      {/* Category 7: PERSONAL GROWTH */}
      {insightsCategory === 'growth' && (
        <div className="gothic-card">
          <h3 style={{ fontSize: '1.3rem', marginBottom: 12 }}>Goals &amp; Milestones</h3>
          {db.growth.length === 0 ? (
            <p className="text-muted">No growth records yet.</p>
          ) : (
            <div style={{ display: 'grid', gap: 10 }}>
              {db.growth.map((g) => (
                <div key={g.id} style={{ padding: '10px 12px', border: '1px solid var(--gold-hairline)', borderRadius: 6 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <strong>{g.title}</strong>
                    <span className="font-mono-num text-gold">{g.progress}%</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Category 8: FINANCE */}
      {insightsCategory === 'finance' && (
        <div className="gothic-card">
          <h3 style={{ fontSize: '1.3rem', marginBottom: 12 }}>Treasury Summary</h3>
          <div className="grid-3">
            <div>
              <div className="nocturne-label">Income</div>
              <div className="font-serif-num text-gold" style={{ fontSize: '1.8rem' }}>
                ${finances.filter((f) => f.type === 'income').reduce((a, f) => a + f.amount, 0).toFixed(2)}
              </div>
            </div>
            <div>
              <div className="nocturne-label">Expenses</div>
              <div className="font-serif-num" style={{ fontSize: '1.8rem', color: '#eab2bd' }}>
                ${finances.filter((f) => f.type === 'expense').reduce((a, f) => a + f.amount, 0).toFixed(2)}
              </div>
            </div>
            <div>
              <div className="nocturne-label">Savings</div>
              <div className="font-serif-num" style={{ fontSize: '1.8rem' }}>
                ${finances.filter((f) => f.type === 'savings').reduce((a, f) => a + f.amount, 0).toFixed(2)}
              </div>
            </div>
          </div>
        </div>
      )}

      <OrnamentalDivider label="Observatory Note" />
      <div className="gothic-card" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <Sparkles size={18} color="#B99A69" />
        <span className="text-muted" style={{ fontSize: '0.88rem' }}>
          All charts reflect your actual saved IndexedDB records for {startIso} through {endIso}.
        </span>
      </div>
    </div>
  );
};

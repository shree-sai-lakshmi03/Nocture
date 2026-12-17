import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Calendar,
  Clock,
  Edit2,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useNocturne } from '../context/NocturneContext';
import { ActivityEntry, DEFAULT_ACTIVITY_CATEGORIES } from '../types/nocturne';
import {
  dateToISO,
  formatClockTime,
  formatDurationMs,
  formatHHMM,
  formatMinutesHuman,
  hhmmToMinutes,
  todayISO,
  uid,
} from '../utils/time';
import { getVampireWhisper } from '../utils/personality';
import { GothicArchHeader } from './Ornaments';

interface UnifiedTimelineEvent {
  id: string;
  sortMinutes: number;
  timeLabel: string;
  kind: 'activity' | 'session' | 'distraction' | 'journal';
  title: string;
  subtitle: string;
  durationLabel?: string;
  isDemo?: boolean;
  rawActivity?: ActivityEntry;
  rawSessionId?: string;
  rawJournalId?: string;
}

export const ChronicleView: React.FC = () => {
  const {
    db,
    addActivity,
    updateActivity,
    deleteActivity,
    deleteSession,
    deleteJournal,
    updateSettings,
  } = useNocturne();

  const [selectedDate, setSelectedDate] = useState(todayISO());
  const [searchQuery, setSearchQuery] = useState('');
  const [showCalendarModal, setShowCalendarModal] = useState(false);
  const [showActivityModal, setShowActivityModal] = useState(false);

  // Activity form state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:00');
  const [category, setCategory] = useState('Studying');
  const [subcategory, setSubcategory] = useState('');
  const [notes, setNotes] = useState('');
  const [mood, setMood] = useState('Focused');
  const [energyLevel, setEnergyLevel] = useState(7);
  const [productivityRating, setProductivityRating] = useState(8);
  const [tagsInput, setTagsInput] = useState('');
  const [allowOverlap, setAllowOverlap] = useState(false);
  const [customCatInput, setCustomCatInput] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const allCategories = useMemo(
    () => [...DEFAULT_ACTIVITY_CATEGORIES, ...db.settings.customCategories],
    [db.settings.customCategories]
  );

  const dayActivities = useMemo(
    () => db.activities.filter((a) => a.date === selectedDate),
    [db.activities, selectedDate]
  );

  const daySessions = useMemo(
    () => db.sessions.filter((s) => dateToISO(new Date(s.startTime)) === selectedDate),
    [db.sessions, selectedDate]
  );

  const dayJournals = useMemo(
    () => db.journals.filter((j) => j.date === selectedDate),
    [db.journals, selectedDate]
  );

  // Unified chronological stream
  const unifiedEvents = useMemo(() => {
    const events: UnifiedTimelineEvent[] = [];

    dayActivities.forEach((a) => {
      events.push({
        id: `act_${a.id}`,
        sortMinutes: hhmmToMinutes(a.startTime),
        timeLabel: `${formatHHMM(a.startTime, db.settings.preferredTimeFormat)} – ${formatHHMM(
          a.endTime,
          db.settings.preferredTimeFormat
        )}`,
        kind: 'activity',
        title: a.subcategory ? `${a.category} · ${a.subcategory}` : a.category,
        subtitle: a.notes || `Mood: ${a.mood} · Energy ${a.energyLevel}/10`,
        durationLabel: formatMinutesHuman(a.durationMinutes),
        isDemo: a.isDemo,
        rawActivity: a,
      });
    });

    daySessions.forEach((s) => {
      const sd = new Date(s.startTime);
      const startMins = sd.getHours() * 60 + sd.getMinutes();
      events.push({
        id: `sess_${s.id}`,
        sortMinutes: startMins,
        timeLabel: formatClockTime(s.startTime, db.settings.preferredTimeFormat),
        kind: 'session',
        title: `Focus: ${s.name}`,
        subtitle: `Quality ${s.focusQuality}% · ${s.distractions.length} ${
          s.distractions.length === 1 ? 'distraction' : 'distractions'
        }${s.notes ? ` · ${s.notes}` : ''}`,
        durationLabel: formatDurationMs(s.totalFocusMs, false),
        isDemo: s.isDemo,
        rawSessionId: s.id,
      });

      s.distractions.forEach((d) => {
        const dd = new Date(d.startTime);
        events.push({
          id: `dist_${d.id}`,
          sortMinutes: dd.getHours() * 60 + dd.getMinutes(),
          timeLabel: formatClockTime(d.startTime, db.settings.preferredTimeFormat),
          kind: 'distraction',
          title: `Interruption: ${d.category}`,
          subtitle: d.notes || `During "${s.name}"`,
          durationLabel: formatDurationMs(d.durationMs, false),
          isDemo: s.isDemo,
        });
      });
    });

    dayJournals.forEach((j) => {
      const jd = new Date(j.createdAt);
      events.push({
        id: `jrn_${j.id}`,
        sortMinutes: jd.getHours() * 60 + jd.getMinutes(),
        timeLabel: formatClockTime(j.createdAt, db.settings.preferredTimeFormat),
        kind: 'journal',
        title: `${j.type}: ${j.title}`,
        subtitle: j.content.slice(0, 140) + (j.content.length > 140 ? '…' : ''),
        isDemo: j.isDemo,
        rawJournalId: j.id,
      });
    });

    const q = searchQuery.trim().toLowerCase();
    return events
      .filter(
        (ev) =>
          !q ||
          ev.title.toLowerCase().includes(q) ||
          ev.subtitle.toLowerCase().includes(q)
      )
      .sort((a, b) => a.sortMinutes - b.sortMinutes);
  }, [dayActivities, daySessions, dayJournals, db.settings.preferredTimeFormat, searchQuery]);

  const openNewModal = () => {
    setEditingId(null);
    setStartTime('09:00');
    setEndTime('10:00');
    setCategory('Studying');
    setSubcategory('');
    setNotes('');
    setTagsInput('');
    setErrorMsg('');
    setShowActivityModal(true);
  };

  const openEditModal = (a: ActivityEntry) => {
    setEditingId(a.id);
    setSelectedDate(a.date);
    setStartTime(a.startTime);
    setEndTime(a.endTime);
    setCategory(a.category);
    setSubcategory(a.subcategory);
    setNotes(a.notes);
    setMood(a.mood);
    setEnergyLevel(a.energyLevel);
    setProductivityRating(a.productivityRating);
    setTagsInput(a.tags.join(', '));
    setAllowOverlap(Boolean(a.allowOverlap));
    setErrorMsg('');
    setShowActivityModal(true);
  };

  const handleSaveActivity = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const sMin = hhmmToMinutes(startTime);
    const eMin = hhmmToMinutes(endTime);
    if (eMin <= sMin) {
      setErrorMsg('End time must be after start time.');
      return;
    }

    if (!allowOverlap) {
      const conflict = dayActivities.find((a) => {
        if (editingId && a.id === editingId) return false;
        const as = hhmmToMinutes(a.startTime);
        const ae = hhmmToMinutes(a.endTime);
        return sMin < ae && eMin > as;
      });
      if (conflict) {
        setErrorMsg(
          `Overlaps with "${conflict.category}" (${conflict.startTime}–${conflict.endTime}). Enable overlap if intentional.`
        );
        return;
      }
    }

    const entry: ActivityEntry = {
      id: editingId || uid('act'),
      date: selectedDate,
      startTime,
      endTime,
      durationMinutes: eMin - sMin,
      category,
      subcategory,
      notes,
      mood,
      energyLevel,
      productivityRating,
      tags: tagsInput
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      allowOverlap,
    };

    if (editingId) updateActivity(entry);
    else addActivity(entry);

    setShowActivityModal(false);
    setEditingId(null);
  };

  const handleAddCustomCat = () => {
    const t = customCatInput.trim();
    if (!t || allCategories.includes(t)) return;
    updateSettings({ customCategories: [...db.settings.customCategories, t] });
    setCategory(t);
    setCustomCatInput('');
  };

  const monthGrid = useMemo(() => {
    const [y, m] = selectedDate.split('-').map(Number);
    const firstDay = new Date(y, m - 1, 1);
    const daysInMonth = new Date(y, m, 0).getDate();
    const startWeekday = firstDay.getDay();
    const cells: (string | null)[] = [];
    for (let i = 0; i < startWeekday; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push(`${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
    }
    return cells;
  }, [selectedDate]);

  const whisper = getVampireWhisper(db.settings, 'timeline');

  return (
    <div className="animate-fade-in">
      <GothicArchHeader
        title="The Chronicle"
        subtitle="Your unified chronological memory—every session, activity, interruption, and diary entry."
        whisper={whisper}
        rightSlot={
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <input
              type="date"
              className="nocturne-input"
              style={{ width: 'auto' }}
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
            />
            <button className="btn-ghost" onClick={() => setShowCalendarModal(true)}>
              <Calendar size={15} /> Month View
            </button>
            <button className="btn-gold" onClick={openNewModal}>
              <Plus size={15} /> Log Activity
            </button>
          </div>
        }
      />

      {/* 24-Hour Ribbon */}
      <div className="gothic-card" style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, flexWrap: 'wrap', gap: 10 }}>
          <span style={{ fontFamily: 'var(--font-serif)', fontSize: '1.2rem' }}>
            24-Hour Architecture · {selectedDate}
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Search size={14} color="#A99A91" />
            <input
              className="nocturne-input"
              style={{ width: 210, padding: '6px 10px', fontSize: '0.84rem' }}
              placeholder="Search this day..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>
        <div
          style={{
            position: 'relative',
            height: 38,
            background: 'rgba(9,8,9,0.85)',
            border: '1px solid var(--gold-hairline)',
            borderRadius: 6,
            overflow: 'hidden',
          }}
        >
          {dayActivities.map((a) => {
            const left = (hhmmToMinutes(a.startTime) / 1440) * 100;
            const width = Math.max(0.8, (a.durationMinutes / 1440) * 100);
            return (
              <div
                key={a.id}
                title={`${a.category} (${a.startTime}–${a.endTime})`}
                style={{
                  position: 'absolute',
                  left: `${left}%`,
                  width: `${width}%`,
                  top: 4,
                  bottom: 4,
                  background: 'linear-gradient(180deg, #702B3B 0%, #51212D 100%)',
                  border: '1px solid rgba(185,154,105,0.55)',
                  borderRadius: 3,
                  fontSize: '0.68rem',
                  color: '#E8DED1',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  overflow: 'hidden',
                  padding: '0 4px',
                }}
              >
                {width > 5 ? a.category : ''}
              </div>
            );
          })}
          {daySessions.map((s) => {
            const sd = new Date(s.startTime);
            const startMin = sd.getHours() * 60 + sd.getMinutes();
            const durMin = Math.max(5, Math.round(s.totalFocusMs / 60000));
            return (
              <div
                key={s.id}
                title={`Focus: ${s.name}`}
                style={{
                  position: 'absolute',
                  left: `${(startMin / 1440) * 100}%`,
                  width: `${Math.max(0.8, (durMin / 1440) * 100)}%`,
                  top: 4,
                  bottom: 4,
                  background: 'rgba(185,154,105,0.35)',
                  border: '1px solid #B99A69',
                  borderRadius: 3,
                }}
              />
            );
          })}
        </div>
        <div
          style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', color: 'var(--text-dim)', marginTop: 4 }}
          className="font-mono-num"
        >
          <span>00:00</span>
          <span>06:00</span>
          <span>12:00</span>
          <span>18:00</span>
          <span>24:00</span>
        </div>
      </div>

      {/* Unified Chronological Stream */}
      <div className="gothic-card">
        <h3 style={{ fontSize: '1.35rem', marginBottom: 16 }}>Chronological Stream</h3>
        {unifiedEvents.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '32px 12px' }}>
            <p className="text-muted" style={{ marginBottom: 14 }}>
              No records archived on {selectedDate}.
            </p>
            <button className="btn-burgundy" onClick={openNewModal}>
              <Plus size={14} /> Log First Activity
            </button>
          </div>
        ) : (
          <div style={{ display: 'grid', gap: 10 }}>
            {unifiedEvents.map((ev) => {
              const borderColor =
                ev.kind === 'session'
                  ? '#B99A69'
                  : ev.kind === 'distraction'
                  ? '#a84d5e'
                  : ev.kind === 'journal'
                  ? '#9c83a6'
                  : '#702B3B';

              return (
                <div
                  key={ev.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    gap: 12,
                    padding: '12px 14px',
                    borderRadius: 8,
                    borderLeft: `3px solid ${borderColor}`,
                    borderTop: '1px solid var(--gold-hairline)',
                    borderRight: '1px solid var(--gold-hairline)',
                    borderBottom: '1px solid var(--gold-hairline)',
                    background: 'rgba(255,255,255,0.015)',
                  }}
                >
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <span className="font-mono-num text-gold" style={{ fontSize: '0.8rem' }}>
                        {ev.timeLabel}
                      </span>
                      <strong style={{ fontSize: '0.96rem' }}>{ev.title}</strong>
                      {ev.durationLabel && (
                        <span className="nocturne-pill" style={{ fontSize: '0.7rem' }}>
                          {ev.durationLabel}
                        </span>
                      )}
                      {ev.kind === 'journal' && <BookOpen size={13} color="#B99A69" />}
                      {ev.kind === 'session' && <Clock size={13} color="#B99A69" />}
                      {ev.isDemo && <span className="nocturne-pill">Demo</span>}
                    </div>
                    {ev.subtitle && (
                      <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginTop: 4 }}>
                        {ev.subtitle}
                      </div>
                    )}
                  </div>

                  <div style={{ display: 'flex', gap: 6 }}>
                    {ev.rawActivity && (
                      <>
                        <button
                          className="btn-ghost"
                          style={{ padding: '4px 8px' }}
                          onClick={() => openEditModal(ev.rawActivity!)}
                          title="Edit activity"
                        >
                          <Edit2 size={13} />
                        </button>
                        <button
                          className="btn-ghost"
                          style={{ padding: '4px 8px' }}
                          onClick={() => deleteActivity(ev.rawActivity!.id)}
                          title="Delete activity"
                        >
                          <Trash2 size={13} />
                        </button>
                      </>
                    )}
                    {ev.rawSessionId && (
                      <button
                        className="btn-ghost"
                        style={{ padding: '4px 8px' }}
                        onClick={() => deleteSession(ev.rawSessionId!)}
                        title="Delete session"
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                    {ev.rawJournalId && (
                      <button
                        className="btn-ghost"
                        style={{ padding: '4px 8px' }}
                        onClick={() => deleteJournal(ev.rawJournalId!)}
                        title="Delete journal entry"
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Log / Edit Activity Modal */}
      {showActivityModal && (
        <div className="modal-backdrop">
          <div className="modal-panel">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3 style={{ fontSize: '1.5rem' }}>{editingId ? 'Edit Activity' : 'Log Activity'}</h3>
              <button className="btn-ghost" style={{ padding: '4px 8px' }} onClick={() => setShowActivityModal(false)}>
                <X size={15} />
              </button>
            </div>
            <form onSubmit={handleSaveActivity} style={{ display: 'grid', gap: 12 }}>
              <div className="grid-2">
                <div>
                  <label className="nocturne-label">Start Time</label>
                  <input type="time" className="nocturne-input" value={startTime} onChange={(e) => setStartTime(e.target.value)} required />
                </div>
                <div>
                  <label className="nocturne-label">End Time</label>
                  <input type="time" className="nocturne-input" value={endTime} onChange={(e) => setEndTime(e.target.value)} required />
                </div>
              </div>
              <div className="grid-2">
                <div>
                  <label className="nocturne-label">Category</label>
                  <select className="nocturne-select" value={category} onChange={(e) => setCategory(e.target.value)}>
                    {allCategories.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="nocturne-label">Subcategory</label>
                  <input className="nocturne-input" value={subcategory} onChange={(e) => setSubcategory(e.target.value)} placeholder="Optional detail" />
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <input className="nocturne-input" placeholder="Add custom category..." value={customCatInput} onChange={(e) => setCustomCatInput(e.target.value)} />
                <button type="button" className="btn-ghost" onClick={handleAddCustomCat}>Add</button>
              </div>
              <div className="grid-3">
                <div>
                  <label className="nocturne-label">Mood</label>
                  <input className="nocturne-input" value={mood} onChange={(e) => setMood(e.target.value)} />
                </div>
                <div>
                  <label className="nocturne-label">Energy (1-10)</label>
                  <input type="number" min={1} max={10} className="nocturne-input" value={energyLevel} onChange={(e) => setEnergyLevel(Number(e.target.value))} />
                </div>
                <div>
                  <label className="nocturne-label">Productivity</label>
                  <input type="number" min={1} max={10} className="nocturne-input" value={productivityRating} onChange={(e) => setProductivityRating(Number(e.target.value))} />
                </div>
              </div>
              <div>
                <label className="nocturne-label">Notes</label>
                <textarea rows={2} className="nocturne-textarea" value={notes} onChange={(e) => setNotes(e.target.value)} />
              </div>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                <input type="checkbox" checked={allowOverlap} onChange={(e) => setAllowOverlap(e.target.checked)} />
                Allow overlap with existing blocks
              </label>
              {errorMsg && (
                <div style={{ color: '#eab2bd', fontSize: '0.84rem', padding: '8px 10px', background: 'rgba(168,77,94,0.18)', borderRadius: 6 }}>
                  {errorMsg}
                </div>
              )}
              <div style={{ display: 'flex', gap: 10 }}>
                <button type="submit" className="btn-gold" style={{ flex: 1 }}>
                  {editingId ? 'Save Changes' : 'Save Activity'}
                </button>
                <button type="button" className="btn-ghost" onClick={() => setShowActivityModal(false)}>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Monthly Calendar Modal */}
      {showCalendarModal && (
        <div className="modal-backdrop">
          <div className="modal-panel" style={{ maxWidth: 620 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h3 style={{ fontSize: '1.45rem' }}>Monthly Archive ({selectedDate.slice(0, 7)})</h3>
              <button className="btn-ghost" style={{ padding: '4px 8px' }} onClick={() => setShowCalendarModal(false)}>
                <X size={15} />
              </button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 6, textAlign: 'center', fontSize: '0.76rem', color: 'var(--text-muted)', marginBottom: 6 }}>
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                <div key={d}>{d}</div>
              ))}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 6 }}>
              {monthGrid.map((iso, idx) => {
                if (!iso) return <div key={idx} />;
                const logs =
                  db.activities.filter((a) => a.date === iso).length +
                  db.sessions.filter((s) => dateToISO(new Date(s.startTime)) === iso).length;
                return (
                  <button
                    key={iso}
                    onClick={() => {
                      setSelectedDate(iso);
                      setShowCalendarModal(false);
                    }}
                    style={{
                      padding: '8px 4px',
                      borderRadius: 6,
                      border: `1px solid ${iso === selectedDate ? '#B99A69' : 'var(--gold-hairline)'}`,
                      background: logs > 0 ? 'rgba(81,33,45,0.28)' : 'transparent',
                      color: 'var(--text-ivory)',
                      cursor: 'pointer',
                    }}
                  >
                    <div className="font-mono-num" style={{ fontSize: '0.85rem' }}>{Number(iso.slice(8))}</div>
                    <div style={{ fontSize: '0.68rem', color: logs > 0 ? '#B99A69' : 'var(--text-dim)' }}>
                      {logs > 0 ? `${logs}` : '—'}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

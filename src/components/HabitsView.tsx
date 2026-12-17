import React, { useState } from 'react';
import { CheckCircle2, Circle, Flame, Plus, Trash2 } from 'lucide-react';
import { useNocturne } from '../context/NocturneContext';
import { HabitItem } from '../types/nocturne';
import { dateOffsetISO, todayISO, uid } from '../utils/time';
import { GothicArchHeader } from './Ornaments';

export const HabitsView: React.FC = () => {
  const { db, addHabit, deleteHabit, toggleHabitLog } = useNocturne();
  const [name, setName] = useState('');
  const [frequency, setFrequency] = useState<HabitItem['frequency']>('daily');
  const [category, setCategory] = useState('Self-improvement');

  const today = todayISO();
  const last14Days = Array.from({ length: 14 }, (_, i) => dateOffsetISO(-(13 - i)));

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    addHabit({
      id: uid('hab'),
      name: name.trim(),
      frequency,
      category,
      targetCount: 1,
      reminderTime: '',
      createdAt: today,
    });
    setName('');
  };

  const getHabitStreak = (habitId: string): number => {
    let s = 0;
    for (let i = 0; i < 60; i++) {
      const d = dateOffsetISO(-i);
      const done = db.habitLogs.some((l) => l.habitId === habitId && l.date === d && l.completed);
      if (done) s += 1;
      else if (i > 0) break;
    }
    return s;
  };

  return (
    <div className="animate-fade-in">
      <GothicArchHeader
        title="Habit Rituals"
        subtitle="Forge unbreakable nocturnal and daily rituals. Track streaks, completion rates, and 14-day consistency."
      />

      <div className="gothic-card" style={{ marginBottom: 22 }}>
        <form onSubmit={handleCreate} style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <div style={{ flex: 2, minWidth: 200 }}>
            <label className="nocturne-label">New Habit Ritual</label>
            <input
              className="nocturne-input"
              placeholder="e.g., 30 Minutes Candlelit Reading"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>
          <div style={{ minWidth: 130 }}>
            <label className="nocturne-label">Frequency</label>
            <select
              className="nocturne-select"
              value={frequency}
              onChange={(e) => setFrequency(e.target.value as HabitItem['frequency'])}
            >
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
            </select>
          </div>
          <div style={{ minWidth: 150 }}>
            <label className="nocturne-label">Category</label>
            <input
              className="nocturne-input"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            />
          </div>
          <button type="submit" className="btn-gold">
            <Plus size={16} /> Create Ritual
          </button>
        </form>
      </div>

      {db.habits.length === 0 ? (
        <div className="gothic-card">
          <p className="text-taupe">No habits sculpted yet. Add your first ritual above.</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 14 }}>
          {db.habits.map((h) => {
            const streak = getHabitStreak(h.id);
            const completed14 = last14Days.filter((d) =>
              db.habitLogs.some((l) => l.habitId === h.id && l.date === d && l.completed)
            ).length;
            const rate = Math.round((completed14 / 14) * 100);
            const doneToday = db.habitLogs.some(
              (l) => l.habitId === h.id && l.date === today && l.completed
            );

            return (
              <div key={h.id} className="gothic-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 14 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <button
                      onClick={() => toggleHabitLog(h.id, today)}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#B69A65', padding: 0 }}
                    >
                      {doneToday ? <CheckCircle2 size={24} /> : <Circle size={24} color="#A99A91" />}
                    </button>
                    <div>
                      <h3 style={{ fontSize: '1.25rem' }}>
                        {h.name} {h.isDemo && <span className="nocturne-pill">Demo</span>}
                      </h3>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-taupe)' }}>
                        {h.frequency.toUpperCase()} · {h.category} · 14-Day Consistency: <strong className="text-gold">{rate}%</strong>
                      </div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span className="nocturne-pill nocturne-pill-gold">
                      <Flame size={13} /> {streak} streak
                    </span>
                    <button className="btn-ghost" style={{ padding: '5px 8px' }} onClick={() => deleteHabit(h.id)}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                {/* 14-day calendar strip */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(14, minmax(0, 1fr))', gap: 6 }}>
                  {last14Days.map((d) => {
                    const done = db.habitLogs.some(
                      (l) => l.habitId === h.id && l.date === d && l.completed
                    );
                    return (
                      <button
                        key={d}
                        onClick={() => toggleHabitLog(h.id, d)}
                        title={`${d} — ${done ? 'Completed' : 'Missed'}`}
                        style={{
                          padding: '6px 2px',
                          borderRadius: 5,
                          border: `1px solid ${done ? '#B69A65' : 'var(--gold-hairline)'}`,
                          background: done ? 'rgba(182,154,101,0.22)' : 'rgba(255,255,255,0.02)',
                          color: done ? '#E8DED1' : 'var(--text-muted)',
                          fontSize: '0.68rem',
                          cursor: 'pointer',
                        }}
                        className="font-mono-num"
                      >
                        {d.slice(8)}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

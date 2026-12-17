import React, { useEffect, useMemo, useState } from 'react';
import { Lock, Plus, Search, Trash2, Unlock } from 'lucide-react';
import { useNocturne } from '../context/NocturneContext';
import { JournalType } from '../types/nocturne';
import { verifyPasscode } from '../db/storage';
import { todayISO, uid } from '../utils/time';
import { GothicArchHeader } from './Ornaments';

const JOURNAL_TYPES: JournalType[] = [
  'Daily Diary',
  'Morning Journal',
  'Evening Journal',
  'Gratitude Journal',
  'Brain Dump',
  'Emotional Reflection',
  'Focus Session Note',
  'Weekly Reflection',
  'Monthly Retrospective',
];

export const JournalView: React.FC = () => {
  const { db, addJournal, deleteJournal } = useNocturne();

  const [unlocked, setUnlocked] = useState(!db.settings.journalPinHash);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');

  useEffect(() => {
    setUnlocked(!db.settings.journalPinHash);
    setPinInput('');
    setPinError('');
  }, [db.settings.journalPinHash]);

  const [type, setType] = useState<JournalType>('Evening Journal');
  const [date, setDate] = useState(todayISO());
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [mood, setMood] = useState('Contemplative');
  const [tags, setTags] = useState('');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.journals.filter(
      (j) =>
        !q ||
        j.title.toLowerCase().includes(q) ||
        j.content.toLowerCase().includes(q) ||
        j.tags.some((t) => t.toLowerCase().includes(q))
    );
  }, [db.journals, search]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;
    addJournal({
      id: uid('jrn'),
      date,
      createdAt: Date.now(),
      type,
      title: title.trim() || `${type} — ${date}`,
      content: content.trim(),
      mood,
      tags: tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
    });
    setTitle('');
    setContent('');
    setTags('');
  };

  if (!unlocked && db.settings.journalPinHash) {
    const handleUnlock = async (e: React.FormEvent) => {
      e.preventDefault();
      const ok = await verifyPasscode(pinInput, db.settings.journalPinHash);
      if (ok) {
        setUnlocked(true);
        setPinInput('');
        setPinError('');
      } else {
        setPinError('Incorrect passcode.');
      }
    };

    return (
      <div className="animate-fade-in">
        <GothicArchHeader
          title="The Private Diary"
          subtitle="Your personal archive is sealed."
        />
        <form
          onSubmit={handleUnlock}
          className="gothic-card parchment-surface"
          style={{ maxWidth: 420, margin: '40px auto', textAlign: 'center' }}
        >
          <Lock size={28} color="#B69A65" style={{ marginBottom: 12 }} />
          <h3 style={{ fontSize: '1.4rem', marginBottom: 8 }}>Enter Sanctuary Passcode</h3>
          <input
            type="password"
            className="nocturne-input"
            placeholder="Passcode..."
            value={pinInput}
            onChange={(e) => setPinInput(e.target.value)}
            style={{ marginBottom: 12, textAlign: 'center' }}
            autoFocus
          />
          {pinError && <div style={{ color: '#e2a5af', fontSize: '0.84rem', marginBottom: 10 }}>{pinError}</div>}
          <button type="submit" className="btn-gold">
            <Unlock size={15} /> Unseal Diary
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      <GothicArchHeader
        title="The Private Diary"
        subtitle="An antique parchment-inspired sanctuary for nocturnal reflections, gratitude, and unguarded thought."
        rightSlot={
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <Search size={15} color="#A99A91" />
            <input
              className="nocturne-input"
              style={{ width: 210 }}
              placeholder="Search entries or tags..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {db.settings.journalPinHash && (
              <button
                type="button"
                className="btn-ghost"
                onClick={() => setUnlocked(false)}
                title="Seal Diary"
              >
                <Lock size={14} /> Seal
              </button>
            )}
          </div>
        }
      />

      <div className="grid-2">
        {/* Parchment Editor */}
        <div className="gothic-card parchment-surface">
          <h3 style={{ fontSize: '1.45rem', marginBottom: 14, color: '#B69A65' }}>
            Inscribe New Entry
          </h3>
          <form onSubmit={handleSave} style={{ display: 'grid', gap: 12 }}>
            <div className="grid-2">
              <div>
                <label className="nocturne-label">Entry Type</label>
                <select
                  className="nocturne-select"
                  value={type}
                  onChange={(e) => setType(e.target.value as JournalType)}
                >
                  {JOURNAL_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="nocturne-label">Date</label>
                <input
                  type="date"
                  className="nocturne-input"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
              </div>
            </div>

            <div className="grid-2">
              <div>
                <label className="nocturne-label">Title</label>
                <input
                  className="nocturne-input"
                  placeholder="Title of this entry..."
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>
              <div>
                <label className="nocturne-label">Mood Association</label>
                <input
                  className="nocturne-input"
                  value={mood}
                  onChange={(e) => setMood(e.target.value)}
                />
              </div>
            </div>

            <div>
              <label className="nocturne-label">Manuscript</label>
              <textarea
                rows={9}
                className="nocturne-textarea"
                style={{
                  fontFamily: 'var(--font-serif)',
                  fontSize: '1.12rem',
                  lineHeight: 1.75,
                  background: 'rgba(12, 9, 10, 0.78)',
                }}
                placeholder="Write freely in the quiet of the night..."
                value={content}
                onChange={(e) => setContent(e.target.value)}
                required
              />
            </div>

            <div>
              <label className="nocturne-label">Tags (comma-separated)</label>
              <input
                className="nocturne-input"
                placeholder="reflection, gratitude, midnight"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
              />
            </div>

            <button type="submit" className="btn-gold">
              <Plus size={16} /> Seal Entry
            </button>
          </form>
        </div>

        {/* Entries Archive */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {filtered.length === 0 ? (
            <div className="gothic-card">
              <p className="text-taupe">No journal entries match your view.</p>
            </div>
          ) : (
            filtered.map((j) => (
              <div key={j.id} className="gothic-card parchment-surface">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                  <div>
                    <div style={{ fontSize: '0.74rem', letterSpacing: '0.14em', textTransform: 'uppercase', color: '#B69A65' }}>
                      {j.type} · {j.date} · {j.mood}
                    </div>
                    <h3 style={{ fontSize: '1.35rem', marginTop: 2 }}>
                      {j.title}
                    </h3>
                  </div>
                  <button className="btn-ghost" style={{ padding: '4px 8px' }} onClick={() => deleteJournal(j.id)}>
                    <Trash2 size={14} />
                  </button>
                </div>
                <p style={{ fontFamily: 'var(--font-serif)', fontSize: '1.08rem', lineHeight: 1.7, color: 'var(--text-ivory)', whiteSpace: 'pre-wrap', margin: '12px 0' }}>
                  {j.content}
                </p>
                {j.tags.length > 0 && (
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {j.tags.map((t) => (
                      <span key={t} className="nocturne-pill">
                        #{t}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

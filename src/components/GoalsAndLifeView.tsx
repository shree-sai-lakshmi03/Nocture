import React, { useEffect, useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useNocturne } from '../context/NocturneContext';
import { GrowthEntry } from '../types/nocturne';
import { todayISO, uid } from '../utils/time';
import { GothicArchHeader } from './Ornaments';

type LifeTab = 'growth' | 'mood' | 'health' | 'learning' | 'digital' | 'finance';

export const GoalsAndLifeView: React.FC = () => {
  const {
    db,
    addGrowth,
    updateGrowth,
    deleteGrowth,
    addMood,
    deleteMood,
    upsertHealth,
    deleteHealth,
    addLearning,
    deleteLearning,
    addDigitalLife,
    deleteDigitalLife,
    addFinance,
    deleteFinance,
  } = useNocturne();

  const [tab, setTab] = useState<LifeTab>('growth');
  const today = todayISO();

  // Growth state
  const [gTitle, setGTitle] = useState('');
  const [gType, setGType] = useState<GrowthEntry['type']>('goal');
  const [gTarget, setGTarget] = useState('');
  const [gLearned, setGLearned] = useState('');
  const [gImproved, setGImproved] = useState('');
  const [gChange, setGChange] = useState('');

  // Mood state
  const [moodText, setMoodText] = useState('Calm & Contemplative');
  const [emotionalState, setEmotionalState] = useState('Grounded');
  const [stress, setStress] = useState(3);
  const [anxiety, setAnxiety] = useState(2);
  const [motivation, setMotivation] = useState(7);
  const [energy, setEnergy] = useState(7);
  const [clarity, setClarity] = useState(8);
  const [moodNotes, setMoodNotes] = useState('');

  // Health state
  const [sleepHours, setSleepHours] = useState(7.5);
  const [sleepQuality, setSleepQuality] = useState(8);
  const [waterMl, setWaterMl] = useState(2000);
  const [exerciseMins, setExerciseMins] = useState(30);
  const [steps, setSteps] = useState(6000);
  const [skincare, setSkincare] = useState(true);
  const [mealsNotes, setMealsNotes] = useState('');

  // Learning state
  const [subject, setSubject] = useState('');
  const [learnMins, setLearnMins] = useState(45);
  const [topic, setTopic] = useState('');
  const [bookTitle, setBookTitle] = useState('');
  const [pagesRead, setPagesRead] = useState(0);

  // Digital state
  const [socialMins, setSocialMins] = useState(20);
  const [entMins, setEntMins] = useState(30);
  const [gameMins, setGameMins] = useState(0);
  const [browseMins, setBrowseMins] = useState(25);
  const [digNotes, setDigNotes] = useState('');

  // Finance state
  const [finType, setFinType] = useState<'expense' | 'income' | 'savings'>('expense');
  const [finAmount, setFinAmount] = useState(0);
  const [finCat, setFinCat] = useState('General');
  const [finDesc, setFinDesc] = useState('');

  const availableTabs: { id: LifeTab; label: string; enabled: boolean }[] = useMemo(
    () => [
      { id: 'growth', label: 'Personal Growth', enabled: db.settings.modules.growth },
      { id: 'mood', label: 'Mood & Emotion', enabled: db.settings.modules.mood },
      { id: 'health', label: 'Health & Wellness', enabled: db.settings.modules.health },
      { id: 'learning', label: 'Learning & Books', enabled: db.settings.modules.learning },
      { id: 'digital', label: 'Digital Life', enabled: db.settings.modules.digitalLife },
      { id: 'finance', label: 'Personal Finance', enabled: db.settings.modules.finance },
    ],
    [db.settings.modules]
  );

  const enabledTabs = useMemo(() => availableTabs.filter((t) => t.enabled), [availableTabs]);

  useEffect(() => {
    if (enabledTabs.length > 0 && !enabledTabs.some((t) => t.id === tab)) {
      setTab(enabledTabs[0].id);
    }
  }, [enabledTabs, tab]);

  const totalIncome = db.finances.filter((f) => f.type === 'income').reduce((a, f) => a + f.amount, 0);
  const totalExpenses = db.finances.filter((f) => f.type === 'expense').reduce((a, f) => a + f.amount, 0);
  const totalSavings = db.finances.filter((f) => f.type === 'savings').reduce((a, f) => a + f.amount, 0);

  return (
    <div className="animate-fade-in">
      <GothicArchHeader
        title="Goals & Life Sanctuary"
        subtitle="Track personal growth, emotional weather, wellness, knowledge, digital boundaries, and personal finance."
        rightSlot={
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {availableTabs
              .filter((t) => t.enabled)
              .map((t) => (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  className={tab === t.id ? 'btn-burgundy' : 'btn-ghost'}
                  style={{ fontSize: '0.82rem' }}
                >
                  {t.label}
                </button>
              ))}
          </div>
        }
      />

      {tab === 'growth' && (
        <div className="grid-2">
          <div className="gothic-card">
            <h3 style={{ fontSize: '1.35rem', marginBottom: 14 }}>Log Goal, Milestone or Review</h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!gTitle.trim()) return;
                addGrowth({
                  id: uid('grw'),
                  date: today,
                  title: gTitle.trim(),
                  type: gType,
                  status: 'active',
                  targetDate: gTarget,
                  progress: 0,
                  thingsLearned: gLearned,
                  thingsImproved: gImproved,
                  thingsToChange: gChange,
                  notes: '',
                });
                setGTitle('');
                setGLearned('');
                setGImproved('');
                setGChange('');
              }}
              style={{ display: 'grid', gap: 12 }}
            >
              <div>
                <label className="nocturne-label">Title</label>
                <input className="nocturne-input" value={gTitle} onChange={(e) => setGTitle(e.target.value)} required />
              </div>
              <div className="grid-2">
                <div>
                  <label className="nocturne-label">Type</label>
                  <select className="nocturne-select" value={gType} onChange={(e) => setGType(e.target.value as GrowthEntry['type'])}>
                    <option value="goal">Goal</option>
                    <option value="milestone">Milestone</option>
                    <option value="achievement">Achievement</option>
                    <option value="challenge">Challenge</option>
                    <option value="reflection">Monthly Self-Review</option>
                  </select>
                </div>
                <div>
                  <label className="nocturne-label">Target Date</label>
                  <input type="date" className="nocturne-input" value={gTarget} onChange={(e) => setGTarget(e.target.value)} />
                </div>
              </div>
              <div>
                <label className="nocturne-label">Things Learned</label>
                <input className="nocturne-input" value={gLearned} onChange={(e) => setGLearned(e.target.value)} />
              </div>
              <div>
                <label className="nocturne-label">Things Improved</label>
                <input className="nocturne-input" value={gImproved} onChange={(e) => setGImproved(e.target.value)} />
              </div>
              <div>
                <label className="nocturne-label">Things to Change</label>
                <input className="nocturne-input" value={gChange} onChange={(e) => setGChange(e.target.value)} />
              </div>
              <button type="submit" className="btn-gold">
                <Plus size={15} /> Save Growth Record
              </button>
            </form>
          </div>

          <div style={{ display: 'grid', gap: 12 }}>
            {db.growth.map((g) => (
              <div key={g.id} className="gothic-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <span className="nocturne-pill nocturne-pill-gold">{g.type}</span>
                    <h4 style={{ fontSize: '1.2rem', marginTop: 6 }}>{g.title}</h4>
                  </div>
                  <button className="btn-ghost" style={{ padding: '4px 8px' }} onClick={() => deleteGrowth(g.id)}>
                    <Trash2 size={14} />
                  </button>
                </div>
                <div style={{ marginTop: 10 }}>
                  <label className="nocturne-label">Progress ({g.progress}%)</label>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={g.progress}
                    onChange={(e) => updateGrowth({ ...g, progress: Number(e.target.value) })}
                    style={{ width: '100%', accentColor: '#B69A65' }}
                  />
                </div>
                {g.thingsLearned && <p style={{ fontSize: '0.84rem', color: 'var(--text-taupe)', margin: '6px 0 0' }}>Learned: {g.thingsLearned}</p>}
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'mood' && (
        <div className="grid-2">
          <div className="gothic-card">
            <h3 style={{ fontSize: '1.35rem', marginBottom: 6 }}>Emotional Weather</h3>
            <p className="text-taupe" style={{ fontSize: '0.84rem', marginBottom: 14 }}>
              Observe your inner state gently and without judgment.
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                addMood({
                  id: uid('mood'),
                  date: today,
                  timestamp: Date.now(),
                  mood: moodText,
                  emotionalState,
                  stressLevel: stress,
                  anxietyLevel: anxiety,
                  motivation,
                  energy,
                  mentalClarity: clarity,
                  notes: moodNotes,
                });
                setMoodNotes('');
              }}
              style={{ display: 'grid', gap: 12 }}
            >
              <div className="grid-2">
                <div>
                  <label className="nocturne-label">Daily Mood</label>
                  <input className="nocturne-input" value={moodText} onChange={(e) => setMoodText(e.target.value)} />
                </div>
                <div>
                  <label className="nocturne-label">Emotional State</label>
                  <input className="nocturne-input" value={emotionalState} onChange={(e) => setEmotionalState(e.target.value)} />
                </div>
              </div>
              <div className="grid-3">
                <div>
                  <label className="nocturne-label">Stress ({stress}/10)</label>
                  <input type="range" min={1} max={10} value={stress} onChange={(e) => setStress(Number(e.target.value))} style={{ width: '100%', accentColor: '#B69A65' }} />
                </div>
                <div>
                  <label className="nocturne-label">Anxiety ({anxiety}/10)</label>
                  <input type="range" min={1} max={10} value={anxiety} onChange={(e) => setAnxiety(Number(e.target.value))} style={{ width: '100%', accentColor: '#B69A65' }} />
                </div>
                <div>
                  <label className="nocturne-label">Clarity ({clarity}/10)</label>
                  <input type="range" min={1} max={10} value={clarity} onChange={(e) => setClarity(Number(e.target.value))} style={{ width: '100%', accentColor: '#B69A65' }} />
                </div>
              </div>
              <div className="grid-2">
                <div>
                  <label className="nocturne-label">Motivation ({motivation}/10)</label>
                  <input type="range" min={1} max={10} value={motivation} onChange={(e) => setMotivation(Number(e.target.value))} style={{ width: '100%', accentColor: '#B69A65' }} />
                </div>
                <div>
                  <label className="nocturne-label">Energy ({energy}/10)</label>
                  <input type="range" min={1} max={10} value={energy} onChange={(e) => setEnergy(Number(e.target.value))} style={{ width: '100%', accentColor: '#B69A65' }} />
                </div>
              </div>
              <div>
                <label className="nocturne-label">Reflection</label>
                <textarea rows={2} className="nocturne-textarea" value={moodNotes} onChange={(e) => setMoodNotes(e.target.value)} />
              </div>
              <button type="submit" className="btn-gold">Record Mood</button>
            </form>
          </div>
          <div style={{ display: 'grid', gap: 10 }}>
            {db.moods.map((m) => (
              <div key={m.id} className="gothic-card">
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <strong>{m.mood} ({m.emotionalState})</strong>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <span className="text-taupe font-mono-num" style={{ fontSize: '0.8rem' }}>{m.date}</span>
                    <button className="btn-ghost" style={{ padding: '3px 7px' }} onClick={() => deleteMood(m.id)}><Trash2 size={13} /></button>
                  </div>
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-taupe)', marginTop: 4 }}>
                  Clarity {m.mentalClarity}/10 · Energy {m.energy}/10 · Motivation {m.motivation}/10 · Stress {m.stressLevel}/10
                </div>
                {m.notes && <p style={{ fontSize: '0.84rem', marginTop: 6, marginBottom: 0 }}>{m.notes}</p>}
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'health' && (
        <div className="grid-2">
          <div className="gothic-card">
            <h3 style={{ fontSize: '1.35rem', marginBottom: 14 }}>Health &amp; Wellness (Optional)</h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                upsertHealth({
                  id: uid('hlth'),
                  date: today,
                  sleepHours,
                  sleepQuality,
                  waterMl,
                  mealsNotes,
                  exerciseMinutes: exerciseMins,
                  walkingSteps: steps,
                  restMinutes: 30,
                  skincareDone: skincare,
                  personalCareNotes: '',
                  customGoalNotes: '',
                });
              }}
              style={{ display: 'grid', gap: 12 }}
            >
              <div className="grid-2">
                <div>
                  <label className="nocturne-label">Sleep Hours</label>
                  <input type="number" step="0.5" className="nocturne-input" value={sleepHours} onChange={(e) => setSleepHours(Number(e.target.value))} />
                </div>
                <div>
                  <label className="nocturne-label">Sleep Quality (1-10)</label>
                  <input type="number" min={1} max={10} className="nocturne-input" value={sleepQuality} onChange={(e) => setSleepQuality(Number(e.target.value))} />
                </div>
              </div>
              <div className="grid-3">
                <div>
                  <label className="nocturne-label">Water (ml)</label>
                  <input type="number" className="nocturne-input" value={waterMl} onChange={(e) => setWaterMl(Number(e.target.value))} />
                </div>
                <div>
                  <label className="nocturne-label">Exercise (min)</label>
                  <input type="number" className="nocturne-input" value={exerciseMins} onChange={(e) => setExerciseMins(Number(e.target.value))} />
                </div>
                <div>
                  <label className="nocturne-label">Steps</label>
                  <input type="number" className="nocturne-input" value={steps} onChange={(e) => setSteps(Number(e.target.value))} />
                </div>
              </div>
              <div>
                <label className="nocturne-label">Meals &amp; Nourishment</label>
                <input className="nocturne-input" value={mealsNotes} onChange={(e) => setMealsNotes(e.target.value)} />
              </div>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.88rem' }}>
                <input type="checkbox" checked={skincare} onChange={(e) => setSkincare(e.target.checked)} />
                Skincare &amp; Personal Care Ritual Completed
              </label>
              <button type="submit" className="btn-gold">Save Wellness Log</button>
            </form>
          </div>
          <div style={{ display: 'grid', gap: 10 }}>
            {db.health.map((h) => (
              <div key={h.id} className="gothic-card">
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <strong className="text-gold">{h.date}</strong>
                  <button className="btn-ghost" style={{ padding: '3px 7px' }} onClick={() => deleteHealth(h.id)}><Trash2 size={13} /></button>
                </div>
                <div style={{ fontSize: '0.84rem', color: 'var(--text-taupe)', marginTop: 6 }}>
                  Sleep: {h.sleepHours}h ({h.sleepQuality}/10) · Water: {h.waterMl}ml · Exercise: {h.exerciseMinutes}m · Steps: {h.walkingSteps}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'learning' && (
        <div className="grid-2">
          <div className="gothic-card">
            <h3 style={{ fontSize: '1.35rem', marginBottom: 14 }}>Learning &amp; Library</h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!subject.trim()) return;
                addLearning({
                  id: uid('lrn'),
                  date: today,
                  subject: subject.trim(),
                  minutesSpent: learnMins,
                  topicCompleted: topic,
                  bookTitle,
                  pagesRead,
                  courseName: '',
                  skillLearned: '',
                  isRevision: false,
                  notes: '',
                });
                setSubject('');
                setTopic('');
              }}
              style={{ display: 'grid', gap: 12 }}
            >
              <div className="grid-2">
                <div>
                  <label className="nocturne-label">Subject / Discipline</label>
                  <input className="nocturne-input" value={subject} onChange={(e) => setSubject(e.target.value)} required />
                </div>
                <div>
                  <label className="nocturne-label">Minutes Studied</label>
                  <input type="number" className="nocturne-input" value={learnMins} onChange={(e) => setLearnMins(Number(e.target.value))} />
                </div>
              </div>
              <div>
                <label className="nocturne-label">Topic Completed</label>
                <input className="nocturne-input" value={topic} onChange={(e) => setTopic(e.target.value)} />
              </div>
              <div className="grid-2">
                <div>
                  <label className="nocturne-label">Book / Manuscript</label>
                  <input className="nocturne-input" value={bookTitle} onChange={(e) => setBookTitle(e.target.value)} />
                </div>
                <div>
                  <label className="nocturne-label">Pages Read</label>
                  <input type="number" className="nocturne-input" value={pagesRead} onChange={(e) => setPagesRead(Number(e.target.value))} />
                </div>
              </div>
              <button type="submit" className="btn-gold">Archive Study Session</button>
            </form>
          </div>
          <div style={{ display: 'grid', gap: 10 }}>
            {db.learning.map((l) => (
              <div key={l.id} className="gothic-card">
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <strong>{l.subject} — {l.minutesSpent}m</strong>
                  <button className="btn-ghost" style={{ padding: '3px 7px' }} onClick={() => deleteLearning(l.id)}><Trash2 size={13} /></button>
                </div>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-taupe)', marginTop: 4 }}>
                  {l.topicCompleted && `Topic: ${l.topicCompleted} · `}
                  {l.bookTitle && `Book: ${l.bookTitle} (${l.pagesRead} pages)`}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'digital' && (
        <div className="grid-2">
          <div className="gothic-card">
            <h3 style={{ fontSize: '1.35rem', marginBottom: 6 }}>Digital Life Ledger</h3>
            <p className="text-taupe" style={{ fontSize: '0.82rem', marginBottom: 14 }}>
              Manually log screen-time and digital habits. Nocturne never claims automatic OS app tracking without system integrations.
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                addDigitalLife({
                  id: uid('dig'),
                  date: today,
                  socialMediaMinutes: socialMins,
                  entertainmentMinutes: entMins,
                  gamingMinutes: gameMins,
                  browsingMinutes: browseMins,
                  digitalDistractionsCount: 0,
                  screenTimeTotalMinutes: socialMins + entMins + gameMins + browseMins,
                  appNotes: digNotes,
                });
                setDigNotes('');
              }}
              style={{ display: 'grid', gap: 12 }}
            >
              <div className="grid-2">
                <div>
                  <label className="nocturne-label">Social Media (min)</label>
                  <input type="number" className="nocturne-input" value={socialMins} onChange={(e) => setSocialMins(Number(e.target.value))} />
                </div>
                <div>
                  <label className="nocturne-label">Entertainment (min)</label>
                  <input type="number" className="nocturne-input" value={entMins} onChange={(e) => setEntMins(Number(e.target.value))} />
                </div>
              </div>
              <div className="grid-2">
                <div>
                  <label className="nocturne-label">Gaming (min)</label>
                  <input type="number" className="nocturne-input" value={gameMins} onChange={(e) => setGameMins(Number(e.target.value))} />
                </div>
                <div>
                  <label className="nocturne-label">Browsing (min)</label>
                  <input type="number" className="nocturne-input" value={browseMins} onChange={(e) => setBrowseMins(Number(e.target.value))} />
                </div>
              </div>
              <div>
                <label className="nocturne-label">App Notes</label>
                <input className="nocturne-input" value={digNotes} onChange={(e) => setDigNotes(e.target.value)} />
              </div>
              <button type="submit" className="btn-gold">Log Digital Usage</button>
            </form>
          </div>
          <div style={{ display: 'grid', gap: 10 }}>
            {db.digitalLife.map((d) => (
              <div key={d.id} className="gothic-card">
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <strong className="text-gold">{d.date} — {d.screenTimeTotalMinutes}m</strong>
                  <button className="btn-ghost" style={{ padding: '3px 7px' }} onClick={() => deleteDigitalLife(d.id)}><Trash2 size={13} /></button>
                </div>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-taupe)', marginTop: 4 }}>
                  Social: {d.socialMediaMinutes}m · Ent: {d.entertainmentMinutes}m · Gaming: {d.gamingMinutes}m · Browsing: {d.browsingMinutes}m
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'finance' && (
        <div className="grid-2">
          <div className="gothic-card">
            <h3 style={{ fontSize: '1.35rem', marginBottom: 14 }}>Personal Treasury</h3>
            <div className="grid-3" style={{ marginBottom: 16 }}>
              <div>
                <div className="nocturne-label">Income</div>
                <div className="font-mono-num text-gold">${totalIncome.toFixed(2)}</div>
              </div>
              <div>
                <div className="nocturne-label">Expenses</div>
                <div className="font-mono-num" style={{ color: '#e2a5af' }}>${totalExpenses.toFixed(2)}</div>
              </div>
              <div>
                <div className="nocturne-label">Savings</div>
                <div className="font-mono-num">${totalSavings.toFixed(2)}</div>
              </div>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (finAmount <= 0) return;
                addFinance({
                  id: uid('fin'),
                  date: today,
                  type: finType,
                  amount: finAmount,
                  category: finCat,
                  description: finDesc,
                });
                setFinAmount(0);
                setFinDesc('');
              }}
              style={{ display: 'grid', gap: 12 }}
            >
              <div className="grid-2">
                <div>
                  <label className="nocturne-label">Type</label>
                  <select className="nocturne-select" value={finType} onChange={(e) => setFinType(e.target.value as 'expense' | 'income' | 'savings')}>
                    <option value="expense">Expense</option>
                    <option value="income">Income</option>
                    <option value="savings">Savings</option>
                  </select>
                </div>
                <div>
                  <label className="nocturne-label">Amount</label>
                  <input type="number" step="0.01" className="nocturne-input" value={finAmount} onChange={(e) => setFinAmount(Number(e.target.value))} required />
                </div>
              </div>
              <div className="grid-2">
                <div>
                  <label className="nocturne-label">Category</label>
                  <input className="nocturne-input" value={finCat} onChange={(e) => setFinCat(e.target.value)} />
                </div>
                <div>
                  <label className="nocturne-label">Description</label>
                  <input className="nocturne-input" value={finDesc} onChange={(e) => setFinDesc(e.target.value)} />
                </div>
              </div>
              <button type="submit" className="btn-gold">Record Entry</button>
            </form>
          </div>
          <div style={{ display: 'grid', gap: 10 }}>
            {db.finances.map((f) => (
              <div key={f.id} className="gothic-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <strong>{f.category}</strong> — {f.description || f.type}
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-taupe)' }}>{f.date} · {f.type}</div>
                </div>
                <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                  <span className="font-mono-num text-gold">${f.amount.toFixed(2)}</span>
                  <button className="btn-ghost" style={{ padding: '3px 7px' }} onClick={() => deleteFinance(f.id)}><Trash2 size={13} /></button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

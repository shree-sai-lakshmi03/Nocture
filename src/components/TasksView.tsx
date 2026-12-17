import React, { useState } from 'react';
import { CheckCircle2, Circle, Play, Plus, Trash2 } from 'lucide-react';
import { useNocturne } from '../context/NocturneContext';
import { DEFAULT_ACTIVITY_CATEGORIES, TaskItem } from '../types/nocturne';
import { todayISO, uid } from '../utils/time';
import { GothicArchHeader } from './Ornaments';

export const TasksView: React.FC = () => {
  const { db, addTask, updateTask, deleteTask, startFocusWithTask } = useNocturne();

  const [scopeFilter, setScopeFilter] = useState<'all' | TaskItem['scope']>('all');
  const [title, setTitle] = useState('');
  const [scope, setScope] = useState<TaskItem['scope']>('daily');
  const [priority, setPriority] = useState<TaskItem['priority']>('medium');
  const [deadline, setDeadline] = useState(todayISO());
  const [category, setCategory] = useState('Studying');
  const [estimatedMinutes, setEstimatedMinutes] = useState(45);
  const [recurring, setRecurring] = useState<TaskItem['recurring']>('none');
  const [notes, setNotes] = useState('');
  const [newSubtaskByTask, setNewSubtaskByTask] = useState<Record<string, string>>({});

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    addTask({
      id: uid('task'),
      title: title.trim(),
      scope,
      priority,
      deadline,
      category,
      estimatedMinutes: Math.max(1, estimatedMinutes),
      actualMinutes: 0,
      completed: false,
      completedAt: null,
      recurring,
      subtasks: [],
      notes,
      reminderTime: '',
      createdAt: todayISO(),
    });
    setTitle('');
    setNotes('');
  };

  const filtered = db.tasks.filter((t) => (scopeFilter === 'all' ? true : t.scope === scopeFilter));

  return (
    <div className="animate-fade-in">
      <GothicArchHeader
        title="Tasks & Sovereign Mandates"
        subtitle="Organize daily, weekly, monthly, and long-term ambitions. Link any task directly to the Focus Sanctuary."
        rightSlot={
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {(['all', 'daily', 'weekly', 'monthly', 'long_term'] as const).map((s) => (
              <button
                key={s}
                onClick={() => setScopeFilter(s)}
                className={scopeFilter === s ? 'btn-burgundy' : 'btn-ghost'}
                style={{ textTransform: 'capitalize', fontSize: '0.82rem' }}
              >
                {s.replace('_', ' ')}
              </button>
            ))}
          </div>
        }
      />

      <div className="grid-2">
        {/* Create Task */}
        <div className="gothic-card">
          <h3 style={{ fontSize: '1.35rem', marginBottom: 14 }}>Inscribe New Task</h3>
          <form onSubmit={handleAdd} style={{ display: 'grid', gap: 12 }}>
            <div>
              <label className="nocturne-label">Task Title</label>
              <input
                className="nocturne-input"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Complete Chapter IV Draft"
                required
              />
            </div>

            <div className="grid-2">
              <div>
                <label className="nocturne-label">Scope</label>
                <select
                  className="nocturne-select"
                  value={scope}
                  onChange={(e) => setScope(e.target.value as TaskItem['scope'])}
                >
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                  <option value="long_term">Long-Term Goal</option>
                </select>
              </div>
              <div>
                <label className="nocturne-label">Priority</label>
                <select
                  className="nocturne-select"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as TaskItem['priority'])}
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="critical">Critical</option>
                </select>
              </div>
            </div>

            <div className="grid-3">
              <div>
                <label className="nocturne-label">Deadline</label>
                <input
                  type="date"
                  className="nocturne-input"
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                />
              </div>
              <div>
                <label className="nocturne-label">Est. Minutes</label>
                <input
                  type="number"
                  min={1}
                  className="nocturne-input"
                  value={estimatedMinutes}
                  onChange={(e) => setEstimatedMinutes(Number(e.target.value))}
                />
              </div>
              <div>
                <label className="nocturne-label">Recurring</label>
                <select
                  className="nocturne-select"
                  value={recurring}
                  onChange={(e) => setRecurring(e.target.value as TaskItem['recurring'])}
                >
                  <option value="none">One-time</option>
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                </select>
              </div>
            </div>

            <div>
              <label className="nocturne-label">Category</label>
              <select
                className="nocturne-select"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {[...DEFAULT_ACTIVITY_CATEGORIES, ...db.settings.customCategories].map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="nocturne-label">Notes</label>
              <textarea
                rows={2}
                className="nocturne-textarea"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            <button type="submit" className="btn-gold">
              <Plus size={16} /> Add Task
            </button>
          </form>
        </div>

        {/* Task List */}
        <div className="gothic-card">
          <h3 style={{ fontSize: '1.35rem', marginBottom: 14 }}>
            Active Ledger ({filtered.filter((t) => !t.completed).length} open / {filtered.length} total)
          </h3>
          {filtered.length === 0 ? (
            <p className="text-taupe" style={{ fontSize: '0.88rem' }}>
              No tasks in this scope. Create one to begin tracking estimated vs. actual duration.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, maxHeight: 560, overflowY: 'auto' }}>
              {filtered.map((t) => (
                <div
                  key={t.id}
                  style={{
                    padding: '12px 14px',
                    borderRadius: 8,
                    border: `1px solid ${t.completed ? 'rgba(124,150,120,0.35)' : 'var(--gold-hairline)'}`,
                    background: 'rgba(255,255,255,0.015)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
                    <button
                      onClick={() =>
                        updateTask({
                          ...t,
                          completed: !t.completed,
                          completedAt: !t.completed ? todayISO() : null,
                        })
                      }
                      style={{ background: 'none', border: 'none', color: '#B69A65', cursor: 'pointer', padding: '2px 0' }}
                    >
                      {t.completed ? <CheckCircle2 size={19} /> : <Circle size={19} />}
                    </button>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: '0.96rem', textDecoration: t.completed ? 'line-through' : 'none', opacity: t.completed ? 0.65 : 1 }}>
                        {t.title} {t.isDemo && <span className="nocturne-pill">Demo</span>}
                      </div>
                      <div style={{ fontSize: '0.76rem', color: 'var(--text-taupe)', marginTop: 3, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        <span className="nocturne-pill nocturne-pill-wine">{t.priority}</span>
                        <span>{t.scope.replace('_', ' ')}</span>
                        <span>Est: {t.estimatedMinutes}m</span>
                        <span className="text-gold">Actual: {t.actualMinutes}m</span>
                        {t.deadline && <span>Due: {t.deadline}</span>}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      {!t.completed && (
                        <button
                          className="btn-ghost"
                          style={{ padding: '4px 9px', fontSize: '0.76rem' }}
                          onClick={() => startFocusWithTask(t)}
                        >
                          <Play size={12} /> Focus
                        </button>
                      )}
                      <button
                        className="btn-ghost"
                        style={{ padding: '4px 8px' }}
                        onClick={() => deleteTask(t.id)}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>

                  {/* Subtasks */}
                  <div style={{ marginTop: 10, paddingLeft: 28 }}>
                    {t.subtasks.map((st) => (
                      <div
                        key={st.id}
                        onClick={() =>
                          updateTask({
                            ...t,
                            subtasks: t.subtasks.map((x) =>
                              x.id === st.id ? { ...x, completed: !x.completed } : x
                            ),
                          })
                        }
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 8,
                          fontSize: '0.82rem',
                          color: st.completed ? 'var(--text-muted)' : 'var(--text-taupe)',
                          textDecoration: st.completed ? 'line-through' : 'none',
                          cursor: 'pointer',
                          marginBottom: 4,
                        }}
                      >
                        {st.completed ? <CheckCircle2 size={13} color="#B69A65" /> : <Circle size={13} />}
                        <span>{st.title}</span>
                      </div>
                    ))}
                    <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
                      <input
                        className="nocturne-input"
                        style={{ padding: '4px 8px', fontSize: '0.78rem' }}
                        placeholder="Add subtask..."
                        value={newSubtaskByTask[t.id] || ''}
                        onChange={(e) =>
                          setNewSubtaskByTask((prev) => ({ ...prev, [t.id]: e.target.value }))
                        }
                      />
                      <button
                        type="button"
                        className="btn-ghost"
                        style={{ padding: '4px 9px', fontSize: '0.76rem' }}
                        onClick={() => {
                          const subTitle = (newSubtaskByTask[t.id] || '').trim();
                          if (!subTitle) return;
                          updateTask({
                            ...t,
                            subtasks: [...t.subtasks, { id: uid('sub'), title: subTitle, completed: false }],
                          });
                          setNewSubtaskByTask((prev) => ({ ...prev, [t.id]: '' }));
                        }}
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

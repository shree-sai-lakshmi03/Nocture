import React from 'react';
import {
  BarChart3,
  BellRing,
  CalendarClock,
  Clock,
  Compass,
  Home,
  RotateCcw,
  X,
} from 'lucide-react';
import { NocturneProvider, useNocturne } from './context/NocturneContext';
import { PrimaryNav } from './types/nocturne';
import { BlackRoseIcon } from './components/Ornaments';
import { SanctuaryHome } from './components/SanctuaryHome';
import { ImmersiveFocusTimer } from './components/ImmersiveFocusTimer';
import { ChronicleView } from './components/ChronicleView';
import { ObservatoryView } from './components/ObservatoryView';
import { MoreChambersView } from './components/MoreChambersView';

const PRIMARY_NAV: {
  id: PrimaryNav;
  label: string;
  subtitle: string;
  icon: React.ComponentType<{ size?: number | string }>;
}[] = [
  { id: 'home', label: 'Home', subtitle: 'The Sanctuary', icon: Home },
  { id: 'focus', label: 'Focus', subtitle: 'The Eternal Hour', icon: Clock },
  { id: 'timeline', label: 'Timeline', subtitle: 'The Chronicle', icon: CalendarClock },
  { id: 'insights', label: 'Insights', subtitle: 'The Observatory', icon: BarChart3 },
  { id: 'more', label: 'More', subtitle: 'Private Chambers', icon: Compass },
];

const NocturneShell: React.FC = () => {
  const {
    loaded,
    nav,
    setNav,
    setMoreChamber,
    activeTimer,
    ringingAlarmLabel,
    dismissAlarm,
    snoozeAlarm,
    isFullscreenFocus,
    undoToast,
    triggerUndo,
    dismissUndo,
  } = useNocturne();

  if (!loaded) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 14,
        }}
      >
        <BlackRoseIcon size={42} />
        <div className="font-serif" style={{ fontSize: '1.65rem', color: '#B99A69', letterSpacing: '0.2em' }}>
          NOCTURNE
        </div>
        <div className="text-muted" style={{ fontSize: '0.86rem' }}>
          Unsealing your sanctuary...
        </div>
      </div>
    );
  }

  const handleNavClick = (id: PrimaryNav) => {
    setNav(id);
    if (id === 'more') setMoreChamber('menu');
  };

  return (
    <div className="nocturne-shell">
      {!isFullscreenFocus && (
        <aside className="nocturne-sidebar">
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 11,
              padding: '4px 8px 20px',
              borderBottom: '1px solid var(--gold-hairline)',
              marginBottom: 18,
            }}
          >
            <BlackRoseIcon size={28} />
            <div>
              <div
                className="font-serif"
                style={{ fontSize: '1.4rem', letterSpacing: '0.16em', color: '#E8DED1', lineHeight: 1 }}
              >
                NOCTURNE
              </div>
              <div
                style={{
                  fontSize: '0.67rem',
                  letterSpacing: '0.14em',
                  color: '#B99A69',
                  textTransform: 'uppercase',
                  marginTop: 4,
                }}
              >
                Personal Sanctuary
              </div>
            </div>
          </div>

          <nav style={{ display: 'flex', flexDirection: 'column', gap: 6, flex: 1 }}>
            {PRIMARY_NAV.map((item) => {
              const Icon = item.icon;
              const active = nav === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleNavClick(item.id)}
                  className={`nav-item ${active ? 'active' : ''}`}
                >
                  <Icon size={18} />
                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                    <span style={{ lineHeight: 1.15 }}>{item.label}</span>
                    <span style={{ fontSize: '0.69rem', color: 'var(--text-dim)' }}>{item.subtitle}</span>
                  </div>
                  {item.id === 'focus' && activeTimer && activeTimer.status !== 'completed' && (
                    <span
                      style={{
                        marginLeft: 'auto',
                        width: 8,
                        height: 8,
                        borderRadius: '50%',
                        background: activeTimer.status === 'distracted' ? '#eab2bd' : '#B99A69',
                      }}
                    />
                  )}
                </button>
              );
            })}
          </nav>

          <div
            style={{
              paddingTop: 14,
              borderTop: '1px solid var(--gold-hairline)',
              fontSize: '0.76rem',
              color: 'var(--text-dim)',
              fontStyle: 'italic',
              fontFamily: 'var(--font-serif)',
            }}
          >
            “Your time is your immortal currency. Spend it deliberately.”
          </div>
        </aside>
      )}

      <main className="nocturne-main">
        {nav === 'home' && <SanctuaryHome />}
        {nav === 'focus' && <ImmersiveFocusTimer />}
        {nav === 'timeline' && <ChronicleView />}
        {nav === 'insights' && <ObservatoryView />}
        {nav === 'more' && <MoreChambersView />}
      </main>

      {!isFullscreenFocus && (
        <nav className="nocturne-mobile-nav" aria-label="Primary Navigation">
          {PRIMARY_NAV.map((item) => {
            const Icon = item.icon;
            const active = nav === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNavClick(item.id)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: active ? '#B99A69' : '#A99A91',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 3,
                  padding: '6px 4px',
                  fontSize: '0.68rem',
                  cursor: 'pointer',
                }}
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      )}

      {/* Undo Toast */}
      {undoToast && (
        <div className="undo-toast">
          <span style={{ fontSize: '0.86rem' }}>{undoToast.label}</span>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <button
              className="btn-gold"
              style={{ padding: '5px 12px', fontSize: '0.78rem' }}
              onClick={triggerUndo}
            >
              <RotateCcw size={13} /> Undo
            </button>
            <button
              onClick={dismissUndo}
              style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 2 }}
              aria-label="Dismiss undo"
            >
              <X size={15} />
            </button>
          </div>
        </div>
      )}

      {/* Global Alarm Modal */}
      {ringingAlarmLabel && (
        <div className="modal-backdrop">
          <div className="modal-panel" style={{ textAlign: 'center', maxWidth: 440 }}>
            <BellRing size={36} color="#B99A69" style={{ marginBottom: 12 }} />
            <div style={{ fontSize: '0.75rem', letterSpacing: '0.2em', textTransform: 'uppercase', color: '#B99A69' }}>
              Sanctuary Alarm
            </div>
            <h2 style={{ fontSize: '1.85rem', margin: '8px 0 18px' }}>{ringingAlarmLabel}</h2>
            <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
              <button className="btn-gold" onClick={dismissAlarm}>
                Dismiss Alarm
              </button>
              <button className="btn-ghost" onClick={() => snoozeAlarm(5)}>
                Snooze 5m
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export function App() {
  return (
    <NocturneProvider>
      <NocturneShell />
    </NocturneProvider>
  );
}

export default App;

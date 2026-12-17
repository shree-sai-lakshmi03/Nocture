import React from 'react';

export const BlackRoseIcon: React.FC<{ size?: number; className?: string }> = ({
  size = 24,
  className = '',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 32 32"
    fill="none"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M16 28V16M16 22C12 22 9 19 9 16M16 24C20 24 23 21 23 18"
      stroke="#B99A69"
      strokeWidth="1.2"
      strokeLinecap="round"
    />
    <path
      d="M16 4C13 4 11 6.5 11 9.5C11 13 13.5 15.5 16 16C18.5 15.5 21 13 21 9.5C21 6.5 19 4 16 4Z"
      fill="#51212D"
      stroke="#B99A69"
      strokeWidth="1.1"
    />
    <path
      d="M13 7.5C14.2 9 17.8 9 19 7.5M12.5 11C14.5 12.5 17.5 12.5 19.5 11"
      stroke="#B99A69"
      strokeWidth="0.9"
      strokeLinecap="round"
    />
    <path
      d="M11 8C8.5 9 7.5 12 9.5 14C10.8 15.3 13.5 15.5 16 16M21 8C23.5 9 24.5 12 22.5 14C21.2 15.3 18.5 15.5 16 16"
      stroke="#B99A69"
      strokeWidth="1.1"
      strokeLinecap="round"
    />
  </svg>
);

export const OrnamentalDivider: React.FC<{ label?: string }> = ({ label }) => (
  <div
    style={{
      display: 'flex',
      alignItems: 'center',
      gap: 14,
      margin: '20px 0',
      opacity: 0.88,
    }}
  >
    <div
      style={{
        flex: 1,
        height: 1,
        background: 'linear-gradient(90deg, transparent, rgba(185,154,105,0.42))',
      }}
    />
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <svg width="12" height="12" viewBox="0 0 16 16" fill="none">
        <path
          d="M8 1L10 6L15 8L10 10L8 15L6 10L1 8L6 6L8 1Z"
          stroke="#B99A69"
          strokeWidth="1"
          fill="#51212D"
        />
      </svg>
      {label && (
        <span
          style={{
            fontFamily: 'var(--font-serif)',
            fontSize: '0.84rem',
            letterSpacing: '0.18em',
            textTransform: 'uppercase',
            color: '#B99A69',
          }}
        >
          {label}
        </span>
      )}
      <svg width="12" height="12" viewBox="0 0 16 16" fill="none">
        <path
          d="M8 1L10 6L15 8L10 10L8 15L6 10L1 8L6 6L8 1Z"
          stroke="#B99A69"
          strokeWidth="1"
          fill="#51212D"
        />
      </svg>
    </div>
    <div
      style={{
        flex: 1,
        height: 1,
        background: 'linear-gradient(90deg, rgba(185,154,105,0.42), transparent)',
      }}
    />
  </div>
);

export const VampireWhisper: React.FC<{ message: string | null }> = ({ message }) => {
  if (!message) return null;
  return (
    <div
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 9,
        padding: '7px 14px',
        borderRadius: 999,
        background: 'rgba(33, 21, 28, 0.72)',
        border: '1px solid rgba(185, 154, 105, 0.25)',
        fontFamily: 'var(--font-serif)',
        fontStyle: 'italic',
        fontSize: '1.02rem',
        color: '#E8DED1',
        maxWidth: '100%',
      }}
    >
      <BlackRoseIcon size={15} />
      <span>“{message}”</span>
    </div>
  );
};

export const GothicArchHeader: React.FC<{
  title: string;
  subtitle?: string;
  whisper?: string | null;
  rightSlot?: React.ReactNode;
}> = ({ title, subtitle, whisper, rightSlot }) => (
  <div
    style={{
      display: 'flex',
      flexWrap: 'wrap',
      alignItems: 'flex-end',
      justifyContent: 'space-between',
      gap: 16,
      paddingBottom: 16,
      marginBottom: 22,
      borderBottom: '1px solid rgba(185, 154, 105, 0.18)',
    }}
  >
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <BlackRoseIcon size={22} />
        <h1 style={{ fontSize: 'clamp(1.75rem, 3vw, 2.4rem)', lineHeight: 1.08 }}>{title}</h1>
      </div>
      {subtitle && (
        <p style={{ margin: '0 0 0 32px', color: 'var(--text-muted)', fontSize: '0.92rem' }}>
          {subtitle}
        </p>
      )}
      {whisper && (
        <div style={{ marginLeft: 32, marginTop: 4 }}>
          <VampireWhisper message={whisper} />
        </div>
      )}
    </div>
    {rightSlot && <div>{rightSlot}</div>}
  </div>
);

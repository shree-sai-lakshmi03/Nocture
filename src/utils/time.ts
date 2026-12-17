export function uid(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function todayISO(): string {
  const d = new Date();
  return dateToISO(d);
}

export function dateToISO(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function dateOffsetISO(daysOffset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  return dateToISO(d);
}

export function formatClockTime(epochOrDate: number | Date, format: '12h' | '24h' = '12h'): string {
  const d = typeof epochOrDate === 'number' ? new Date(epochOrDate) : epochOrDate;
  return d.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    hour12: format === '12h',
  });
}

export function formatHHMM(hhmm: string, format: '12h' | '24h' = '12h'): string {
  if (!hhmm || !hhmm.includes(':')) return hhmm;
  if (format === '24h') return hhmm;
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${mStr} ${suffix}`;
}

/**
 * Formats elapsed duration (floor seconds) e.g. 00:00:00 for stopwatch or 12m for summaries.
 */
export function formatDurationMs(
  ms: number,
  includeSeconds = true,
  alwaysShowHours = false
): string {
  const clamped = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(clamped / 3600);
  const mins = Math.floor((clamped % 3600) / 60);
  const secs = clamped % 60;
  if (hours > 0 || alwaysShowHours) {
    return includeSeconds
      ? `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
      : `${hours}h ${mins}m`;
  }
  return includeSeconds
    ? `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
    : `${mins}m`;
}

/**
 * Formats countdown remaining duration using Math.ceil so 50:00 steps cleanly:
 * 50:00 -> 49:59 -> 49:58 -> ... -> 00:01 -> 00:00.
 */
export function formatCountdownMs(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  if (hours > 0) {
    return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatDurationLabel(ms: number | null): string {
  if (!ms || ms <= 0) return 'An uncounted vigil';
  const totalSec = Math.round(ms / 1000);
  if (totalSec < 60) return `${totalSec} ${totalSec === 1 ? 'second' : 'seconds'}`;
  const mins = Math.round(totalSec / 60);
  if (mins < 60) return `${mins} ${mins === 1 ? 'minute' : 'minutes'}`;
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  if (rem === 0) return `${hrs} ${hrs === 1 ? 'hour' : 'hours'}`;
  return `${hrs}h ${rem}m`;
}

export function formatMinutesHuman(minutes: number): string {
  const m = Math.max(0, Math.round(minutes));
  const h = Math.floor(m / 60);
  const rem = m % 60;
  if (h === 0) return `${rem}m`;
  if (rem === 0) return `${h}h`;
  return `${h}h ${rem}m`;
}

export function hhmmToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function getGreeting(hour = new Date().getHours()): string {
  if (hour < 5) return 'The Midnight Vigil';
  if (hour < 12) return 'Good Morning';
  if (hour < 17) return 'Good Afternoon';
  if (hour < 21) return 'Good Evening';
  return 'Welcome to the Night';
}

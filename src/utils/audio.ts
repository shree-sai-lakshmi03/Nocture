import { AlarmSoundId } from '../types/nocturne';

class NocturneAudioEngine {
  private ctx: AudioContext | null = null;
  private loopTimer: number | null = null;
  private isPlaying = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public playOnce(sound: AlarmSoundId, volume = 0.7): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const master = ctx.createGain();
    master.gain.setValueAtTime(Math.max(0.01, Math.min(1, volume)), now);
    master.connect(ctx.destination);

    const playTone = (freq: number, startOffset: number, duration: number, type: OscillatorType, gainPeak: number) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now + startOffset);
      g.gain.setValueAtTime(0.0001, now + startOffset);
      g.gain.exponentialRampToValueAtTime(gainPeak, now + startOffset + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration);
      osc.connect(g);
      g.connect(master);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + duration + 0.05);
    };

    switch (sound) {
      case 'cathedral_bell':
        playTone(220, 0, 2.4, 'sine', 0.55);
        playTone(440, 0, 1.8, 'triangle', 0.25);
        playTone(659.25, 0.02, 1.4, 'sine', 0.14);
        break;
      case 'velvet_chime':
        playTone(523.25, 0, 1.1, 'sine', 0.35);
        playTone(659.25, 0.22, 1.1, 'sine', 0.35);
        playTone(783.99, 0.44, 1.4, 'sine', 0.38);
        break;
      case 'midnight_harp':
        [293.66, 349.23, 440, 523.25, 659.25].forEach((f, idx) => {
          playTone(f, idx * 0.14, 1.3, 'triangle', 0.26);
        });
        break;
      case 'pocket_watch_gong':
        playTone(146.83, 0, 2.6, 'sawtooth', 0.12);
        playTone(293.66, 0, 2.4, 'sine', 0.45);
        playTone(440, 0.1, 1.8, 'sine', 0.2);
        break;
      case 'candlelight_drone':
        playTone(196, 0, 2.2, 'sine', 0.32);
        playTone(293.66, 0.1, 2.2, 'sine', 0.24);
        break;
    }
  }

  public startAlarmLoop(
    sound: AlarmSoundId,
    baseVolume: number,
    gradualEscalation: boolean,
    enableVibration: boolean
  ): void {
    this.stopAlarm();
    this.isPlaying = true;
    let step = 0;

    const trigger = () => {
      if (!this.isPlaying) return;
      const vol = gradualEscalation
        ? Math.min(baseVolume, Math.max(0.15, baseVolume * (0.25 + step * 0.2)))
        : baseVolume;
      this.playOnce(sound, vol);
      if (enableVibration && typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        try {
          navigator.vibrate([220, 120, 220]);
        } catch {
          // ignore if blocked
        }
      }
      step += 1;
    };

    trigger();
    this.loopTimer = window.setInterval(trigger, 3200);
  }

  public stopAlarm(): void {
    this.isPlaying = false;
    if (this.loopTimer !== null) {
      clearInterval(this.loopTimer);
      this.loopTimer = null;
    }
  }
}

export const audioEngine = new NocturneAudioEngine();

export async function requestNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  if (Notification.permission === 'granted') return 'granted';
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

export function sendSystemNotification(title: string, body: string): void {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission === 'granted') {
    try {
      new Notification(title, { body });
    } catch {
      // ignore if restricted
    }
  }
}

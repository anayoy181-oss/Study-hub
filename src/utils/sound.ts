import confetti from 'canvas-confetti';

const MUTE_KEY = 'studyhub_sound_muted';

class SoundFXEngine {
  private audioCtx: AudioContext | null = null;
  private muted = true;

  constructor() {
    if (typeof window !== 'undefined') {
      try {
        // Muted by default unless user explicitly enables sound ('0')
        this.muted = localStorage.getItem(MUTE_KEY) !== '0';
      } catch {
        this.muted = true;
      }
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(next: boolean): void {
    this.muted = next;
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(MUTE_KEY, next ? '1' : '0');
      } catch {
        // ignore storage quota errors
      }
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    if (!this.muted) this.click();
    return this.muted;
  }

  public getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    try {
      if (!this.audioCtx) {
        const AC = window.AudioContext || (window as any).webkitAudioContext;
        if (AC) this.audioCtx = new AC();
      }
      if (this.audioCtx && this.audioCtx.state === 'suspended') {
        this.audioCtx.resume().catch(() => {});
      }
      return this.audioCtx;
    } catch {
      return null;
    }
  }

  public click(): void {
    const c = this.getContext();
    if (!c) return;
    try {
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(480, c.currentTime);
      osc.frequency.exponentialRampToValueAtTime(760, c.currentTime + 0.04);
      gain.gain.setValueAtTime(0.055, c.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.048);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start();
      osc.stop(c.currentTime + 0.055);
    } catch {
      // ignore
    }
  }

  public chime(celebrate = false): void {
    const c = this.getContext();
    if (c) {
      try {
        [523.25, 659.25, 783.99, 1046.5].slice(0, celebrate ? 4 : 3).forEach((freq, i) => {
          const osc = c.createOscillator();
          const gain = c.createGain();
          osc.type = 'triangle';
          const t = c.currentTime + i * 0.075;
          osc.frequency.setValueAtTime(freq, t);
          gain.gain.setValueAtTime(0.075, t);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
          osc.connect(gain);
          gain.connect(c.destination);
          osc.start(t);
          osc.stop(t + 0.32);
        });
      } catch {
        // ignore
      }
    }
    if (celebrate && typeof window !== 'undefined') {
      try {
        confetti({
          particleCount: 90,
          spread: 75,
          origin: { y: 0.65 },
          colors: ['#6D28D9', '#A3E635', '#10B981', '#F59E0B'],
        });
      } catch {
        // ignore
      }
    }
  }

  public bell(): void {
    const c = this.getContext();
    if (!c) return;
    try {
      [880, 1108.73, 1318.5].forEach((freq, idx) => {
        const osc = c.createOscillator();
        const gain = c.createGain();
        osc.type = 'sine';
        const t = c.currentTime + idx * 0.16;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.09, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
        osc.connect(gain);
        gain.connect(c.destination);
        osc.start(t);
        osc.stop(t + 0.55);
      });
    } catch {
      // ignore
    }
  }

  public thud(): void {
    const c = this.getContext();
    if (!c) return;
    try {
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(220, c.currentTime);
      osc.frequency.exponentialRampToValueAtTime(110, c.currentTime + 0.16);
      gain.gain.setValueAtTime(0.09, c.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.18);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start();
      osc.stop(c.currentTime + 0.2);
    } catch {
      // ignore
    }
  }

  public pauseAlert(): void {
    const c = this.getContext();
    if (!c) return;
    try {
      [440, 320].forEach((freq, idx) => {
        const osc = c.createOscillator();
        const gain = c.createGain();
        osc.type = 'sine';
        const t = c.currentTime + idx * 0.14;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.08, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
        osc.connect(gain);
        gain.connect(c.destination);
        osc.start(t);
        osc.stop(t + 0.18);
      });
    } catch {
      // ignore
    }
  }
}

export const soundFX = new SoundFXEngine();

export function isSoundMuted(): boolean {
  return soundFX.isMuted();
}

export function toggleSoundMute(): boolean {
  return soundFX.toggleMute();
}

export function playSoftClick() {
  soundFX.click();
}

export function playChime(celebrate = false) {
  soundFX.chime(celebrate);
}

export function playPomodoroBell() {
  soundFX.bell();
}

export function playXpBurst() {
  soundFX.chime(true);
}

export function playErrorThud() {
  soundFX.thud();
}

export function playPauseAlert() {
  soundFX.pauseAlert();
}

export function playTreeFanfare() {
  soundFX.chime(true);
}

export type FocusSoundType = 'none' | 'white_noise' | 'rain' | 'lofi_pad' | 'forest_breeze';

let ambientStopFn: (() => void) | null = null;

export function stopFocusAmbient() {
  if (ambientStopFn) {
    try {
      ambientStopFn();
    } catch {
      // ignore
    }
    ambientStopFn = null;
  }
}

export function startFocusAmbient(type: FocusSoundType) {
  stopFocusAmbient();
  if (type === 'none') return;
  const c = soundFX.getContext();
  if (!c) return;

  try {
    const masterGain = c.createGain();
    masterGain.gain.setValueAtTime(0.035, c.currentTime);
    masterGain.connect(c.destination);

    if (type === 'white_noise' || type === 'rain' || type === 'forest_breeze') {
      const bufferSize = c.sampleRate * 2;
      const buffer = c.createBuffer(1, bufferSize, c.sampleRate);
      const data = buffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        if (type === 'rain' || type === 'forest_breeze') {
          lastOut = (lastOut + 0.03 * white) / 1.03;
          data[i] = lastOut * 2.5;
        } else {
          data[i] = white * 0.4;
        }
      }
      const noise = c.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;

      const filter = c.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = type === 'rain' ? 750 : type === 'forest_breeze' ? 520 : 1200;

      noise.connect(filter);
      filter.connect(masterGain);
      noise.start();
      ambientStopFn = () => {
        noise.stop();
        masterGain.disconnect();
      };
    } else if (type === 'lofi_pad') {
      const osc1 = c.createOscillator();
      const osc2 = c.createOscillator();
      osc1.type = 'sine';
      osc2.type = 'triangle';
      osc1.frequency.value = 174.61;
      osc2.frequency.value = 261.63;
      const padGain = c.createGain();
      padGain.gain.value = 0.02;
      osc1.connect(padGain);
      osc2.connect(padGain);
      padGain.connect(c.destination);
      osc1.start();
      osc2.start();
      ambientStopFn = () => {
        osc1.stop();
        osc2.stop();
        padGain.disconnect();
      };
    }
  } catch {
    // ignore
  }
}

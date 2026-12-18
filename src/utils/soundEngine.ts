import { AdhanSoundId } from '../types/app';

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

export function triggerHaptic(pattern: number | number[] = 12): void {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(pattern);
    } catch {
      // Ignore unsupported devices
    }
  }
}

export function playTasbihClick(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(240, ctx.currentTime + 0.035);
    gain.gain.setValueAtTime(0.06, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.04);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.045);
  } catch {
    // Ignore audio errors
  }
}

/**
 * Plays a soothing offline-synthesized Islamic call chime / Takbir-inspired cadence
 * so Adhan previews and alerts work 100% offline with zero network dependency.
 */
export function playAdhanSound(soundId: AdhanSoundId): void {
  if (soundId === 'silent') return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;

  if (soundId === 'simple') {
    // Clean gentle two-tone chime
    const notes = [523.25, 659.25];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.25);
      gain.gain.setValueAtTime(0.001, now + i * 0.25);
      gain.gain.linearRampToValueAtTime(0.18, now + i * 0.25 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.25 + 0.8);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.25);
      osc.stop(now + i * 0.25 + 0.85);
    });
    return;
  }

  // Hijaz / Bayati inspired warm harmonic phrase (Makkah or Madinah style)
  const sequence =
    soundId === 'makkah'
      ? [
          { freq: 392.0, start: 0.0, dur: 0.65 }, // G4
          { freq: 440.0, start: 0.55, dur: 0.65 }, // A4
          { freq: 493.88, start: 1.1, dur: 0.9 }, // B4
          { freq: 440.0, start: 1.9, dur: 0.5 }, // A4
          { freq: 392.0, start: 2.35, dur: 1.1 }, // G4
        ]
      : [
          { freq: 349.23, start: 0.0, dur: 0.6 }, // F4
          { freq: 415.3, start: 0.55, dur: 0.7 }, // Ab4
          { freq: 440.0, start: 1.15, dur: 0.85 }, // A4
          { freq: 392.0, start: 1.9, dur: 0.55 }, // G4
          { freq: 349.23, start: 2.4, dur: 1.1 }, // F4
        ];

  sequence.forEach(({ freq, start, dur }) => {
    const osc = ctx.createOscillator();
    const oscHarm = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    oscHarm.type = 'sine';
    osc.frequency.setValueAtTime(freq, now + start);
    oscHarm.frequency.setValueAtTime(freq * 2, now + start);

    gain.gain.setValueAtTime(0.001, now + start);
    gain.gain.linearRampToValueAtTime(0.14, now + start + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, now + start + dur);

    osc.connect(gain);
    oscHarm.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + start);
    oscHarm.start(now + start);
    osc.stop(now + start + dur + 0.05);
    oscHarm.stop(now + start + dur + 0.05);
  });
}

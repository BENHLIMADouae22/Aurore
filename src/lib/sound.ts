import type { NotificationKind } from '@/types';

/** Motifs sonores : fréquences (Hz) et durées (s), synthétisés sans fichier audio. */
const PATTERNS: Record<NotificationKind, Array<[number, number]>> = {
  focusStart: [[523.25, 0.16], [659.25, 0.22]],
  focusEnd: [[659.25, 0.16], [523.25, 0.16], [392.0, 0.3]],
  break: [[587.33, 0.18], [880.0, 0.26]],
  water: [[880.0, 0.1], [1174.66, 0.16]],
  movement: [[440.0, 0.12], [554.37, 0.12], [659.25, 0.22]],
  lunch: [[493.88, 0.16], [587.33, 0.16], [739.99, 0.26]],
  eatingOpen: [[523.25, 0.14], [698.46, 0.24]],
  eatingClosing: [[698.46, 0.14], [523.25, 0.26]],
  dayEnd: [[659.25, 0.16], [587.33, 0.16], [493.88, 0.16], [392.0, 0.36]],
};

type AudioContextCtor = typeof AudioContext;

let context: AudioContext | null = null;

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor: AudioContextCtor | undefined =
    window.AudioContext ?? (window as unknown as { webkitAudioContext?: AudioContextCtor }).webkitAudioContext;
  if (!Ctor) return null;
  if (!context) context = new Ctor();
  return context;
}

/** À appeler depuis un geste utilisateur pour débloquer le son sur mobile. */
export async function unlockAudio(): Promise<void> {
  const ctx = getContext();
  if (ctx && ctx.state === 'suspended') {
    try {
      await ctx.resume();
    } catch {
      /* le navigateur refuse : on restera silencieux */
    }
  }
}

export function playChime(kind: NotificationKind, volume: number): void {
  const ctx = getContext();
  if (!ctx || volume <= 0) return;
  if (ctx.state === 'suspended') void ctx.resume().catch(() => undefined);

  const pattern = PATTERNS[kind] ?? PATTERNS.focusStart;
  let offset = ctx.currentTime + 0.02;

  for (const [frequency, duration] of pattern) {
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(frequency, offset);
    gain.gain.setValueAtTime(0.0001, offset);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, volume * 0.28), offset + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, offset + duration);
    oscillator.connect(gain).connect(ctx.destination);
    oscillator.start(offset);
    oscillator.stop(offset + duration + 0.02);
    offset += duration * 0.72;
  }
}

/** Aperçu utilisé dans les réglages. */
export async function previewChime(kind: NotificationKind, volume: number): Promise<void> {
  await unlockAudio();
  playChime(kind, volume);
}

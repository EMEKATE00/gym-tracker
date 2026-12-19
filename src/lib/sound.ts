/**
 * Short beeps with the Web Audio API (no audio files). iOS only lets a page play sound after a
 * tap, so `unlockAudio()` must be called from a tap handler (logging a set) before `beep()`.
 * The iPhone's silent switch mutes it.
 */
type WindowWithWebkit = typeof window & { webkitAudioContext?: typeof AudioContext };

let ctx: AudioContext | null = null;

export function unlockAudio() {
  try {
    if (!ctx) {
      const Ctor = window.AudioContext ?? (window as WindowWithWebkit).webkitAudioContext;
      if (!Ctor) return;
      ctx = new Ctor();
    }
    if (ctx.state === 'suspended') void ctx.resume();
    // A silent buffer, played inside the tap, unlocks output on iOS.
    const source = ctx.createBufferSource();
    source.buffer = ctx.createBuffer(1, 1, 22050);
    source.connect(ctx.destination);
    source.start(0);
  } catch {
    // No audio: the timer still works silently.
  }
}

export function beep(frequency = 880, ms = 160, volume = 0.3) {
  if (!ctx || ctx.state !== 'running') return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.value = frequency;
  gain.gain.setValueAtTime(volume, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + ms / 1000);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + ms / 1000 + 0.02);
}

/** Vibrates where supported (Android); iOS Safari ignores it. */
export function vibrate(pattern: number | number[]) {
  navigator.vibrate?.(pattern);
}

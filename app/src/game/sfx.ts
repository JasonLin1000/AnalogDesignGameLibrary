// Synthesised sound effects (Web Audio, no audio files). Muted state is a per-viewer preference.
import { create } from 'zustand';
import { tune } from '../sim/listen';

interface SoundState { muted: boolean; toggle: () => void }
const KEY = 'adg.muted';
const initial = (() => { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } })();

export const useSound = create<SoundState>((set, get) => ({
  muted: initial,
  toggle: () => {
    const muted = !get().muted;
    try { localStorage.setItem(KEY, muted ? '1' : '0'); } catch { /* ignore */ }
    set({ muted });
  },
}));

let ctx: AudioContext | null = null;
function audio(): AudioContext | null {
  if (useSound.getState().muted || typeof window === 'undefined') return null;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch { return null; }
}

/** The shared context, for players that build their own graph (null while muted or unsupported). */
export const audioContext = audio;

function tone(freq: number, start: number, dur: number, type: OscillatorType = 'sine', gain = 0.12) {
  const a = audio();
  if (!a) return;
  const t0 = a.currentTime + start;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(a.destination);
  o.start(t0);
  o.stop(t0 + dur + 0.02);
}

/** Plays the listening test tune once, softly; returns a function that fades it out. */
export function playTune(): (() => void) | undefined {
  const a = audio();
  if (!a) return undefined;
  const x = tune(a.sampleRate), b = a.createBuffer(1, x.length, a.sampleRate), src = a.createBufferSource(), g = a.createGain();
  b.copyToChannel(x, 0); src.buffer = b; g.gain.value = 0.16;
  src.connect(g).connect(a.destination); src.start();
  return () => { g.gain.setTargetAtTime(0, a.currentTime, 0.4); src.stop(a.currentTime + 2); };
}

export const sfx = {
  /** One syllable of Ohm's voice. `hear` (0–1) opens the filter: muffled at first, clear once the chip works. */
  voice(code: number, hear: number) {
    const a = audio();
    if (!a) return;
    const o = a.createOscillator(), f = a.createBiquadFilter(), g = a.createGain(), n = a.currentTime;
    o.type = 'square'; o.frequency.value = 150 + (code % 11) * 17;
    f.type = 'lowpass'; f.frequency.value = 220 * 22 ** hear;
    g.gain.setValueAtTime(0.0001, n); g.gain.exponentialRampToValueAtTime(0.05, n + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, n + 0.06);
    o.connect(f).connect(g).connect(a.destination); o.start(n); o.stop(n + 0.07);
  },
  /** An amplifier ringing: with no damping it squeals for as long as it is allowed to. */
  ring(zeta: number, seconds: number) {
    const a = audio();
    if (!a) return;
    const o = a.createOscillator(), g = a.createGain(), n = a.currentTime, tau = Math.min(seconds, 0.09 / Math.max(zeta, 0.02));
    o.type = 'sine'; o.frequency.value = 1150;
    g.gain.setValueAtTime(0.07, n); g.gain.setTargetAtTime(0, n + 0.02, tau); g.gain.setTargetAtTime(0, n + seconds - 0.15, 0.04);
    o.connect(g).connect(a.destination); o.start(n); o.stop(n + seconds + 0.2);
  },
  /** A capacitor charging: a hum whose pitch and brightness follow its voltage (0–1). */
  charge(): { set: (v: number) => void; stop: () => void } | null {
    const a = audio();
    if (!a) return null;
    const o = a.createOscillator(), f = a.createBiquadFilter(), g = a.createGain();
    o.type = 'sawtooth'; o.frequency.value = 55; f.type = 'lowpass'; f.frequency.value = 200; f.Q.value = 6; g.gain.value = 0;
    o.connect(f).connect(g).connect(a.destination); o.start();
    return {
      set(v) { const n = a.currentTime; o.frequency.setTargetAtTime(55 + 110 * v, n, 0.03); f.frequency.setTargetAtTime(200 + 2200 * v * v, n, 0.03); g.gain.setTargetAtTime(0.02 + 0.05 * v, n, 0.03); },
      stop() { g.gain.setTargetAtTime(0, a.currentTime, 0.05); o.stop(a.currentTime + 0.4); },
    };
  },
  /** A meter's beep: pitch follows the voltage, and a wrong reading sounds sour. */
  probe(volts: number, off: boolean) {
    const f = 330 * 2 ** (Math.max(-1, Math.min(5, volts)) / 1.8);
    tone(f, 0, 0.14, 'triangle', 0.09);
    if (off) tone(f * 1.06, 0.03, 0.26, 'sawtooth', 0.035);
  },
  /** Power reaching the whole chip: a low thump, then an open chord blooming upwards. */
  powerOn() {
    tone(55, 0, 0.9, 'sine', 0.3); tone(110, 0, 0.6, 'triangle', 0.12);
    [220, 329.63, 440, 554.37, 659.25, 880, 1108.73].forEach((f, i) => tone(f, 0.08 + i * 0.11, 2.6 - i * 0.18, i < 3 ? 'triangle' : 'sine', 0.06));
  },
  /** Rising arpeggio, one note per star plus a final chord. */
  success(stars: number) {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    for (let i = 0; i < Math.max(1, stars); i++) tone(notes[i], i * 0.12, 0.25, 'triangle', 0.14);
    const end = Math.max(1, stars) * 0.12;
    [523.25, 659.25, 783.99].forEach((f) => tone(f * 2, end, 0.6, 'sine', 0.06));
  },
  fail() { tone(220, 0, 0.18, 'square', 0.05); tone(165, 0.16, 0.28, 'square', 0.05); },
  place() { tone(880, 0, 0.05, 'sine', 0.05); },
  check() { tone(660, 0, 0.06, 'triangle', 0.06); },
  /** A spec turning green: each one in a row rings a step higher on a pentatonic scale. */
  ding(step: number) {
    const scale = [659.25, 783.99, 880, 1046.5, 1174.66, 1318.5, 1568];
    const f = scale[Math.min(step, scale.length - 1)];
    tone(f, step * 0.09, 0.18, 'triangle', 0.08);
    tone(f * 2, step * 0.09 + 0.02, 0.12, 'sine', 0.03);
  },
  /** Achievement unlocked: a bright two-note fanfare with a shimmer. */
  achievement() {
    tone(783.99, 0, 0.14, 'square', 0.04);
    tone(1046.5, 0.11, 0.3, 'square', 0.045);
    [1568, 2093, 2637].forEach((f, i) => tone(f, 0.18 + i * 0.05, 0.25, 'sine', 0.025));
  },
  /** Burnt part: a crackle of filtered noise and a low thump. */
  burn() {
    const a = audio();
    if (!a) return;
    const len = Math.floor(a.sampleRate * 0.6);
    const buf = a.createBuffer(1, len, a.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.pow(1 - i / len, 2);
      d[i] = (Math.random() < 0.08 ? (Math.random() * 2 - 1) : (Math.random() * 2 - 1) * 0.15) * env;
    }
    const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    src.buffer = buf; f.type = 'bandpass'; f.frequency.value = 2200; f.Q.value = 0.7; g.gain.value = 0.5;
    src.connect(f).connect(g).connect(a.destination);
    src.start();
    tone(70, 0, 0.35, 'sine', 0.2);
  },
  tapeout() {
    const seq = [392, 523.25, 659.25, 783.99, 1046.5, 1318.5];
    seq.forEach((f, i) => tone(f, i * 0.1, 0.35, 'triangle', 0.12));
    [523.25, 659.25, 783.99, 1046.5].forEach((f) => tone(f, 0.7, 1.2, 'sine', 0.05));
  },
};

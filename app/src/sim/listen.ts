// Turns a simulated frequency response into something you can hear: an impulse response for a convolver.
// The filter really is the player's circuit: magnitude and phase come straight from the ngspice AC result.
import { interp, nodeRe, nodePhaseDeg, nodeMag, xVector } from './measure';
import type { Plot } from './raw';

/** In-place radix-2 FFT; inverse when `inv` (scaled by 1/N). */
export function fft(re: Float64Array, im: Float64Array, inv = false) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = ((inv ? 2 : -2) * Math.PI) / len, wr = Math.cos(ang), wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const a = i + k, b = a + len / 2;
        const xr = re[b] * cr - im[b] * ci, xi = re[b] * ci + im[b] * cr;
        re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi;
        [cr, ci] = [cr * wr - ci * wi, cr * wi + ci * wr];
      }
    }
  }
  if (inv) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; }
}

export interface Response { freq: ArrayLike<number>; mag: ArrayLike<number>; phase: ArrayLike<number> }
export const responseOf = (p: Plot, node: string): Response => ({ freq: xVector(p), mag: nodeMag(p, node), phase: nodePhaseDeg(p, node) });
/** Output noise density as a (zero-phase) response, normalised to 1 at its loudest audible point. */
export function noiseResponse(p: Plot): Response {
  const freq = xVector(p), d = nodeRe(p, 'onoise_spectrum');
  let top = 1e-30;
  for (let i = 0; i < freq.length; i++) if (freq[i] >= 60 && freq[i] <= 16e3) top = Math.max(top, d[i]);
  return { freq, mag: Array.from(d, (v) => v / top), phase: new Float64Array(freq.length) };
}

/** Gain at an audio frequency; `shift` listens `shift` times higher up (×10 brings 10 kHz down to 1 kHz). */
export const gainAt = (r: Response, f: number, shift = 1) => interp(r.freq, r.mag, f * shift, true);

/** Loudest gain in the audible band: decides how far the playback level must come down so nothing clips. */
export function peakGain(r: Response, shift = 1): number {
  let m = 0;
  for (let f = 40; f < 16e3; f *= 1.15) m = Math.max(m, gainAt(r, f, shift));
  return m;
}

/** True when the circuit's cutoff sits too high to hear, but would be plain ten times lower: then shift by default. */
export function tooHighToHear(r: Response): boolean {
  const drop = (shift: number) => { const g = [60, 150, 400, 1e3, 2500, 5e3, 1e4].map((f) => Math.max(gainAt(r, f, shift), 1e-12)); return 20 * Math.log10(Math.max(...g) / Math.min(...g)); };
  return drop(1) < 9 && drop(10) > 12;
}

/** Impulse response of length n (a power of two), sampled at `rate`. The tail is faded so it ends quietly. */
export function impulse(r: Response, rate: number, n = 8192, shift = 1): Float32Array {
  const re = new Float64Array(n), im = new Float64Array(n);
  for (let k = 0; k <= n / 2; k++) {
    const f = (Math.max(k, 0.5) * rate) / n * shift;
    const m = interp(r.freq, r.mag, f, true), ph = (interp(r.freq, r.phase, f, true) * Math.PI) / 180;
    // the Nyquist and DC bins of a real signal are real
    re[k] = k === 0 || k === n / 2 ? m * Math.cos(ph) : m * Math.cos(ph);
    im[k] = k === 0 || k === n / 2 ? 0 : m * Math.sin(ph);
    if (k > 0 && k < n / 2) { re[n - k] = re[k]; im[n - k] = -im[k]; }
  }
  fft(re, im, true);
  const out = new Float32Array(n), fade = n * 0.75;
  for (let i = 0; i < n; i++) out[i] = re[i] * (i < fade ? 1 : 0.5 + 0.5 * Math.cos((Math.PI * (i - fade)) / (n - fade)));
  return out;
}

/** The test tune: bass, plucked chords and hi-hats, so there is something to lose at both ends of the spectrum. */
export function tune(rate: number): Float32Array {
  const beat = 0.27, steps = 32, n = Math.floor(rate * beat * steps), out = new Float32Array(n);
  const note = (at: number, midi: number, dur: number, amp: number, bright: number) => {
    const f = 440 * 2 ** ((midi - 69) / 12), s = Math.floor(at * beat * rate), len = Math.floor(dur * rate);
    for (let i = 0; i < len; i++) {
      const t = i / rate, env = Math.min(1, t * 200) * Math.exp((-4.2 * t) / dur);
      let v = 0;
      for (let h = 1; h <= bright && h * f < rate * 0.45; h++) v += (Math.sin(2 * Math.PI * f * h * t) / h) * Math.exp(-t * h * 1.1);
      out[(s + i) % n] += v * env * amp; // wraps, so the loop has no seam
    }
  };
  let seed = 7;
  const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 1073741823.5 - 1; };
  const roots = [45, 41, 48, 43], chords = [[69, 72, 76, 81], [69, 72, 77, 81], [67, 72, 76, 79], [67, 71, 74, 79]];
  const order = [0, 2, 1, 3, 2, 1, 3, 2];
  for (let s = 0; s < steps; s++) {
    const bar = Math.floor(s / 8), k = s % 8;
    if (k === 0 || k === 3 || k === 6) note(s, roots[bar], 0.7, 0.42, 6);
    note(s, chords[bar][order[k]], 0.75, 0.2, 14);
    if (k % 2) { // hi-hat: high-passed noise
      const at = Math.floor(s * beat * rate); let p1 = 0, p2 = 0;
      for (let i = 0; i < rate * 0.09; i++) { const w = rand(), hp = w - 2 * p1 + p2; p2 = p1; p1 = w; out[(at + i) % n] += hp * 0.075 * Math.exp((-i / rate) * 55); }
    }
  }
  let top = 0;
  for (const v of out) top = Math.max(top, Math.abs(v));
  for (let i = 0; i < n; i++) out[i] /= top;
  return out;
}

import { describe, expect, it } from 'vitest';
import { fft, gainAt, impulse, peakGain, tooHighToHear, tune, type Response } from './listen';

const RATE = 48000;
/** One-pole low-pass, or its product with a high-pass, on a log grid like ngspice's. */
const lowpass = (fc: number, gain = 1): Response => {
  const freq = Array.from({ length: 141 }, (_, i) => 10 ** (i / 20));
  return { freq, mag: freq.map((f) => gain / Math.hypot(1, f / fc)), phase: freq.map((f) => (-Math.atan(f / fc) * 180) / Math.PI) };
};
/** Gain of an impulse response at f, by direct Fourier sum. */
const measured = (h: Float32Array, f: number) => {
  let a = 0, b = 0;
  h.forEach((v, i) => { a += v * Math.cos((2 * Math.PI * f * i) / RATE); b += v * Math.sin((2 * Math.PI * f * i) / RATE); });
  return Math.hypot(a, b);
};

describe('listening to a circuit', () => {
  it('fft and its inverse cancel', () => {
    const re = Float64Array.from({ length: 64 }, (_, i) => Math.sin(i) + i / 9), im = new Float64Array(64), x = re.slice();
    fft(re, im); fft(re, im, true);
    re.forEach((v, i) => expect(v).toBeCloseTo(x[i], 9));
  });
  it('the impulse response has the gain the simulator reported', () => {
    for (const r of [lowpass(1000), lowpass(300, 8)]) {
      const h = impulse(r, RATE);
      for (const f of [100, 1000, 5000]) expect(20 * Math.log10(measured(h, f) / gainAt(r, f))).toBeCloseTo(0, 0);
    }
  });
  it('is causal: a low-pass rings after the hit, not before it', () => {
    const h = impulse(lowpass(500), RATE);
    const energy = (a: number, b: number) => h.slice(a, b).reduce((s, v) => s + v * v, 0);
    expect(energy(0, 2048)).toBeGreaterThan(100 * energy(4096, 8192));
  });
  it('shifting ×10 brings a 10 kHz corner down to 1 kHz', () => {
    expect(gainAt(lowpass(10e3), 1000, 10)).toBeCloseTo(Math.SQRT1_2, 2);
    expect(measured(impulse(lowpass(10e3), RATE, 8192, 10), 1000)).toBeCloseTo(Math.SQRT1_2, 1);
  });
  it('knows how loud the output gets', () => { expect(peakGain(lowpass(20e3, 10))).toBeGreaterThan(9.9); });
  it('the tune is a clean, full-scale loop', () => {
    const x = tune(8000);
    expect(x.every(Number.isFinite)).toBe(true);
    expect(Math.max(...x.map(Math.abs))).toBeCloseTo(1, 5);
  });
});

describe('shift suggestion', () => {
  it('suggests listening lower only when that is what makes the filter audible', () => {
    expect(tooHighToHear(lowpass(10e3))).toBe(true);
    expect(tooHighToHear(lowpass(1000))).toBe(false);
    expect(tooHighToHear(lowpass(5e6, 10))).toBe(false);
  });
});

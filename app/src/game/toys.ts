// The arithmetic behind the toys (ui/Toys.tsx), kept apart so tests can check that every toy can be won.
import { wireDelay } from './games';

/** LED on 5 V through a resistor. */
export const LED_R = [47, 68, 100, 150, 220, 330, 470, 680, 1000, 2200, 4700, 10000];
export const ledI = (r: number) => (5 - 1.8) / r;
export const ledMood = (i: number) => (i > 25e-3 ? 'burnt' : i > 15e-3 ? 'hot' : i >= 5e-3 ? 'good' : i > 1e-3 ? 'dim' : 'off');

/** Equal resistors: each entry is a lane, its number how many sit end to end in it. Returns relative brightness. */
export const lanes = (l: number[]) => l.reduce((s, n) => s + 1 / n, 0);
export const LANE_ROUNDS: number[][][] = [[[1], [2], [1, 1]], [[3], [1, 2], [1, 1, 1]]];

/** Sounds on a road from low to high, and RC fences that hold them back. */
export const RUMBLE = 50, VOICE = 1e3, HISS = 2e4;
export const lowPass = (f: number, fc: number) => 1 / Math.hypot(1, f / fc);
export const highPass = (f: number, fc: number) => 1 / Math.hypot(1, fc / f);
export const FENCE = Array.from({ length: 25 }, (_, i) => 100 * 10 ** (i / 8)); // 100 Hz … 100 kHz
export const HP_FENCE = Array.from({ length: 25 }, (_, i) => 10 * 10 ** (i / 8)); // 10 Hz … 10 kHz

/** Random offset of chip `i` in batch `b`, in mV: a normal draw that shrinks with the square root of the area. */
export function luck(b: number, i: number, area: number, sigma = 6): number {
  const u = (k: number) => { const x = Math.sin(b * 127.1 + i * 311.7 + k * 74.7) * 43758.5453; return x - Math.floor(x); };
  return Math.sqrt(-2 * Math.log(1 - 0.9999 * u(1))) * Math.cos(2 * Math.PI * u(2)) * (sigma / Math.sqrt(area));
}
export const AREAS = [1, 2, 4, 9, 16];

/** Threshold shift near a well edge, mV; the same model the layout checker uses. */
export const wallShift = (d: number) => 25 * Math.exp(-d / 0.6);

/** Three ways across 200 µm. */
export const ROADS = [
  { id: 'li1', layer: 'li1', w: 0.17 }, { id: 'thin', layer: 'met1', w: 0.14 }, { id: 'wide', layer: 'met1', w: 16 },
] as const;
export const roadTime = (i: number) => wireDelay(ROADS[i].layer, 200, ROADS[i].w);

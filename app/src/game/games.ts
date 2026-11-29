// Mini-games won (tutorial-card and boot-camp games). Stored per viewer; erased by "reset progress".
import { create } from 'zustand';

const KEY = 'adg.games.v1';
const load = (): Record<string, true> => { try { return JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {}; } catch { return {}; } };

export const useGames = create<{ won: Record<string, true>; win: (id: string) => void }>((set, get) => ({
  won: load(),
  win: (id) => {
    if (get().won[id]) return;
    const won = { ...get().won, [id]: true as const };
    set({ won });
    try { localStorage.setItem(KEY, JSON.stringify(won)); } catch { /* ignore */ }
  },
}));

/** E-series style values that real parts come in. */
export const E_VALUES = [100, 150, 220, 330, 470, 680, 1e3, 1.5e3, 2.2e3, 3.3e3, 4.7e3, 6.8e3, 1e4, 1.5e4, 2.2e4, 3.3e4, 4.7e4, 6.8e4, 1e5];
export const C_VALUES = [1e-8, 2.2e-8, 4.7e-8, 1e-7, 2.2e-7, 4.7e-7, 1e-6];

/** How close `got` is to `want`: 'ok' within tol (fraction), else 'low' or 'high'. */
export function judge(got: number, want: number, tol: number): 'ok' | 'low' | 'high' {
  if (Math.abs(got - want) <= tol * Math.abs(want)) return 'ok';
  return got < want ? 'low' : 'high';
}

// ---- the three batch-1 games, as pure rules (the UI is in ui/Games.tsx) ----

/** Plumber: water tower height V and pipe resistance R; the wheel needs current I. */
export const PLUMBER_ROUNDS: { I: number; fixV?: number; fixR?: number }[] = [
  { I: 3e-3 }, { I: 0.5e-3, fixV: 5 }, { I: 12e-3, fixR: 470 },
];
export const PLUMBER_TOL = 0.1;

/** Cake: a 3 V cake cut by R1 (top) and R2 (bottom); the slice under the knife is Vout. */
export const CAKE_VIN = 3;
export const CAKE_ROUNDS = [1.5, 1, 2.2];
export const CAKE_TOL = 0.03;
export const cakeCut = (r1: number, r2: number) => CAKE_VIN * r2 / (r1 + r2);

/** Water tower: tap R and tank C; it must be 63 % full when the bell rings at T. */
export const TOWER_ROUNDS = [1e-3, 1e-2, 4.7e-4];
export const TOWER_WINDOW = [0.58, 0.68] as const;
export const towerFill = (t: number, r: number, c: number) => 1 - Math.exp(-t / (r * c));

// ---- batch 2 ----

/** One-way door (diode): it only opens forwards, and only once pushed past about 0.65 V. */
export const DIODE_VF = 0.65;
export const diodeI = (v: number, r: number, forward: boolean) => (forward ? Math.max(0, v - DIODE_VF) / r : 0);
export const DOOR_ROUNDS: { I: number; V?: number; R?: number }[] = [
  { I: 1e-3, V: 5 }, { I: 10e-3, V: 3 }, { I: 1e-3, R: 1e3 },
];
export const DOOR_VOLTS = Array.from({ length: 51 }, (_, i) => i / 10); // 0 .. 5 V
export const DOOR_TOL = 0.1;

/** Sluice gate (MOS): gate voltage opens it, drain voltage decides triode or saturation. */
export const MOS_VTH = 0.45;
export const MOS_K = 2e-3; // A/V²
export function mosI(vgs: number, vds: number): { i: number; region: 'off' | 'triode' | 'sat' } {
  const ov = vgs - MOS_VTH;
  if (ov <= 0) return { i: 0, region: 'off' };
  if (vds < ov) return { i: MOS_K * (ov * vds - vds * vds / 2), region: 'triode' };
  return { i: 0.5 * MOS_K * ov * ov, region: 'sat' };
}
export const GATE_VOLTS = Array.from({ length: 37 }, (_, i) => Math.round(i * 5) / 100); // 0 .. 1.8 V
export const GATE_ROUNDS: { kind: 'off' | 'sat' | 'triode'; I?: number; vds?: number }[] = [
  { kind: 'off' }, { kind: 'sat', I: 100e-6 }, { kind: 'triode', I: 220e-6, vds: 0.2 },
];
export const GATE_TOL = 0.12;

/** Copier (current mirror): Iout = Iin × W2 / W1. */
export const WIDTHS = [0.5, 1, 1.5, 2, 3, 4, 5, 6, 7, 8, 10];
export const COPIER_ROUNDS: { iin: number; want: number; w1: number }[] = [
  { iin: 10e-6, want: 20e-6, w1: 2 }, { iin: 20e-6, want: 5e-6, w1: 2 }, { iin: 10e-6, want: 35e-6, w1: 2 },
];
export const COPIER_TOL = 0.03;
export const mirrorOut = (iin: number, w1: number, w2: number) => iin * w2 / w1;

// ---- batch 3 ----

/** Seesaw (common-source amplifier): a bigger RD gives more gain but drops the output until it clips. */
export const CS_VDD = 1.8;
export function csAmp(vgs: number, rd: number, vin: number) {
  const ov = Math.max(0, vgs - MOS_VTH);
  const id = 0.5 * MOS_K * ov * ov;
  const gain = MOS_K * ov * rd;
  const bias = CS_VDD - id * rd;
  const lo = bias - gain * vin, hi = bias + gain * vin;
  // clipped when the bottom of the swing leaves saturation (below Vov) or the top hits the supply
  const clip = lo < ov ? 'low' as const : hi > CS_VDD ? 'high' as const : null;
  return { ov, id, gain, bias, lo, hi, clip };
}
export const SEESAW_BIAS = [0.55, 0.6, 0.65, 0.7, 0.75, 0.8];
export const SEESAW_ROUNDS: { gain: number; vin: number; vgs?: number }[] = [
  { gain: 5, vin: 0.02, vgs: 0.65 }, { gain: 10, vin: 0.02, vgs: 0.65 }, { gain: 6, vin: 0.05 },
];

/** Tug of war (differential pair): only the difference moves the flag; too low a common mode starves the tail. */
export const DIFF_GAIN = 4;
export const DIFF_CM_MIN = 0.75;
export const DIFF_MAX = 0.8;
export const DIFF_VOLTS = Array.from({ length: 31 }, (_, i) => Math.round((0.6 + i * 0.02) * 100) / 100); // 0.6 .. 1.2 V
export function tug(vp: number, vn: number) {
  const cm = (vp + vn) / 2;
  const starved = cm < DIFF_CM_MIN - 1e-9;
  const out = starved ? 0 : Math.max(-DIFF_MAX, Math.min(DIFF_MAX, DIFF_GAIN * (vp - vn)));
  return { cm, starved, out };
}
export const TUG_ROUNDS: { flag: number; vp?: number; vn?: number }[] = [
  { flag: 0.4 }, { flag: -0.24, vp: 1.1 }, { flag: -0.4, vp: 0.7 },
];
export const TUG_TOL = 0.02; // volts

/** Balance pole (phase margin): a bigger Cc is calmer but slower. */
export const CC_VALUES = [1e-13, 2e-13, 3e-13, 4e-13, 5e-13, 6e-13, 8e-13, 1e-12, 1.5e-12, 2e-12, 3e-12];
export const POLE_GM = 1e-4;
export function loop(cc: number, p2: number) {
  const ugb = POLE_GM / (2 * Math.PI * cc);
  const pm = 90 - (Math.atan(ugb / p2) * 180) / Math.PI;
  return { ugb, pm };
}
export const POLE_ROUNDS: { pm: number; ugb?: number; p2: number }[] = [
  { pm: 45, p2: 50e6 }, { pm: 60, ugb: 20e6, p2: 50e6 }, { pm: 60, ugb: 10e6, p2: 25e6 },
];
/** Step response of a second-order loop with damping ζ ≈ PM / 100. */
export function stepAt(t: number, pm: number, ugb: number) {
  const z = Math.min(0.99, Math.max(0.02, pm / 100));
  const wn = 2 * Math.PI * ugb * 1.4;
  const wd = wn * Math.sqrt(1 - z * z);
  return 1 - Math.exp(-z * wn * t) * (Math.cos(wd * t) + (z / Math.sqrt(1 - z * z)) * Math.sin(wd * t));
}

// ---- batch 4 ----

/** Hot and cold (bandgap): VEB falls with heat, K × ΔVEB rises; pick K = R2 / R1 so the sum is flat. */
export const BG_VEB = 0.65;          // V at 27 °C
export const BG_VEB_SLOPE = -1.9e-3; // V/°C
export const ptatSlope = (n: number) => 8.617e-5 * Math.log(n); // V/K of ΔVEB for an area ratio n
export const bgVref = (t: number, k: number, n: number) => BG_VEB + BG_VEB_SLOPE * (t - 27) + k * ptatSlope(n) * (t + 273.15);
export const bgSlope = (k: number, n: number) => BG_VEB_SLOPE + k * ptatSlope(n); // V/°C
export const R2_VALUES = Array.from({ length: 51 }, (_, i) => 50e3 + i * 5e3); // 50 .. 300 kΩ
export const THERMO_ROUNDS: { r1: number; n: number }[] = [{ r1: 10e3, n: 8 }, { r1: 10e3, n: 4 }, { r1: 20e3, n: 8 }];
export const THERMO_TOL = 0.1e-3; // |slope| ≤ 0.1 mV/°C

/** Parking lot (DRC spacing): 2 × 2 blocks on a grid, at least `space` empty cells between any two. */
export interface Block { x: number; y: number }
export const BLOCK = 2;
/** Gap between two blocks: the larger of the x and y gaps (negative when they overlap). */
export const gap = (a: Block, b: Block) => Math.max(Math.abs(a.x - b.x) - BLOCK, Math.abs(a.y - b.y) - BLOCK);
export function parkViolations(blocks: Block[], space: number): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i < blocks.length; i++) for (let j = i + 1; j < blocks.length; j++) if (gap(blocks[i], blocks[j]) < space) out.push([i, j]);
  return out;
}
export const PARK_ROUNDS: { w: number; h: number; space: number; count: number }[] = [
  { w: 8, h: 5, space: 1, count: 4 }, { w: 11, h: 5, space: 1, count: 8 }, { w: 10, h: 6, space: 2, count: 6 },
];

/** Symmetry puzzle (common centroid): fill the grid with A and B so their centres coincide. */
export const SYM_ROUNDS: { cols: number; rows: number; gx: number; gy: number }[] = [
  { cols: 4, rows: 1, gx: 1, gy: 0 }, { cols: 8, rows: 1, gx: 1, gy: 0 }, { cols: 2, rows: 2, gx: 1, gy: 1 },
];
/** Gradient-induced difference between A and B (mV per cell of centroid offset), or null if the counts differ. */
export function symMismatch(cells: ('A' | 'B' | null)[], cols: number, gx: number, gy: number): number | null {
  const pos = (k: 'A' | 'B') => cells.map((c, i) => (c === k ? [i % cols, Math.floor(i / cols)] : null)).filter((p): p is number[] => !!p);
  const a = pos('A'), b = pos('B');
  if (!a.length || a.length !== b.length || a.length + b.length !== cells.length) return null;
  const mean = (ps: number[][], k: number) => ps.reduce((s, p) => s + p[k], 0) / ps.length;
  return gx * (mean(a, 0) - mean(b, 0)) + gy * (mean(a, 1) - mean(b, 1));
}

/** Power line (IR drop and wire delay): sheet resistance, width and length of one long wire. */
export const WIRE_LAYERS = { li1: 12.8, met1: 0.125 } as const; // Ω per square
export const WIRE_WIDTHS = [0.14, 0.5, 1, 2, 4, 8, 16];
export const wireR = (layer: keyof typeof WIRE_LAYERS, len: number, w: number) => WIRE_LAYERS[layer] * len / w;
/** Delay (s) through a driver (2 kΩ) and the wire into a 20 fF load. */
export function wireDelay(layer: keyof typeof WIRE_LAYERS, len: number, w: number) {
  const cw = (0.04 * len * w + 0.08 * len) * 1e-15, cl = 20e-15;
  return 0.69 * (2e3 * (cw + cl) + wireR(layer, len, w) * (cw / 2 + cl));
}
export const LINE_ROUNDS: { kind: 'drop' | 'delay'; len: number; i?: number; max: number; layer?: keyof typeof WIRE_LAYERS }[] = [
  { kind: 'drop', len: 100, i: 1e-3, max: 0.02 }, { kind: 'drop', len: 100, i: 10e-3, max: 0.02, layer: 'met1' }, { kind: 'delay', len: 200, max: 55e-12 },
];

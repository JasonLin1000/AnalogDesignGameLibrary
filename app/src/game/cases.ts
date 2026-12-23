// "Returns desk": a chip came back broken. One part is faulty; the player finds it with as few measurements as possible.
// Every fault is simulated by ngspice, so the voltages are what the broken circuit would really show. Faults that look
// healthy, or that no measurement can tell apart from a fault in another part, are never used.
import type { Localized } from '../i18n';
import { figLdo, figOta, figTwoStage } from '../levels/figures';
import { L, X } from '../levels/build';
import { toCircuit } from '../schematic/connectivity';
import { defaultParams, isMos } from '../schematic/parts';
import type { Circuit, LogicalPart, Part, PartKind, Rot, Schematic } from '../schematic/types';
import { executeRuns, planRuns, type Simulator } from './runs';
import { plotFor } from '../sim/measure';

export type FaultKind = 'open' | 'short' | 'gate' | 'drift';
export interface Fault { part: string; kind: FaultKind; volts: Record<string, number> }
export interface CaseDef { id: string; title: Localized; blurb: Localized; tier: number; sch: Schematic; out: string }
export interface CaseFile { def: CaseDef; nets: string[]; healthy: Record<string, number>; faults: Fault[] }

let n = 0;
const part = (kind: PartKind, name: string, x: number, y: number, params: Record<string, string> = {}, rot: Rot = 0, mirror = false): Part =>
  ({ id: `cs${n++}`, kind, name, x, y, rot, mirror, params: { ...defaultParams(kind), ...params } });
const w = (x1: number, y1: number, x2: number, y2: number) => ({ id: `cw${n++}`, a: { x: x1, y: y1 }, b: { x: x2, y: y2 } });
const lb = (name: string, x: number, y: number) => ({ id: `cl${n++}`, name, x, y });
const gnd = (x: number, y: number) => part('GND', `G${n}`, x, y);

const ladder: Schematic = {
  parts: [part('V', 'VDD', 0, 0, { dc: '1.8' }), gnd(0, 3), part('R', 'R1', 10, -9, { value: '30k' }), part('R', 'R2', 10, -1, { value: '40k' }), part('R', 'R3', 10, 7, { value: '20k' }), gnd(10, 10)],
  wires: [w(0, -3, 0, -14), w(0, -14, 10, -14), w(10, -14, 10, -12), w(10, -6, 10, -4), w(10, -5, 15, -5), w(10, 2, 10, 4), w(10, 3, 15, 3)],
  labels: [lb('vdd', 5, -14), lb('high', 15, -5), lb('low', 15, 3)],
};
const lamp: Schematic = {
  parts: [
    part('V', 'VBAT', 0, -6, { dc: '5' }), gnd(0, -3), part('LED', 'LED1', 14, -14), part('R', 'R1', 14, -5, { value: '330' }),
    part('NMOS', 'M1', 12, 4, { w: '400u', l: '1u' }), gnd(14, 7), part('V', 'VPIN', -6, 7, { dc: '1.8' }), gnd(-6, 10), part('R', 'RG', 2, 4, { value: '10k' }, 1), part('R', 'RP', 7, 9, { value: '1meg' }), gnd(7, 12),
  ],
  wires: [w(0, -9, 0, -19), w(0, -19, 14, -19), w(14, -19, 14, -17), w(14, -11, 14, -8), w(14, -2, 14, 1), w(-6, 4, -1, 4), w(5, 4, 7, 4), w(7, 4, 9, 4), w(7, 4, 7, 6), w(14, -10, 19, -10), w(14, -1, 19, -1)],
  labels: [lb('vbat', 7, -19), lb('pin', -6, 4), lb('gate', 7, 4), lb('cath', 19, -10), lb('drain', 19, -1)],
};
const preamp: Schematic = {
  parts: [
    part('V', 'VDD', 0, 0, { dc: '1.8' }), gnd(0, 3), part('R', 'RA', 12, -10, { value: '90k' }), part('R', 'RB', 12, 6, { value: '90k' }), gnd(12, 9),
    part('R', 'RD', 24, -10, { value: '20k' }), part('NMOS', 'M1', 22, -1, { w: '20u', l: '1u' }), part('R', 'RS', 24, 6, { value: '10k' }), gnd(24, 9),
    part('C', 'CIN', 6, -1, { value: '1u' }, 1), part('V', 'VMIC', 0, 12, { dc: '0' }), gnd(0, 15),
  ],
  wires: [w(0, -3, 0, -15), w(0, -15, 12, -15), w(12, -15, 24, -15), w(12, -15, 12, -13), w(24, -15, 24, -13), w(12, -7, 12, -1), w(12, -1, 12, 3), w(9, -1, 12, -1), w(12, -1, 19, -1), w(24, -7, 24, -4), w(24, -5, 30, -5), w(24, 2, 24, 3), w(24, 2, 30, 2), w(3, -1, 3, 9), w(3, 9, 0, 9)],
  labels: [lb('vdd', 6, -15), lb('mic', 3, 6), lb('gate', 15, -1), lb('out', 30, -5), lb('src', 30, 2)],
};
const mirror: Schematic = {
  parts: [
    part('V', 'VDD', -12, -6, { dc: '1.8' }), gnd(-12, -3), part('R', 'RREF', -2, -9, { value: '80k' }), part('NMOS', 'M1', 0, 0, { w: '4u', l: '1u' }, 0, true), part('R', 'RS1', -2, 6, { value: '15k' }), gnd(-2, 9),
    part('NMOS', 'M2', 10, 0, { w: '4u', l: '1u' }), part('R', 'RS2', 12, 6, { value: '15k' }), gnd(12, 9), part('R', 'RL', 12, -9, { value: '60k' }),
    part('NMOS', 'M3', 22, 0, { w: '8u', l: '1u' }), part('R', 'RS3', 24, 6, { value: '7.5k' }), gnd(24, 9), part('R', 'RX', 24, -9, { value: '30k' }),
  ],
  wires: [w(-12, -9, -12, -14), w(-12, -14, -2, -14), w(-2, -14, 12, -14), w(12, -14, 24, -14), w(-2, -14, -2, -12), w(12, -14, 12, -12), w(24, -14, 24, -12), w(-2, -6, -2, -3), w(3, 0, 5, 0), w(5, 0, 7, 0), w(5, 0, 5, -5), w(5, -5, -2, -5), w(12, -6, 12, -3), w(12, -5, 16, -5), w(24, -6, 24, -3), w(24, -5, 28, -5), w(5, 0, 5, 13), w(5, 13, 18, 13), w(18, 13, 18, 0), w(18, 0, 19, 0), w(-2, 3, -6, 3), w(12, 3, 16, 3), w(24, 3, 28, 3)],
  labels: [lb('vdd', 5, -14), lb('ref', -2, -5), lb('left', 16, -5), lb('right', 28, -5), lb('s1', -6, 3), lb('s2', 16, 3), lb('s3', 28, 3)],
};

/** A tutorial drawing with real sizes, its supplies, and some of its labels renamed to close a feedback loop. */
function wired(fig: Schematic, sizes: Record<string, Record<string, string>>, rename: Record<string, string>, extra: Part[], labels: ReturnType<typeof lb>[]): Schematic {
  const s = structuredClone(fig);
  s.parts = [...s.parts.map((p) => ({ ...p, params: { ...p.params, ...(isMos(p.kind) ? { nf: p.params.nf || '1' } : {}), ...(sizes[p.name] ?? {}) } })), ...extra];
  s.labels = [...s.labels.map((l) => ({ ...l, name: rename[l.name] ?? l.name })), ...labels];
  return s;
}
const OTA = { M1: { w: '8u', l: '1u' }, M2: { w: '8u', l: '1u' }, M3: { w: '4u', l: '1u' }, M4: { w: '4u', l: '1u' }, M5: { w: '4u', l: '1u' }, M6: { w: '4u', l: '1u' } };
const supplies = (x: number, y: number) => [part('V', 'VDD', x, y, { dc: '1.8' }), gnd(x, y + 3), part('V', 'VIN', x, y + 12, { dc: '0.9' }), gnd(x, y + 15)];
// each as a follower: the output is wired back to the inverting input by its label
const ota = wired(figOta, OTA, { inn: 'out' }, supplies(-20, -13), [lb('vdd', -20, -16), lb('inp', -20, -4), lb('mir', 7, -11)]);
const amp2 = wired(figTwoStage, { ...OTA, M7: { w: '32u', l: '1u' }, M8: { w: '16u', l: '1u' }, RZ: { value: '2k' }, CC: { value: '1p' } }, { vn: 'out' }, supplies(-20, -13), [lb('vdd', -20, -16), lb('vp', -20, -4), lb('mir', 7, -11)]);
const ldo = wired(figLdo, { U1: { a0: '1k', gbw: '10meg', rout: '1meg' }, R1: { value: '100k' }, R2: { value: '300k' }, ILOAD: { dc: '5m' } }, {},
  [part('V', 'VBAT', -18, -8, { dc: '1.8' }), gnd(-18, -5), part('V', 'VREF', -18, 6, { dc: '0.9' }), gnd(-18, 9)], [lb('vin', -18, -11), lb('vref', -18, 3)]);

export const CASES: CaseDef[] = [
  { id: 'ladder', tier: 1, sch: ladder, out: 'low', title: L('偏壓分壓器', 'Bias divider'), blurb: L('三顆電阻把 1.8 V 切成三段。', 'Three resistors slice 1.8 V into three.') },
  { id: 'lamp', tier: 1, sch: lamp, out: 'cath', title: L('電源指示燈', 'Power light'), blurb: L('接腳打開電晶體，電流流過 LED。', 'A pin turns the transistor on and current flows through the LED.') },
  { id: 'preamp', tier: 2, sch: preamp, out: 'out', title: L('麥克風前級', 'Mic preamp'), blurb: L('RA、RB 決定閘極電壓，M1 決定電流，RD 把電流變回電壓。', 'RA and RB set the gate, M1 sets the current, RD turns it back into a voltage.') },
  { id: 'mirror', tier: 2, sch: mirror, out: 'right', title: L('偏壓分配器', 'Bias distributor'), blurb: L('M1 的電流被 M2、M3 照抄。', 'M2 and M3 copy the current in M1.') },
  { id: 'ota', tier: 3, sch: ota, out: 'out', title: L('主放大器第一級', 'Main amp, stage one'), blurb: L('輸出接回輸入，正常時輸出會跟著 0.9 V。', 'The output is fed back, so a healthy one follows 0.9 V.') },
  { id: 'ldo', tier: 3, sch: ldo, out: 'out', title: L('電池穩壓器', 'Battery regulator'), blurb: L('正常輸出 1.2 V。回授會想辦法掩蓋故障。', 'Healthy output is 1.2 V. Feedback tries to hide the fault.') },
  { id: 'amp2', tier: 4, sch: amp2, out: 'out', title: L('主放大器', 'Main amplifier'), blurb: L('兩級放大加回授。整顆晶片最難查的一塊。', 'Two stages plus feedback: the hardest block on the chip to debug.') },
];

/** Parts that can be at fault. Supplies, bias sources and grounds are above suspicion. */
export const suspects = (d: CaseDef) => d.sch.parts.filter((p) => !['V', 'I', 'GND'].includes(p.kind));

const kindsFor = (k: PartKind): FaultKind[] => (isMos(k) ? ['open', 'short', 'gate'] : k === 'C' ? ['short'] : k === 'R' ? ['open', 'short', 'drift'] : ['open', 'short']);

export function breakPart(c: Circuit, name: string, kind: FaultKind): Circuit {
  const link = (a: string, b: string, value: string) => X('R', 'RFAULT', { value }, { p: a, n: b });
  return { parts: c.parts.flatMap((p): LogicalPart[] => {
    if (p.name !== name) return [p];
    if (p.kind === 'OPAMP') return [link(p.nets.out, kind === 'open' ? '0' : p.nets.inp, '1k')];
    const [a, b] = isMos(p.kind) ? [p.nets.d, p.nets.s] : p.kind === 'LED' ? [p.nets.a, p.nets.k] : [p.nets.p, p.nets.n];
    if (kind === 'open') return [link(a, b, '1g')];
    if (kind === 'short') return [p, link(a, b, '5')];
    if (kind === 'gate') return [p, link(p.nets.g, p.nets.s, '50')];
    return [{ ...p, params: { ...p.params, value: `${(Number.parseFloat(p.params.value) * 6).toFixed(3)}${p.params.value.replace(/^[\d.]+/, '')}` } }];
  }) };
}

/** Two voltages a hand-held meter would call the same. */
export const sameVolts = (a: number, b: number) => Math.abs(a - b) < Math.max(0.03, 0.04 * Math.abs(b));
const sameEverywhere = (a: Record<string, number>, b: Record<string, number>, nets: string[]) => nets.every((k) => sameVolts(a[k], b[k]));

async function volts(c: Circuit, nets: string[], sim: Simulator): Promise<Record<string, number> | null> {
  const [o] = await executeRuns(c, [{ kind: 'op' }], planRuns(undefined), [], sim, undefined, 'returns desk');
  const op = o.result && plotFor(o.result, 'op');
  if (!op) return null;
  const v = Object.fromEntries(nets.map((k) => [k, op.byName.get(k)?.re[0] ?? NaN]));
  // a supply that can no longer hold its voltage would be a different story: skip runs that blow up
  return Object.values(v).every((x) => Number.isFinite(x) && Math.abs(x) < 20) ? v : null;
}

const files = new Map<string, Promise<CaseFile>>();
/** Simulate the healthy circuit and every possible fault, and keep the faults that can be pinned on one part. */
export function openCase(def: CaseDef, sim: Simulator): Promise<CaseFile> {
  const hit = files.get(def.id);
  if (hit) return hit;
  const job = (async () => {
    const { circuit } = toCircuit(def.sch);
    const nets = [...new Set(circuit.parts.flatMap((p) => Object.values(p.nets)))].filter((k) => k !== '0');
    const healthy = await volts(circuit, nets, sim);
    if (!healthy) throw new Error(`case ${def.id} does not simulate`);
    const all = (await Promise.all(suspects(def).flatMap((p) => kindsFor(p.kind).map(async (kind): Promise<Fault | null> => {
      const v = await volts(breakPart(circuit, p.name, kind), nets, sim);
      return v && { part: p.name, kind, volts: v };
    })))).filter((f): f is Fault => !!f && !sameEverywhere(f.volts, healthy, nets));
    const faults = all.filter((f) => !all.some((g) => g.part !== f.part && sameEverywhere(f.volts, g.volts, nets)));
    return { def, nets, healthy, faults };
  })();
  files.set(def.id, job);
  job.catch(() => files.delete(def.id));
  return job;
}

/** Faults still consistent with what has been measured. */
export const consistent = (c: CaseFile, truth: Fault, probed: string[]) => c.faults.filter((f) => probed.every((k) => sameVolts(f.volts[k], truth.volts[k])));
const partsLeft = (fs: Fault[]) => new Set(fs.map((f) => f.part)).size;

/** Par: measurements a careful player needs (always taking the one that splits the suspects best). The output is given. */
export function parFor(c: CaseFile, truth: Fault): number {
  const probed = [c.def.out];
  while (partsLeft(consistent(c, truth, probed)) > 1) {
    const left = consistent(c, truth, probed);
    // expected number of faults left after measuring k, if each is equally likely
    const cost = (k: string) => left.reduce((s, f) => s + left.filter((g) => sameVolts(g.volts[k], f.volts[k])).length, 0);
    const next = c.nets.filter((k) => !probed.includes(k)).sort((a, b) => cost(a) - cost(b))[0];
    if (!next) break;
    probed.push(next);
  }
  return Math.max(1, probed.length - 1);
}
export const caseStars = (probes: number, wrong: number, par: number) => Math.max(1, (probes <= par + 1 ? 3 : probes <= par + 3 ? 2 : 1) - wrong);
export const MAX_WRONG = 3;

// ---------- choosing a case ----------
export function seeded(seed: string) {
  let s = 2166136261;
  for (const ch of seed) s = Math.imul(s ^ ch.charCodeAt(0), 16777619) >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const dayOf = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
/** Everybody gets the same case on the same day; weekends are harder. */
export function dailyCase(day: string): CaseDef {
  const wd = new Date(`${day}T12:00:00`).getDay(), pool = CASES.filter((c) => (wd === 0 || wd === 6 ? c.tier >= 3 : c.tier <= 2));
  return pool[Math.floor(seeded(`case ${day}`)() * pool.length)];
}
/** Harder cases arrive as the player solves more. */
export const casesFor = (solved: number) => CASES.filter((c) => c.tier <= 1 + Math.floor(solved / 2));
export const pickFault = (c: CaseFile, seed: string) => c.faults[Math.floor(seeded(`fault ${seed}`)() * c.faults.length)];

// The whole signal path as one circuit: microphone → voice filter → preamp → main amp → noise filter → driver → ear,
// built from the player's own saved designs. A stage that is not built yet is an ideal unity buffer, so the chain
// always works and every new stage can be heard. Stages are coupled for AC only (1 F / 1 TH), as on the levels' benches.
import type { Block } from '../game/library';
import { C, X } from '../levels/build';
import type { Analysis, Circuit, LogicalPart } from '../schematic/types';

export const CHAIN = ['1-4', '3-2', '5-1', '1-3', '3-3'] as const;
export type StageId = (typeof CHAIN)[number];
export const CHIP_ANALYSES: Analysis[] = [{ kind: 'op' }, { kind: 'ac', fstart: '10', fstop: '200k', ppd: 20 }];
/** Net after each stage, so the gain up to any point can be read. */
export const tap = (id: StageId) => `n${CHAIN.indexOf(id) + 1}`;
export const EAR = 'ear';

/** Copy a design under a prefix; `ports` maps its outside nets, everything else stays private to it. */
export function embed(parts: LogicalPart[], tag: string, ports: Record<string, string>): LogicalPart[] {
  const net = (n: string) => (n === '0' ? '0' : ports[n] ?? `${tag}_${n}`);
  return parts.map((p) => ({ ...p, name: `${p.name}_${tag}`, nets: Object.fromEntries(Object.entries(p.nets).map(([k, n]) => [k, net(n)])) }));
}

/** AC-couple `from` into `to`, which is held at `bias` volts DC. */
const couple = (tag: string, from: string, to: string, bias: string): LogicalPart[] => [
  X('C', `CK${tag}`, { value: '1' }, { p: from, n: to }),
  X('L', `LK${tag}`, { value: '1T' }, { p: `${tag}_b`, n: to }),
  X('V', `VK${tag}`, { dc: bias }, { p: `${tag}_b`, n: '0' }),
];

const STAGE: Record<StageId, (parts: LogicalPart[], i: string, o: string, tag: string) => LogicalPart[]> = {
  '1-4': (parts, i, o, t) => embed(parts, t, { vin: i, out: o }),
  '3-2': (parts, i, o, t) => [...couple(t, i, `${t}_in`, '0.65'), ...embed(parts, t, { in: `${t}_in`, out: o, vdd: 'vdd' })],
  // the op-amp closes its own loop: gain 10 for sound, 1 for DC
  '5-1': (parts, i, o, t) => [
    ...couple(t, i, `${t}_vp`, '0.9'), ...embed(parts, t, { vp: `${t}_vp`, vn: `${t}_vn`, out: o, vdd: 'vdd', nbias: `${t}_nb` }),
    X('I', `IB${t}`, { dc: '20u' }, { p: 'vdd', n: `${t}_nb` }), X('C', `CL${t}`, { value: '2p' }, { p: o, n: '0' }),
    X('R', `RF${t}`, { value: '900k' }, { p: o, n: `${t}_vn` }), X('R', `RG${t}`, { value: '100k' }, { p: `${t}_vn`, n: `${t}_g` }), X('C', `CG${t}`, { value: '1' }, { p: `${t}_g`, n: '0' }),
  ],
  '1-3': (parts, i, o, t) => embed(parts, t, { vin: i, out: o }),
  '3-3': (parts, i, o, t) => [...couple(t, i, `${t}_in`, '1.2'), ...embed(parts, t, { in: `${t}_in`, out: o, vdd: 'vdd' })],
};
const standIn = (i: string, o: string, t: string) => [
  ...couple(t, i, `${t}_in`, '0.9'),
  X('OPAMP', `U${t}`, { a0: '100k', gbw: '10g', vmin: '0', vmax: '1.8' }, { inp: `${t}_in`, inn: o, out: o }),
];

export function chipCircuit(blocks: Partial<Record<string, Pick<Block, 'parts'>>>): Circuit {
  const parts: LogicalPart[] = [X('V', 'VDD', { dc: '1.8' }, { p: 'vdd', n: '0' }), X('V', 'VMIC', { dc: '0', ac: '1' }, { p: 'mic', n: '0' }),
    X('R', 'RREST', { value: '1meg' }, { p: 'vdd', n: '0' })]; // the rest of the chip on the supply
  let from = 'mic';
  CHAIN.forEach((id, k) => {
    const o = tap(id), t = `s${k + 1}`, b = blocks[id];
    parts.push(...(b ? STAGE[id](b.parts, from, o, t) : standIn(from, o, t)));
    from = o;
  });
  // the earphone: a high-impedance piezo element
  parts.push(X('C', 'CEAR', { value: '1' }, { p: from, n: EAR }), X('R', 'REAR', { value: '10k' }, { p: EAR, n: '0' }));
  return C(...parts);
}

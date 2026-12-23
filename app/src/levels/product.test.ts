// The product story covers every level, and reusing one's own design really works: the block lands on the new
// bench, simulates, and for the op-amp and regulator the assembled parts pass the level outright.
import { describe, expect, it } from 'vitest';
import { executeRuns, planRuns, toRunSet } from '../game/runs';
import { toCircuit } from '../schematic/connectivity';
import type { LogicalPart } from '../schematic/types';
import { runDeck } from '../sim/engine';
import { nodeLoader } from '../sim/nodeLoader';
import { scoreLevel } from './evaluate';
import { EVERY_LEVEL, findLevel } from './index';
import { REUSE, ROLES, placeBlock } from './product';
import { prereqs } from './unlock';
import type { Level } from './types';

const design = (id: string, best = true): LogicalPart[] => {
  const l = findLevel(id) as Level, start = new Set(l.start.parts.map((p) => p.name));
  const s = l.solutions.filter((x) => x.stars >= 1).sort((a, b) => (best ? b.stars - a.stars : a.stars - b.stars))[0];
  return s.circuit.parts.filter((p) => !start.has(p.name));
};
const budget = (l: Level) => (k: string) => l.palette.find((p) => p.kind === k)?.max ?? 0;
function assemble(id: string, best = true) {
  const l = findLevel(id) as Level;
  let sch = structuredClone(l.start);
  for (const re of REUSE[id]) {
    const used = sch.parts.filter((p) => !p.locked);
    const r = placeBlock(sch, design(re.from, best), re, (k) => budget(l)(k) - used.filter((p) => p.kind === k).length);
    if (!('sch' in r)) throw new Error(`${re.from} does not fit in ${id}: ${r.full}`);
    sch = r.sch;
  }
  return { l, sch };
}
const score = async (l: Level, sch: ReturnType<typeof assemble>['sch']) => {
  const { circuit, diagnostics } = toCircuit(sch);
  expect(diagnostics.filter((d) => d.level === 'error')).toEqual([]);
  const set = toRunSet(await executeRuns(circuit, l.analyses, planRuns(l.sweep?.mc ? l.sweep : undefined), [], (d, c) => runDeck(d, c, nodeLoader)));
  return scoreLevel(l, set!);
};

describe('one product', () => {
  it('gives every level a part of the chip, in both languages', () => {
    for (const l of EVERY_LEVEL) { const x = ROLES[l.id]; expect(x, l.id).toBeDefined(); for (const s of [x.part, x.job]) expect(s['zh-TW'] && s.en).toBeTruthy(); }
    expect(Object.keys(ROLES).length).toBe(EVERY_LEVEL.length);
    expect(new Set(Object.values(ROLES).map((x) => x.part['zh-TW'])).size).toBe(EVERY_LEVEL.length);
  });
  it('only offers designs from levels that come earlier', () => {
    const at = (id: string) => EVERY_LEVEL.findIndex((l) => l.id === id);
    const needs = (id: string, target: string): boolean => prereqs(findLevel(id)!).some((q) => q.id === target || needs(q.id, target));
    for (const [to, rs] of Object.entries(REUSE)) for (const x of rs) { expect(at(x.from), `${x.from} → ${to}`).toBeLessThan(at(to)); expect(needs(x.from, to)).toBe(false); }
  });
  it('connects each block to the bench: every mapped net exists there or is made by another block', () => {
    for (const id of Object.keys(REUSE)) for (const best of [true, false]) expect(() => assemble(id, best), id).not.toThrow();
  });
});

describe('reusing your own design', () => {
  it.each([['5-1'], ['6-2'], ['4-3'], ['5-2'], ['1-3']])('%s simulates with reused blocks', async (id) => {
    const { l, sch } = assemble(id);
    const s = await score(l, sch);
    if (process.env.REPORT) console.log(id, s.stars, s.main.map((r) => `${r.spec.id}=${r.value.toPrecision(4)}`).join(' '));
    for (const r of s.main) expect(Number.isFinite(r.value), `${id} ${r.spec.id}`).toBe(true);
    if (id === '5-1' || id === '6-2') expect(s.stars).toBeGreaterThan(0);
  });
});

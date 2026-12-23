import { describe, expect, it } from 'vitest';
import { analyze, toCircuit } from '../schematic/connectivity';
import { runDeck } from '../sim/engine';
import { nodeLoader } from '../sim/nodeLoader';
import { CASES, caseStars, consistent, dailyCase, openCase, parFor, pickFault, sameVolts, suspects } from './cases';

const sim = (d: Parameters<typeof runDeck>[0], c: Parameters<typeof runDeck>[1]) => runDeck(d, c, nodeLoader);

describe.each(CASES.map((c) => [c.id, c] as const))('returned chip: %s', (_id, def) => {
  it('is wired properly', () => {
    expect(analyze(def.sch).danglingPins).toEqual([]);
    expect(toCircuit(def.sch).diagnostics.filter((d) => d.level === 'error')).toEqual([]);
  });
  it('has plenty of faults, spread over the parts, and each can be proved with measurements', async () => {
    const c = await openCase(def, sim);
    if (process.env.REPORT) console.log(def.id, JSON.stringify(Object.fromEntries(c.nets.map((k) => [k, +c.healthy[k].toFixed(3)]))), c.faults.map((f) => `${f.part}:${f.kind}(par ${parFor(c, f)})`).join(' '));
    expect(c.nets).toContain(def.out);
    expect(new Set(c.faults.map((f) => f.part)).size).toBeGreaterThanOrEqual(Math.min(3, suspects(def).length));
    for (const f of c.faults) {
      expect(new Set(consistent(c, f, c.nets).map((g) => g.part)), `${f.part} ${f.kind}`).toEqual(new Set([f.part]));
      expect(parFor(c, f)).toBeLessThanOrEqual(5);
    }
  });
});

describe('returns desk rules', () => {
  it('a healthy circuit reads what its description promises', async () => {
    for (const [id, net, v] of [['ladder', 'low', 0.4], ['ota', 'out', 0.9], ['amp2', 'out', 0.9], ['ldo', 'out', 1.2]] as const)
      expect((await openCase(CASES.find((c) => c.id === id)!, sim)).healthy[net], id).toBeCloseTo(v, 1);
  });
  it('the daily case is the same for everyone and changes from day to day', async () => {
    expect(dailyCase('2026-12-24').id).toBe(dailyCase('2026-12-24').id);
    const days = Array.from({ length: 28 }, (_, i) => dailyCase(`2027-02-${String(i + 1).padStart(2, '0')}`));
    expect(new Set(days.map((d) => d.id)).size).toBeGreaterThan(4);
    const c = await openCase(CASES[0], sim);
    expect(pickFault(c, 'x')).toBe(pickFault(c, 'x'));
  });
  it('scores by measurements and wrong accusations', () => {
    expect([caseStars(2, 0, 1), caseStars(4, 0, 1), caseStars(9, 0, 1), caseStars(1, 1, 1), caseStars(1, 3, 1)]).toEqual([3, 2, 1, 2, 1]);
    expect(sameVolts(0.91, 0.9)).toBe(true); expect(sameVolts(0.7, 0.9)).toBe(false);
  });
});

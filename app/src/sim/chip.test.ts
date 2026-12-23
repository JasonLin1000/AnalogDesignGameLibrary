// The chip must work however far the player has got, with any design that passed its level.
import { describe, expect, it } from 'vitest';
import { executeRuns, planRuns } from '../game/runs';
import { findLevel } from '../levels';
import type { Level } from '../levels/types';
import { checkCircuit } from '../schematic/connectivity';
import { CHAIN, CHIP_ANALYSES, EAR, chipCircuit, tap, type StageId } from './chip';
import { runDeck } from './engine';
import { interp, nodeMag, plotFor, xVector } from './measure';
import { nodeLoader } from './nodeLoader';

const ref = (id: StageId, best: boolean) => {
  const l = findLevel(id) as Level;
  const sols = l.solutions.filter((s) => s.stars >= 1).sort((a, b) => a.stars - b.stars);
  const start = new Set(l.start.parts.map((p) => p.name));
  return { parts: sols[best ? sols.length - 1 : 0].circuit.parts.filter((p) => !start.has(p.name)) };
};
const db = (x: number) => 20 * Math.log10(x);
async function gains(ids: StageId[], best = false) {
  const c = chipCircuit(Object.fromEntries(ids.map((id) => [id, ref(id, best)])));
  expect(checkCircuit(c).filter((d) => d.level === 'error')).toEqual([]);
  const [o] = await executeRuns(c, CHIP_ANALYSES, planRuns(undefined), [], (d, k) => runDeck(d, k, nodeLoader));
  expect(o.result, o.error ?? o.run?.log.slice(-1500)).toBeTruthy();
  const p = plotFor(o.result!, 'ac')!;
  return (node: string, f: number) => db(interp(xVector(p), nodeMag(p, node), f, true));
}

describe('the whole chip', () => {
  it('passes sound straight through before anything is built', async () => {
    const g = await gains([]);
    for (const f of [100, 1000, 10e3]) expect(g(EAR, f)).toBeCloseTo(0, 1);
  });
  it.each(CHAIN.map((id) => [id]))('works with only %s built', async (id) => {
    const g = await gains([id]);
    expect(g(EAR, 1000)).toBeGreaterThan(-8);
  });
  it.each([[false], [true]])('all five stages: a loud, clear voice band (best designs: %s)', async (best) => {
    const g = await gains([...CHAIN], best);
    const report = CHAIN.map((id) => `${id}:${g(tap(id), 1000).toFixed(1)}`).join(' ') + ` ear:${g(EAR, 1000).toFixed(1)}`;
    if (process.env.REPORT) console.log(report);
    expect(g(EAR, 1000), report).toBeGreaterThan(25);
    expect(g(EAR, 50), report).toBeLessThan(g(EAR, 1000) - 12);
    expect(g(EAR, 20e3), report).toBeLessThan(g(EAR, 1000) - 20);
  });
});

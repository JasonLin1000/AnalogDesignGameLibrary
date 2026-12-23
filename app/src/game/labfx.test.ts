import { describe, expect, it } from 'vitest';
import { dampingOf, fxFor, shake } from './labfx';
import type { SimResult } from '../sim/measure';
import { findLevel } from '../levels';
import type { Level } from '../levels/types';
import { runDeck } from '../sim/engine';
import { nodeLoader } from '../sim/nodeLoader';
import { executeRuns, planRuns } from './runs';
import { tidy } from './record';

const swings = (f: number[]) => f.slice(1).filter((v, i) => Math.sign(v) !== Math.sign(f[i]) && Math.abs(v) > 0.02).length;
describe('the lab acts out the result', () => {
  it('less phase margin means more swings, and it always comes to rest', () => {
    const [bad, mid, good] = [2, 35, 65].map((pm) => { const f = shake(pm); return f.kind === 'shake' ? f.frames : []; });
    expect(swings(bad)).toBeGreaterThan(swings(mid)); expect(swings(mid)).toBeGreaterThan(swings(good));
    for (const f of [bad, mid, good]) { expect(f.at(-1)).toBeCloseTo(0, 5); expect(Math.max(...f.map(Math.abs))).toBeLessThanOrEqual(1); }
    expect(dampingOf(60)).toBeCloseTo(0.6);
  });
  it('stays quiet when there is nothing to act out', () => {
    const empty: SimResult = { analyses: [], plots: [], circuit: { parts: [] }, opVectors: {}, playerParts: [] };
    for (const id of ['5-1', '1-2', '6-2', '6-1', '0-1']) expect(fxFor(id, empty)).toBeNull();
  });
});

describe('with real simulations', () => {
  it.each([['1-2'], ['5-1b'], ['5-1'], ['6-1a'], ['6-1b'], ['6-1'], ['6-2']])('%s: every reference design gives the lab something to do', async (id) => {
    const l = findLevel(id) as Level;
    for (const s of l.solutions) {
      const [o] = await executeRuns(s.circuit, l.analyses, planRuns(undefined), [], (d, c) => runDeck(d, c, nodeLoader));
      const fx = fxFor(id, o.result!);
      if (process.env.REPORT) console.log(id, s.stars, fx?.say['zh-TW']);
      expect(fx, id).not.toBeNull();
      for (const v of fx!.kind === 'climate' ? fx!.volts : fx!.frames) expect(Number.isFinite(v)).toBe(true);
    }
  });
});

describe('a recording', () => {
  it('is scaled to full level with soft ends, and silence is refused', () => {
    const x = tidy(Float32Array.from({ length: 4000 }, (_, i) => 0.1 * Math.sin(i / 5)), 8000)!;
    expect(Math.max(...x)).toBeCloseTo(1, 1); expect(x[0]).toBeCloseTo(0); expect(x[3999]).toBeCloseTo(0);
    expect(tidy(new Float32Array(100), 8000)).toBeNull();
  });
});

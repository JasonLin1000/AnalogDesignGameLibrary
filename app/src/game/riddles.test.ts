// Every level has one riddle, and every riddle can be found: each level's best reference design is changed
// the way a player could change it (only parts and wires the player controls), simulated or checked for
// real, and the riddle must fire, while the untouched reference must not give it away.
import { describe, expect, it } from 'vitest';
import { executeRuns, planRuns, toRunSet } from './runs';
import { scoreLevel } from '../levels/evaluate';
import { ALL_LEVELS, EVERY_LEVEL, LAYOUT_LEVELS } from '../levels';
import type { Circuit } from '../schematic/types';
import { checkLayoutFull } from '../layout/score';
import type { Layout, LayerId } from '../layout/types';
import { circuitHeat } from '../sim/heat';
import { runDeck } from '../sim/engine';
import { nodeLoader } from '../sim/nodeLoader';
import { ACHIEVEMENTS } from './achievements';
import { RIDDLES, riddleOf } from './riddles';

type Part = Circuit['parts'][number];
const clone = <T,>(x: T): T => structuredClone(x);
const set = (name: string, params: Record<string, string>) => (c: Circuit) => { const p = c.parts.find((x) => x.name === name)!; p.params = { ...p.params, ...params }; return c; };
const wire = (name: string, nets: Record<string, string>) => (c: Circuit) => { const p = c.parts.find((x) => x.name === name)!; p.nets = { ...p.nets, ...nets }; return c; };
const all = (...fs: ((c: Circuit) => Circuit)[]) => (c: Circuit) => fs.reduce((x, f) => f(x), c);

/** How a player finds each schematic riddle, starting from the reference design. */
const FIND: Record<string, (c: Circuit) => Circuit> = {
  '0-0': set('R1', { value: '1meg' }),
  '0-1': set('R1', { value: '10' }),
  '0-2': set('R1', { value: '1' }),
  '0-3': (c) => { c.parts = c.parts.filter((p) => p.kind !== 'R'); for (let i = 1; i <= 6; i++) c.parts.push({ kind: 'R', name: `R${i}`, params: { value: '4k' }, nets: { p: 'top', n: '0' } } as Part); return c; },
  '1-1': all(set('R1', { value: '1meg' }), set('R2', { value: '1meg' })),
  '1-2': set('C1', { value: '1u' }),
  '1-3': all(set('C1', { value: '2.39n' }), set('C2', { value: '239p' })),
  '1-4': all(set('C1', { value: '10u' }), set('R2', { value: '220k' }), set('C2', { value: '4.7p' })),
  '2-1': wire('D1', { a: '0', k: 'b' }),
  '2-2': wire('M1', { g: '0' }),
  '2-3': set('M1', { w: '200u' }),
  '2-4': set('M1', { l: '40u' }),
  '3-1': set('M2', { w: '20u' }),
  '3-2': set('R1', { value: '1meg' }),
  '3-3': set('I1', { dc: '0' }),
  '4-1': all(set('M1', { w: '40u' }), set('M2', { w: '0.42u' })),
  '4-2': all(set('M1', { l: '4u' }), set('M2', { l: '4u' })),
  '4-3': all(...['M1', 'M2', 'M3', 'M4'].map((m) => set(m, { w: '0.42u', l: '0.15u' }))),
  '5-1a': wire('M8', { g: 'vdd' }),
  '5-1b': all(set('CC', { value: '1f' }), set('RZ', { value: '1' })),
  '5-1': set('CC', { value: '30p' }),
  '5-2': all(set('M1', { w: '0.5u', l: '0.15u' }), set('M2', { w: '0.5u', l: '0.15u' })),
  '6-1a': set('IE', { dc: '10p' }),
  '6-1b': set('I2', { dc: '20n' }),
  '6-1': set('R2', { value: '1k' }),
  '6-2a': set('MPASS', { w: '1m', nf: '20' }),
  '6-2b': all(set('R1', { value: '1' }), set('R2', { value: '10meg' })),
  '6-2': set('U1', { gbw: '2g' }),
};

const box = (layer: LayerId, x0: number, y0: number, w: number, h: number, id: string) => ({ id, layer, x0, y0, x1: x0 + w, y1: y0 + h });
const far = 200_000; // well away from the reference design
/** How a player finds each layout riddle (null: the reference already shows it, see below). */
const FIND_LAY: Record<string, ((l: Layout) => Layout) | null> = {
  '7-0': (l) => { (['nwell', 'diff', 'tap', 'poly', 'licon', 'li1', 'mcon', 'met1', 'via', 'met2'] as LayerId[]).forEach((ly, i) => l.shapes.push(box(ly, far + i * 5000, far, 2000, 2000, `rb${i}`))); return l; },
  '7-1': (l) => { l.shapes.push(box('diff', far, far, 12000, 1000, 'run')); return l; },
  '7-2': (l) => { for (let i = 0; i < 20; i++) l.shapes.push(box('licon', far + i * 1000, far, 170, 170, `st${i}`)); return l; },
  '7-3': (l) => { for (let i = 0; i < 25; i++) l.shapes.push(box('met1', far + i * 2000, far, 50, 50, `bad${i}`)); return l; },
  '8-1': (l) => { l.shapes.push(box('met2', far, far, 1000, 1000, 'claim')); return l; },
  '8-2': null, // the compact reference #1 sits against the well edge
  '9-1': null, // the slow reference #1 with its long wire
  '9-2': (l) => { l.shapes.push(box('met1', far, far, 25000, 25000, 'hwy')); return l; },
  '10-1': null, // a clean first check of the reference
};

async function simulate(levelId: string, circuit: Circuit) {
  const level = ALL_LEVELS.find((l) => l.id === levelId)!;
  const start = new Set(level.start.parts.map((p) => p.name));
  const player = circuit.parts.filter((p) => !start.has(p.name)).map((p) => p.name);
  const outcomes = await executeRuns(circuit, level.analyses, planRuns(level.sweep, level.corner ?? 'tt'), player, (d, c) => runDeck(d, c, nodeLoader));
  const res = outcomes[0].result!;
  expect(res, outcomes[0].error).toBeTruthy();
  const score = scoreLevel(level, toRunSet(outcomes)!);
  return riddleOf(levelId)!.sim!({ res, heat: circuitHeat(res), score });
}

describe('riddles', () => {
  it('every level has exactly one riddle, with text in both languages', () => {
    expect(RIDDLES.map((r) => r.level).sort()).toEqual(EVERY_LEVEL.map((l) => l.id).sort());
    for (const r of RIDDLES) {
      const level = EVERY_LEVEL.find((l) => l.id === r.level)!;
      expect(!!(level as { mode?: string }).mode === true ? !!r.lay : !!r.sim, r.level).toBe(true);
      for (const t of [r.riddle, r.title, r.desc]) { expect(t['zh-TW'].trim()).not.toBe(''); expect(t.en.trim()).not.toBe(''); }
    }
    expect(ACHIEVEMENTS.filter((a) => a.level).length).toBe(RIDDLES.length);
  });

  it('every schematic riddle has a way to find it', () => {
    expect(Object.keys(FIND).sort()).toEqual(ALL_LEVELS.map((l) => l.id).sort());
  });
});

describe.each(ALL_LEVELS.map((l) => [l.id, l] as const))('riddle %s', (id, level) => {
  const best = [...level.solutions].sort((a, b) => b.stars - a.stars)[0];
  it('the reference does not give it away, and the player change finds it', async () => {
    expect(await simulate(id, clone(best.circuit)), 'reference').toBe(false);
    expect(await simulate(id, FIND[id](clone(best.circuit))), 'found').toBe(true);
  }, 180000);
});

describe.each(LAYOUT_LEVELS.map((l) => [l.id, l] as const))('layout riddle %s', (id, level) => {
  const check = (l: Layout, checks = 2) => checkLayoutFull(level, l, (d, c) => runDeck(d, c, nodeLoader)).then((r) => {
    if (process.env.DBG) console.log('DBG', id, r.lvs.ok, r.violations.length, [...r.main, ...r.bonus.flat()].map((x) => `${x.spec.id}=${x.value}`).join(' '), 'maxMetMin', Math.max(...l.shapes.filter((s) => s.layer === 'met1' || s.layer === 'met2').map((s) => Math.min(s.x1 - s.x0, s.y1 - s.y0))));
    return riddleOf(id)!.lay!({ doc: l, r, checks });
  });
  const best = [...level.solutions].sort((a, b) => b.stars - a.stars)[0];
  it('the reference does not give it away, and the player change finds it', async () => {
    expect(await check(clone(best.layout)), 'reference').toBe(false);
    if (id === '8-2') expect(await check(clone(level.solutions[0].layout)), 'compact').toBe(true);
    else if (id === '10-1') expect(await check(clone(best.layout), 1), 'first check').toBe(true);
    else if (id === '9-1') expect(await check(clone(level.solutions[0].layout)), 'long wire').toBe(true);
    else expect(await check(FIND_LAY[id]!(clone(best.layout))), 'found').toBe(true);
  }, 300000);
});

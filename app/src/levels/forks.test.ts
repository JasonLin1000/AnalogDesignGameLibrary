// Every fork must be able to reach both routes with any design that passes its level, and no choice may strand the player.
import { describe, expect, it } from 'vitest';
import { forkPending, levelUnlocked, newlyUnlocked, nextLevel, openLevels, waitingFork, type Routes } from '../game/progress';
import { executeRuns, planRuns } from '../game/runs';
import { checkCircuit } from '../schematic/connectivity';
import { runDeck } from '../sim/engine';
import { nodeLoader } from '../sim/nodeLoader';
import type { Circuit } from '../schematic/types';
import { CHAPTERS, EVERY_LEVEL, findLevel } from '.';
import { FORKS, sides } from './forks';
import { isLayoutLevel } from './types';
import { prereqs } from './unlock';

const designs = (id: string): Circuit[] => { const l = findLevel(id)!; return isLayoutLevel(l) ? [l.reference] : l.solutions.filter((s) => s.stars > 0).map((s) => s.circuit); };
const read = async (id: string, c: Circuit) => {
  expect(checkCircuit(c).filter((d) => d.level === 'error'), id).toEqual([]);
  const [o] = await executeRuns(c, [{ kind: 'op' }], planRuns(undefined), [], (d, k) => runDeck(d, k, nodeLoader));
  expect(o.result, `${id} ${o.error ?? ''}`).toBeTruthy();
  return FORKS[id].read(o.result!);
};

describe('forks', () => {
  it.each(Object.keys(FORKS))('%s: turning the knob reaches both routes with every passing design', async (id) => {
    const f = FORKS[id];
    for (const c of designs(id)) {
      const vs = await Promise.all(f.steps.map((s) => read(id, f.apply(c, s))));
      const got = vs.map((v) => f.side(v));
      const report = vs.map((v, i) => `${f.label(c, f.steps[i])} → ${f.show(v)} ${got[i] ?? '-'}`).join(' | ');
      if (process.env.REPORT) console.log(id, report);
      expect(got, report).toContain('a'); expect(got, report).toContain('b');
      for (const v of vs) { const s = f.side(v); if (s) expect(s === 'a' ? f.pos(v) < 0.5 : f.pos(v) > 0.5, `${report}: needle`).toBe(true); }
    }
  });
  it('an LED level\'s own passing result already picks a route', async () => {
    for (const c of designs('0-2')) expect(FORKS['0-2'].side(await read('0-2', c))).not.toBeNull();
    for (const c of designs('2-2')) expect(FORKS['2-2'].side(await read('2-2', c))).toBe('b');
  });
});

describe('forks and unlocking', () => {
  const ok = (s: Record<string, number>, id: string, r: Routes = {}) => levelUnlocked(s, findLevel(id)!, false, r);
  it('passing alone is not enough: the output has to send power there', () => {
    const s = { '0-0': 1, '0-1': 1 };
    expect(ok(s, '0-2')).toBe(false);
    expect(waitingFork(s, findLevel('0-2')!, {})).toEqual({ fork: '0-1', side: 'b' });
    expect(ok(s, '0-2', { '0-1': ['b'] })).toBe(true);
    expect(newlyUnlocked(s, s, {}, { '0-1': ['a'] }).map((l) => l.id)).toEqual(['1-1']);
  });
  it('both sides open something new when the player arrives by the shortest way', () => {
    const need = (id: string, s: Record<string, number> = {}) => { if (!s[id]) { s[id] = 1; for (const p of prereqs(findLevel(id)!)) need(p.id, s); } return s; };
    for (const id of Object.keys(FORKS)) {
      const stars = need(id), before: Routes = {};
      // the other forks on the way were set to whatever the way needed
      for (const f of Object.keys(FORKS)) if (f !== id && stars[f]) before[f] = sides.filter((x) => FORKS[f][x].levels.some((l) => stars[l]));
      for (const x of sides) expect(newlyUnlocked(stars, stars, before, { ...before, [id]: [x] }).length, `${id} ${x}`).toBeGreaterThan(0);
    }
  });
  it('the MOS switch leads to different places when it is on and off', () => {
    const s = { '0-0': 1, '0-1': 1, '0-2': 1, '2-1': 1, '2-2': 1 };
    expect([ok(s, '2-3', { '2-2': ['b'] }), ok(s, '7-0', { '2-2': ['b'] })]).toEqual([true, false]);
    expect([ok(s, '2-3', { '2-2': ['a'] }), ok(s, '7-0', { '2-2': ['a'] })]).toEqual([false, true]);
    expect(forkPending(s, '2-2', false, { '2-2': ['a'] })).toBe(true);
    expect(forkPending(s, '2-2', false, { '2-2': ['a', 'b'] })).toBe(false);
  });
  it.each([['a'], ['b'], ['both']])('whatever is chosen (%s first), every level can be reached', (first) => {
    const stars: Record<string, number> = {}, routes: Routes = {};
    for (let guard = 0; guard < 300; guard++) {
      const next = openLevels(stars, false, routes)[0];
      if (next) { stars[next.id] = 1; if (FORKS[next.id]) routes[next.id] = first === 'both' ? [...sides] : [first as 'a' | 'b']; continue; }
      const stuck = Object.keys(FORKS).find((id) => forkPending(stars, id, false, routes));
      if (!stuck) break;
      routes[stuck] = [...sides]; // go back and turn the knob the other way
    }
    expect(EVERY_LEVEL.filter((l) => !stars[l.id]).map((l) => l.id)).toEqual([]);
  });
  it('"next level" never leaves the chapter', () => {
    const stars: Record<string, number> = {}, routes: Routes = Object.fromEntries(Object.keys(FORKS).map((id) => [id, [...sides]]));
    for (const c of CHAPTERS) for (const l of c.levels) {
      stars[l.id] = 1;
      const n = nextLevel(l, stars, false, routes);
      if (n) expect(n.chapter, l.id).toBe(c.id);
    }
    expect(nextLevel(findLevel('2-4')!, stars, false, routes)).toBeUndefined();
    expect(nextLevel(findLevel('2-4')!, {}, true)).toBeUndefined();
  });
});

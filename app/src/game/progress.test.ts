import { describe, expect, it, vi } from 'vitest';
import { EVERY_LEVEL, findLevel } from '../levels';
import { FORKS, sides } from '../levels/forks';
import { chapterComplete, chapterUnlocked, levelUnlocked as unlocked, newlyUnlocked, type Routes } from './progress';

const levelUnlocked = (s: Record<string, number>, l: Parameters<typeof unlocked>[1]) => unlocked(s, l, false, on(s));

// these are about prerequisites, so every fork route has power (forks: levels/forks.test.ts)
const R: Routes = Object.fromEntries(Object.keys(FORKS).map((id) => [id, [...sides]]));
// with every route open a fork also opens its levels early, so most checks pass only the routes of the forks passed
const on = (s: Record<string, number>): Routes => Object.fromEntries(Object.entries(R).filter(([id]) => s[id]));

describe('unlocking around the inserted tool tutorials', () => {
  it('a fresh player starts at 0-0 and must pass it before 0-1', () => {
    expect(levelUnlocked({}, findLevel('0-0')!)).toBe(true);
    expect(levelUnlocked({}, findLevel('0-1')!)).toBe(false);
    expect(levelUnlocked({ '0-0': 1 }, findLevel('0-1')!)).toBe(true);
  });

  it('existing progress (made before 0-0 / 7-0 existed) keeps its levels and chapters open', () => {
    const old = { '0-1': 2, '0-2': 2, '7-1': 1 };
    expect(levelUnlocked(old, findLevel('0-1')!)).toBe(true);
    expect(levelUnlocked(old, findLevel('0-2')!)).toBe(true);
    expect(levelUnlocked(old, findLevel('0-3')!)).toBe(true);
    expect(chapterComplete({ '0-1': 2, '0-2': 2, '0-3': 2 }, 0)).toBe(true); // tutorial is optional
    expect(chapterUnlocked({ '0-1': 2, '0-2': 2, '0-3': 2 }, 1)).toBe(true);
    expect(levelUnlocked({ ...old, '6-1': 1, '6-2': 1 }, findLevel('7-1')!)).toBe(true);
  });
});

describe('IP part-steps', () => {
  it('old progress that finished chapter 5 keeps it complete without the new part levels', () => {
    expect(chapterComplete({ '5-1': 2, '5-2': 1 }, 5)).toBe(true);
    expect(levelUnlocked({ '4-3': 1, '5-1': 1 }, findLevel('5-1')!)).toBe(true);
  });
  it('a new player walks the parts in order', () => {
    const s = { '1-4': 1, '4-1': 1, '4-2': 1, '4-3': 1 };
    expect(levelUnlocked(s, findLevel('5-1a')!)).toBe(true);
    expect(levelUnlocked(s, findLevel('5-1b')!)).toBe(false);
    expect(levelUnlocked({ ...s, '5-1a': 1 }, findLevel('5-1b')!)).toBe(true);
  });
});

describe('skill tree', () => {
  it('a player who went through every level in order never finds the next one locked', () => {
    const stars: Record<string, number> = {};
    for (const l of EVERY_LEVEL) {
      expect(levelUnlocked(stars, l), l.id).toBe(true);
      stars[l.id] = 1;
    }
  });
  it("Ohm's law opens a choice of paths", () => {
    const s = { '0-0': 1, '0-1': 1 };
    expect(newlyUnlocked({ '0-0': 1 }, s, {}, on(s)).map((l) => l.id)).toEqual(['0-2', '1-1']); // 0-3 is the skip test, open from the start
    expect(levelUnlocked({ ...s, '0-2': 1 }, findLevel('2-1')!)).toBe(true); // semiconductors before filters
    expect(levelUnlocked({ ...s, '0-2': 1 }, findLevel('1-3')!)).toBe(false);
  });
  it('layout opens right after the transistor switch', () => {
    const s = { '0-0': 1, '0-1': 1, '0-2': 1, '2-1': 1, '2-2': 1 };
    expect(levelUnlocked(s, findLevel('7-0')!)).toBe(true);
    expect(chapterUnlocked(s, 7, false, on(s))).toBe(true);
  });
  it('the op-amp needs both the OTA and the low-pass filter', () => {
    const s = { '4-2': 1, '2-4': 1, '0-3': 1 };
    expect(levelUnlocked(s, findLevel('5-1a')!)).toBe(false);
    expect(levelUnlocked({ ...s, '1-3': 1 }, findLevel('5-1a')!)).toBe(true);
  });
});

describe('answer-viewed mark', () => {
  it('is set by opening the answer and cleared by a later clean pass', async () => {
    const { useProgress } = await import('./progress');
    const p = useProgress.getState();
    p.markPeeked('0-1');
    p.record('0-1', 1, false);
    expect(useProgress.getState().peeked['0-1']).toBe(true);
    useProgress.getState().record('0-1', 1, true);
    expect(useProgress.getState().peeked['0-1']).toBeUndefined();
  });
});

describe('saves from before the forks', () => {
  it('keep every level they had open', async () => {
    const stars = { '0-0': 1, '0-1': 2, '0-2': 1, '2-1': 1, '2-2': 1 };
    const box = new Map([['adg.progress.v1', JSON.stringify({ v: 2, stars, unlockAll: false, peeked: {} })]]);
    vi.stubGlobal('localStorage', { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => { box.set(k, v); }, removeItem: (k: string) => { box.delete(k); } });
    vi.resetModules();
    const { useProgress, levelUnlocked: now } = await import('./progress');
    const s = useProgress.getState();
    expect(s.routes['2-2']).toEqual(['a', 'b']);
    for (const id of ['2-3', '7-0', '0-3']) expect(now(s.stars, findLevel(id)!), id).toBe(true);
    // a fork passed later starts with both routes closed, and the choice is saved
    s.record('3-1', 1); expect(useProgress.getState().routes['3-1']).toBeUndefined();
    s.openRoute('3-1', 'a'); expect(JSON.parse(box.get('adg.progress.v1')!).routes['3-1']).toEqual(['a']);
    vi.unstubAllGlobals();
  });
});

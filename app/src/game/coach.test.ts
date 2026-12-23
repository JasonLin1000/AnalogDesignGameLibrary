import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { findLevel } from '../levels';
import type { Level } from '../levels/types';
import { useCoach } from './coach';
import type { GuideCtx } from './guide';
import { tourSeen } from './tours';

const lv = findLevel('0-0') as Level;
const ctx = (o: Partial<GuideCtx> = {}): GuideCtx => ({ kind: 'sch', sch: lv.start, start: lv.start, circuit: null, simulated: false, passed: false, tool: 'select', pan: useCoach.getState().pan, zoom: useCoach.getState().zoom, ...o }) as GuideCtx;

describe('the hands-on coach', () => {
  const box = new Map<string, string>();
  beforeEach(() => { box.clear(); vi.stubGlobal('localStorage', { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => { box.set(k, v); } }); });
  const S = () => useCoach.getState();

  it('starts with moving the view, and waits until the player does it', () => {
    S().open('0-0', false);
    expect(S().on).toBe(true);
    expect(lv.guide!.slice(0, 2).map((g) => g.key)).toEqual(['pan', 'zoom']);
    S().update(lv.guide!, ctx()); expect([...S().done]).toEqual([]);
    S().gesture('pan'); S().update(lv.guide!, ctx()); expect([...S().done]).toEqual(['pan']);
    S().gesture('zoom'); S().update(lv.guide!, ctx({ tool: 'wire' })); expect([...S().done]).toEqual(['pan', 'zoom', 'wireTool']);
  });
  it('stays quiet once finished, skipped or passed, and replays on request', () => {
    S().open('0-0', false); S().stop();
    expect(S().on).toBe(false); expect(tourSeen('bench1')).toBe(true); expect(tourSeen('bench4')).toBe(false);
    S().open('0-0', false); expect(S().on).toBe(false);
    S().restart(); expect(S().on).toBe(true);
    box.clear(); S().open('0-0', true); expect(S().on).toBe(false);
  });
  it('passing with steps left out still counts as knowing the tools', () => {
    S().open('0-0', false); S().update(lv.guide!, ctx({ passed: true }));
    expect([tourSeen('bench1'), tourSeen('bench3')]).toEqual([true, true]);
    S().open('0-0', true); expect(S().on).toBe(false);
  });
  it('rings things that exist on the screen', () => {
    const src = (d: string): string => readdirSync(d, { withFileTypes: true }).map((e) => (e.isDirectory() ? src(join(d, e.name)) : e.name.endsWith('.tsx') ? readFileSync(join(d, e.name), 'utf8') : '')).join('\n');
    const code = src(join(__dirname, '..'));
    for (const id of ['0-0', '7-0']) for (const g of findLevel(id)!.guide!) expect(code.includes(`tour="${g.target}"`), `${id} ${g.key}`).toBe(true);
  });
});

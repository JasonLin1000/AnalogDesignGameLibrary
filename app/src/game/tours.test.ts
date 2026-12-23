import { beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { COURSES, TASKS, TOURS, tourSeen, useTour, type TourId } from './tours';
import { placeBubble } from '../ui/Tour';

const src = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((d) =>
  d.isDirectory() ? src(join(dir, d.name)) : d.name.endsWith('.tsx') ? [readFileSync(join(dir, d.name), 'utf8')] : []);

describe('tours', () => {
  const code = src(join(__dirname, '..')).join('\n');
  it('every step and task points at a data-tour target that exists in the UI', () => {
    for (const s of [...Object.values(TOURS).flat(), ...Object.values(TASKS)]) expect(code.includes(`data-tour="${s.target}"`), s.target).toBe(true);
  });
  it('every step is written in both languages', () => {
    for (const s of [...Object.values(TOURS).flat(), ...Object.values(TASKS)]) expect(s.text['zh-TW'] && s.text.en).toBeTruthy();
  });
  it('never shows more than three things in a row', () => { for (const [id, steps] of Object.entries(TOURS)) expect(steps.length, id).toBeLessThanOrEqual(3); });
  it('puts the bubble below, above or beside the target, inside the screen', () => {
    expect(placeBubble({ x: 100, y: 50, w: 200, h: 40 }, 300, 120, 1200, 800)).toEqual({ x: 50, y: 102 });
    expect(placeBubble({ x: 100, y: 700, w: 200, h: 40 }, 300, 120, 1200, 800).y).toBe(568);
    const side = placeBubble({ x: 0, y: 0, w: 300, h: 800 }, 300, 120, 1200, 800);
    expect(side.x).toBe(312);
    expect(placeBubble(null, 300, 120, 1200, 800)).toEqual({ x: 450, y: 340 });
  });
});

describe('learning by doing', () => {
  const box = new Map<string, string>();
  beforeEach(() => {
    box.clear();
    vi.useFakeTimers();
    vi.stubGlobal('localStorage', { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => { box.set(k, v); }, removeItem: (k: string) => { box.delete(k); } });
    useTour.getState().leave();
  });
  const T = () => useTour.getState();
  it('waits for the player after each bite', () => {
    T().offerCourse('bench');
    expect(T().id).toBe('bench1');
    T().finish();
    expect([T().id, T().task]).toEqual([null, 'bench1']);
    T().report({ bench2: true }); expect(T().task).toBe('bench1');
    T().report({ bench1: true }); expect(T().cheer).toBe(true);
    vi.advanceTimersByTime(1200);
    expect([T().id, T().task]).toEqual(['bench2', null]);
    T().finish(); T().report({ bench2: true }); vi.advanceTimersByTime(1200);
    expect(T().id).toBe('bench3');
    T().finish(); T().report({ bench3: true });
    expect([T().id, T().task]).toEqual([null, null]); // the extra helpers wait for the next level
    T().offerCourse('bench'); expect(T().id).toBe('bench4');
  });
  it('picks up where the player left off', () => {
    T().offerCourse('bench'); T().finish(); T().leave();
    T().offerCourse('bench'); expect(T().id).toBe('bench2');
  });
  it('skipping ends the whole course, and an old save counts as seen', () => {
    T().offerCourse('layout'); T().skip();
    for (const id of COURSES.layout) expect(tourSeen(id)).toBe(true);
    expect(tourSeen('bench1')).toBe(false);
    box.set('adg.tour.bench', '1');
    for (const id of COURSES.bench) expect(tourSeen(id as TourId)).toBe(true);
  });
  it('replay runs straight through without tasks', () => {
    T().start('bench');
    for (const id of COURSES.bench) { expect(T().id).toBe(id); T().finish(); expect(T().task).toBeNull(); }
    expect(T().id).toBeNull();
  });
});

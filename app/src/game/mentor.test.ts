import { describe, expect, it } from 'vitest';
import { CHAPTERS } from '../levels';
import { PROJECTS, chipLevels } from '../levels/projects';
import { LINES, mentorLine, passMood } from './mentor';

describe('chapter chips', () => {
  it('every chapter has a project and at least one tile', () => {
    for (const c of CHAPTERS) {
      expect(PROJECTS[c.id], `chapter ${c.id}`).toBeDefined();
      expect(chipLevels(c.id).length, `chapter ${c.id}`).toBeGreaterThan(0);
    }
  });
});

describe('mentor reactions', () => {
  it('picks the mood in priority order', () => {
    const base = { stars: 1, max: 3, peeked: false, fails: 0, chipDone: false };
    expect(passMood(base)).toBe('pass');
    expect(passMood({ ...base, fails: 4 })).toBe('persist');
    expect(passMood({ ...base, stars: 3 })).toBe('perfect');
    expect(passMood({ ...base, stars: 3, chipDone: true })).toBe('chipDone');
    expect(passMood({ ...base, stars: 3, chipDone: true, peeked: true })).toBe('peeked');
  });
  it('always returns a line in both languages', () => {
    for (const mood of Object.keys(LINES) as (keyof typeof LINES)[]) for (let s = 0; s < 5; s++) {
      const l = mentorLine(mood, s);
      expect(l['zh-TW'] && l.en).toBeTruthy();
    }
  });
});

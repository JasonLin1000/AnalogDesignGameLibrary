import { describe, expect, it } from 'vitest';
import { findLevel } from '../levels';
import { SCENES, due } from './ohm';

describe('Ohm\'s story', () => {
  it('hangs on real levels, in both languages, and he hears better every time', () => {
    SCENES.forEach((s, i) => {
      expect(findLevel(s.level), s.level).toBeDefined();
      if (i) expect(s.hear).toBeGreaterThan(SCENES[i - 1].hear);
      for (const b of s.beats) for (const x of 'say' in b ? [b.say] : b.ask.flatMap((a) => [a.you, a.ohm])) expect(x['zh-TW'] && x.en).toBeTruthy();
    });
  });
  it('plays once, and never spoils the reveal for players who skipped ahead', () => {
    expect(due('0-2', []).map((s) => s.level)).toEqual(['0-2']);
    expect(due('0-2', ['0-2'])).toEqual([]);
    expect(due('5-1', []).map((s) => s.level)).toEqual(['3-2', '5-1']);
    expect(due('5-1', ['3-2']).map((s) => s.level)).toEqual(['5-1']);
    expect(due('1-1', [])).toEqual([]);
  });
});

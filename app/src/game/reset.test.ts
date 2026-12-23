import { describe, expect, it } from 'vitest';
import { resetKeys } from './backup';
import { EVERY_LEVEL } from '../levels';

const fake = (keys: string[]) => ({ length: keys.length, key: (i: number) => keys[i] ?? null });

describe('reset progress', () => {
  const keys = ['adg.progress.v1', 'adg.draft.0-1', 'adg.layout.7-1', 'adg.intro.0-1', 'adg.quiz.v1', 'adg.records.v1', 'adg.achv.v1',
    'adg.stats.v1', 'adg.prologue', 'adg.calcSeen', 'adg.custom.v1', 'adg.lang', 'adg.theme', 'adg.fontScale', 'adg.muted', 'adg.view.flow', 'other.app'];
  it('removes all play history but keeps display settings', () => {
    const gone = resetKeys(fake(keys), true);
    expect(gone).toEqual(['adg.progress.v1', 'adg.draft.0-1', 'adg.layout.7-1', 'adg.intro.0-1', 'adg.quiz.v1', 'adg.records.v1', 'adg.achv.v1', 'adg.stats.v1', 'adg.prologue', 'adg.calcSeen']);
  });
  it('removes the player\'s own levels only when asked', () => {
    expect(resetKeys(fake(keys), false)).toContain('adg.custom.v1');
  });
});

describe('hint ladder', () => {
  it('every level has exactly three progressive hints before the answer', () => {
    for (const l of EVERY_LEVEL) expect(l.hints.length, l.id).toBe(3);
  });
});

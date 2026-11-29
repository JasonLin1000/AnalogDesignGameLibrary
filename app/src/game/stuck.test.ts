import { describe, expect, it } from 'vitest';
import { STUCK, afterRun, freshStuck, stuckReason } from './stuck';

describe('stuck detection', () => {
  it('is quiet at first', () => {
    expect(stuckReason(freshStuck(0), 1000)).toBeNull();
  });
  it('fires after a long idle stretch, and editing resets it', () => {
    const s = freshStuck(0);
    expect(stuckReason(s, STUCK.idleMs)).toBe('idle');
    expect(stuckReason({ ...s, lastEdit: STUCK.idleMs - 1000 }, STUCK.idleMs)).toBeNull();
  });
  it('fires after minutes of editing without the specs getting better', () => {
    const t = STUCK.slowMs;
    const s = { ...freshStuck(0), lastEdit: t - 1000 };
    expect(stuckReason(s, t)).toBe('slow');
    const better = afterRun(s, t - 5000, 1, false);
    expect(stuckReason(better, t)).toBeNull();
  });
  it('fires after several failed runs in a row, and a pass resets the streak', () => {
    let s = freshStuck(0);
    for (let i = 0; i < STUCK.fails; i++) { s = afterRun(s, 1000 + i, 0, false); s.lastEdit = 1000 + i; }
    expect(stuckReason(s, 2000)).toBe('fails');
    expect(afterRun(s, 2001, 2, true).failStreak).toBe(0);
  });
});

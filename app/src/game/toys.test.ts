import { describe, expect, it } from 'vitest';
import { AREAS, FENCE, HISS, HP_FENCE, LANE_ROUNDS, LED_R, RUMBLE, VOICE, highPass, lanes, ledI, ledMood, lowPass, luck, roadTime, wallShift } from './toys';

const batch = (area: number, shift: number) => [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((b) => Array.from({ length: 30 }, (_, i) => luck(b, i, area) + shift).filter((x) => Math.abs(x) <= 6).length);
const mean = (a: number[]) => a.reduce((s, x) => s + x, 0) / a.length;

describe('toys can be won, and say true things', () => {
  it('LED: some resistors are right, small ones kill it, big ones leave it dark', () => {
    const moods = LED_R.map((r) => ledMood(ledI(r)));
    expect(moods[0]).toBe('burnt'); expect(moods.at(-1)).toBe('off'); expect(moods).toContain('good'); expect(moods).toContain('hot');
  });
  it('lanes: the one with the most paths is brightest', () => {
    expect(lanes([1, 1])).toBe(2); expect(lanes([2])).toBe(0.5);
    for (const r of LANE_ROUNDS) { const b = r.map(lanes), most = r.map((o) => o.length); expect(b.indexOf(Math.max(...b))).toBe(most.indexOf(Math.max(...most))); }
  });
  it('fences: a spot exists that keeps the voice only', () => {
    expect(FENCE.some((f) => lowPass(VOICE, f) >= 0.7 && lowPass(HISS, f) <= 0.1)).toBe(true);
    expect(FENCE.some((f) => HP_FENCE.some((h) => { const p = (x: number) => lowPass(x, f) * highPass(x, h); return p(VOICE) >= 0.5 && p(HISS) <= 0.1 && p(RUMBLE) <= 0.1; }))).toBe(true);
  });
  it('batches: small fails, big passes, and size cannot fix a lopsided arrangement', () => {
    const [small, big] = [AREAS[0], AREAS.at(-1)!];
    expect(mean(batch(small, 0))).toBeLessThan(26); expect(Math.min(...batch(big, 0))).toBeGreaterThanOrEqual(29);
    expect(Math.max(...batch(big, 7))).toBeLessThan(27);
  });
  it('wall: 2 mV is reachable; roads: thin metal wins and li1 is last', () => {
    expect(wallShift(1.6)).toBeLessThan(2); expect(wallShift(1.4)).toBeGreaterThan(2);
    expect(roadTime(1)).toBeLessThan(roadTime(2)); expect(roadTime(2)).toBeLessThan(roadTime(0));
  });
});

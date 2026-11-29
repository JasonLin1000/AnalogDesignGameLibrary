import { describe, expect, it } from 'vitest';
import { CAKE_ROUNDS, CAKE_TOL, C_VALUES, E_VALUES, PLUMBER_ROUNDS, PLUMBER_TOL, TOWER_ROUNDS, TOWER_WINDOW, cakeCut, judge, towerFill } from './games';

const volts = Array.from({ length: 25 }, (_, i) => i * 0.5);

describe('mini-game rounds can all be won with the parts on offer', () => {
  it('plumber', () => {
    for (const r of PLUMBER_ROUNDS) {
      const ok = (r.fixV !== undefined ? [r.fixV] : volts).some((v) => (r.fixR !== undefined ? [r.fixR] : E_VALUES).some((R) => judge(v / R, r.I, PLUMBER_TOL) === 'ok'));
      expect(ok, `${r.I}`).toBe(true);
    }
  });
  it('cake', () => {
    for (const want of CAKE_ROUNDS) expect(E_VALUES.some((a) => E_VALUES.some((b) => judge(cakeCut(a, b), want, CAKE_TOL) === 'ok')), `${want}`).toBe(true);
  });
  it('water tower', () => {
    for (const T of TOWER_ROUNDS) {
      const ok = E_VALUES.some((R) => C_VALUES.some((C) => { const f = towerFill(T, R, C); return f >= TOWER_WINDOW[0] && f <= TOWER_WINDOW[1]; }));
      expect(ok, `${T}`).toBe(true);
    }
  });
  it('judge says which way to go', () => {
    expect(judge(1, 1.05, 0.1)).toBe('ok');
    expect(judge(1, 2, 0.1)).toBe('low');
    expect(judge(3, 2, 0.1)).toBe('high');
  });
});

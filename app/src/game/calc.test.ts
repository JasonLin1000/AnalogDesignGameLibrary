import { describe, expect, it } from 'vitest';
import { CALC, LEVEL_CALC, evaluate, solveFor, tryEvaluate } from './calc';
import { EVERY_LEVEL } from '../levels';
import { MISSIONS } from '../levels/missions';

const near = (a: number, b: number) => expect(Math.abs(a - b) / Math.abs(b)).toBeLessThan(1e-6);

describe('calculator expressions', () => {
  it('handles prefixes, pi, precedence and functions', () => {
    near(evaluate('9 / 1m'), 9000);
    near(evaluate('1/(2*pi*1.59k*10n)'), 1 / (2 * Math.PI * 1.59e3 * 10e-9));
    near(evaluate('2 + 3 * 4 ^ 2'), 50);
    near(evaluate('-2^2'), -4);
    near(evaluate('20*log(5.6)'), 20 * Math.log10(5.6));
    near(evaluate('10kΩ × 2.2µ'), 0.022);
    near(evaluate('1meg / 2'), 5e5);
    near(evaluate('2π'), 2 * Math.PI); // "2pi" would read as 2 pico, as in SPICE
    near(evaluate('sqrt(16)'), 4);
  });
  it('rejects bad input without throwing from tryEvaluate', () => {
    expect(() => evaluate('2 +')).toThrow();
    expect(() => evaluate('(1')).toThrow();
    expect(tryEvaluate('hello')).toBeNaN();
    expect(tryEvaluate('')).toBeNaN();
  });
});

describe('fill-in formulas', () => {
  it('solves for any blank', () => {
    near(solveFor(CALC.ohm, { V: 9, I: 1e-3 }, 'R'), 9000);
    near(solveFor(CALC.ohm, { V: 9, R: 9000 }, 'I'), 1e-3);
    near(solveFor(CALC.divider, { Vin: 3.3, R1: 21e3, Vout: 1.2 }, 'R2'), 12e3);
    near(solveFor(CALC.fc, { C: 10e-9, fc: 10e3 }, 'R'), 1591.55);
    near(solveFor(CALC.db, { A: 10 }, 'dB'), 20);
    near(solveFor(CALC.db, { dB: -6 }, 'A'), 0.501187);
    near(solveFor(CALC.parallel, { R1: 2e3, R2: 1e3 }, 'R'), 666.667);
    near(solveFor(CALC.feedback, { Vref: 0.9, R2: 300e3, Vout: 1.2 }, 'R1'), 100e3);
  });
  it('every calc level offers formulas that exist, and every level has a mission', () => {
    for (const [id, list] of Object.entries(LEVEL_CALC)) {
      expect(EVERY_LEVEL.some((l) => l.id === id), id).toBe(true);
      for (const f of list) expect(CALC[f], `${id}:${f}`).toBeDefined();
    }
    for (const l of EVERY_LEVEL) {
      const m = MISSIONS[l.id];
      expect(m, l.id).toBeDefined();
      expect(m.goal['zh-TW'].length && m.goal.en.length, l.id).toBeTruthy();
      if (m.calc) expect(LEVEL_CALC[l.id]?.length, `${l.id} is a calc level`).toBeGreaterThan(0);
    }
  });
});

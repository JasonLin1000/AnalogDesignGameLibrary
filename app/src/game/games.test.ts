import { describe, expect, it } from 'vitest';
import { BLOCK, LINE_ROUNDS, PARK_ROUNDS, R2_VALUES, SYM_ROUNDS, THERMO_ROUNDS, THERMO_TOL, WIRE_WIDTHS, bgSlope, bgVref, parkViolations, symMismatch, wireDelay, wireR, type Block, CC_VALUES, DIFF_VOLTS, POLE_ROUNDS, SEESAW_BIAS, SEESAW_ROUNDS, TUG_ROUNDS, TUG_TOL, csAmp, loop, stepAt, tug, CAKE_ROUNDS, CAKE_TOL, COPIER_ROUNDS, COPIER_TOL, C_VALUES, DOOR_ROUNDS, DOOR_TOL, DOOR_VOLTS, E_VALUES, GATE_ROUNDS, GATE_TOL, GATE_VOLTS, PLUMBER_ROUNDS, PLUMBER_TOL, TOWER_ROUNDS, TOWER_WINDOW, WIDTHS, cakeCut, diodeI, judge, mirrorOut, mosI, towerFill } from './games';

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

describe('batch 2 rounds can be won', () => {
  it('one-way door: reversed never conducts, and every round has a fitting part', () => {
    expect(diodeI(5, 1e3, false)).toBe(0);
    expect(diodeI(0.5, 1e3, true)).toBe(0);
    for (const r of DOOR_ROUNDS) {
      const ok = (r.V !== undefined ? [r.V] : DOOR_VOLTS).some((v) => (r.R !== undefined ? [r.R] : E_VALUES).some((R) => judge(diodeI(v, R, true), r.I, DOOR_TOL) === 'ok'));
      expect(ok, `${r.I}`).toBe(true);
    }
    // the naive answer (ignoring the 0.65 V step) misses round 3
    expect(judge(diodeI(1, 1e3, true), 1e-3, DOOR_TOL)).toBe('low');
  });
  it('sluice gate', () => {
    expect(mosI(0.3, 1).region).toBe('off');
    expect(mosI(1, 0.1).region).toBe('triode');
    expect(mosI(1, 1).region).toBe('sat');
    for (const r of GATE_ROUNDS) {
      const ok = GATE_VOLTS.some((g) => (r.vds !== undefined ? [r.vds] : GATE_VOLTS).some((d) => {
        const m = mosI(g, d);
        if (m.region !== r.kind) return false;
        return r.kind === 'off' || judge(m.i, r.I!, GATE_TOL) === 'ok';
      }));
      expect(ok, r.kind).toBe(true);
    }
  });
  it('copier', () => {
    for (const r of COPIER_ROUNDS) expect(WIDTHS.some((w) => judge(mirrorOut(r.iin, r.w1, w), r.want, COPIER_TOL) === 'ok'), `${r.want}`).toBe(true);
  });
});

describe('batch 3 rounds can be won', () => {
  it('seesaw: winnable, and the biggest resistor clips', () => {
    for (const r of SEESAW_ROUNDS) {
      const ok = (r.vgs !== undefined ? [r.vgs] : SEESAW_BIAS).some((g) => E_VALUES.some((rd) => { const a = csAmp(g, rd, r.vin); return a.gain >= r.gain && !a.clip; }));
      expect(ok, `${r.gain}`).toBe(true);
    }
    expect(csAmp(0.65, 1e5, 0.02).clip).toBe('low');
  });
  it('tug of war', () => {
    expect(tug(1, 1).out).toBe(0);
    expect(tug(0.6, 0.6).starved).toBe(true);
    for (const r of TUG_ROUNDS) {
      const ok = (r.vp !== undefined ? [r.vp] : DIFF_VOLTS).some((vp) => (r.vn !== undefined ? [r.vn] : DIFF_VOLTS).some((vn) => { const t = tug(vp, vn); return !t.starved && Math.abs(t.out - r.flag) <= TUG_TOL; }));
      expect(ok, `${r.flag}`).toBe(true);
    }
  });
  it('balance pole', () => {
    for (const r of POLE_ROUNDS) expect(CC_VALUES.some((c) => { const l = loop(c, r.p2); return l.pm >= r.pm && (r.ugb === undefined || l.ugb >= r.ugb); }), `${r.pm}`).toBe(true);
    // a well-damped loop settles, a poorly damped one overshoots
    expect(stepAt(1e-6, 70, 20e6)).toBeLessThan(1.1);
    expect(Math.max(...Array.from({ length: 200 }, (_, i) => stepAt(i * 2e-9, 20, 20e6)))).toBeGreaterThan(1.3);
  });
});

describe('batch 4 rounds can be won', () => {
  it('hot and cold', () => {
    for (const r of THERMO_ROUNDS) expect(R2_VALUES.some((r2) => Math.abs(bgSlope(r2 / r.r1, r.n)) <= THERMO_TOL), `${r.n}`).toBe(true);
    expect(Math.abs(bgVref(27, 10.6, 8) - 1.22)).toBeLessThan(0.02); // a flat reference sits near 1.2 V
  });
  it('parking lot', () => {
    for (const r of PARK_ROUNDS) {
      const pitch = BLOCK + r.space, blocks: Block[] = [];
      for (let y = 0; y + BLOCK <= r.h; y += pitch) for (let x = 0; x + BLOCK <= r.w; x += pitch) blocks.push({ x, y });
      expect(blocks.length, `${r.w}x${r.h}`).toBeGreaterThanOrEqual(r.count);
      expect(parkViolations(blocks.slice(0, r.count), r.space)).toEqual([]);
    }
    expect(parkViolations([{ x: 0, y: 0 }, { x: 2, y: 0 }], 1)).toEqual([[0, 1]]);
  });
  it('symmetry puzzle', () => {
    for (const r of SYM_ROUNDS) {
      const n = r.cols * r.rows;
      let ok = false;
      for (let m = 0; m < 1 << n; m++) {
        const cells = Array.from({ length: n }, (_, i) => ((m >> i) & 1 ? 'A' : 'B') as 'A' | 'B');
        const d = symMismatch(cells, r.cols, r.gx, r.gy);
        if (d !== null && Math.abs(d) < 1e-9) ok = true;
      }
      expect(ok, `${r.cols}x${r.rows}`).toBe(true);
    }
    expect(symMismatch(['A', 'A', 'B', 'B'], 4, 1, 0)).toBe(-2);
  });
  it('power line', () => {
    for (const r of LINE_ROUNDS) {
      const layers = r.layer ? [r.layer] : (['li1', 'met1'] as const);
      const ok = layers.some((ly) => WIRE_WIDTHS.some((w) => (r.kind === 'drop' ? wireR(ly, r.len, w) * r.i! : wireDelay(ly, r.len, w)) <= r.max));
      expect(ok, r.kind).toBe(true);
    }
    // narrow metal beats wide metal on delay (capacitance), and li1 loses
    expect(wireDelay('met1', 200, 0.14)).toBeLessThan(wireDelay('met1', 200, 16));
    expect(wireDelay('li1', 200, 1)).toBeGreaterThan(55e-12);
  });
});

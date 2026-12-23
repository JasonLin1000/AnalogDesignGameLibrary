import { describe, expect, it } from 'vitest';
import { EVERY_LEVEL } from '../levels';
import { prereqs } from '../levels/unlock';
import { inputLevel } from '../ui/ListenBar';
import { rcStep } from '../ui/Prologue';
import { BLOCKS, CELLS, TRACES, WORLD, blockOf, type Rect } from './floorplan';

const inside = (a: Rect, b: Rect) => a.x >= b.x && a.y >= b.y && a.x + a.w <= b.x + b.w + 1e-6 && a.y + a.h <= b.y + b.h + 1e-6;
const overlap = (a: Rect, b: Rect) => a.x < b.x + b.w - 1e-6 && b.x < a.x + a.w - 1e-6 && a.y < b.y + b.h - 1e-6 && b.y < a.y + a.h - 1e-6;

describe('die floorplan', () => {
  it('gives every level a cell', () => { expect(CELLS.map((c) => c.id)).toEqual(EVERY_LEVEL.map((l) => l.id)); });
  it('keeps cells inside their block and blocks inside the die', () => {
    for (const b of BLOCKS) expect(inside(b, { x: 72, y: 72, w: WORLD.w - 144, h: WORLD.h - 144 }), `block ${b.chapter}`).toBe(true);
    for (const c of CELLS) expect(inside(c, blockOf(c.chapter)!), c.id).toBe(true);
  });
  it('has no overlaps (it would fail DRC)', () => {
    for (const set of [BLOCKS, CELLS] as Rect[][]) set.forEach((a, i) => set.slice(i + 1).forEach((b) => expect(overlap(a, b)).toBe(false)));
  });
  it('wires every prerequisite', () => { expect(TRACES.length).toBe(EVERY_LEVEL.reduce((n, l) => n + prereqs(l).length, 0)); });
});

describe('opening', () => {
  it('charges like an RC circuit: 63 % after one time constant, whatever the frame rate', () => {
    let v = 0;
    for (let i = 0; i < 62; i++) v = rcStep(v, 0.01, true);
    expect(v).toBeCloseTo(1 - Math.exp(-1), 3);
    expect(rcStep(0, 0.62, true)).toBeCloseTo(v, 6);
    expect(rcStep(v, 5, false)).toBeLessThan(0.001);
  });
});

describe('listening level', () => {
  it('never lets the output reach full scale', () => { for (const g of [0.1, 1, 10, 1e4]) expect(inputLevel(g) * g).toBeLessThanOrEqual(0.5 + 1e-9); });
});

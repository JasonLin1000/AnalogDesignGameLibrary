import { describe, expect, it } from 'vitest';
import { findLevel } from '../levels';
import type { Level } from '../levels/types';
import { toCircuit } from './connectivity';
import { lRoute } from './store';
import type { Part, Schematic } from './types';

const R = (x: number, y: number, rot: Part['rot']): Part => ({ id: 'r', kind: 'R', name: 'R1', x, y, rot, mirror: false, params: { value: '1k' } });

describe('wire routing', () => {
  it('goes horizontal first when nothing is in the way', () => {
    expect(lRoute({ parts: [], wires: [] }, { x: 0, y: 0 }, { x: 5, y: 4 })).toEqual([[{ x: 0, y: 0 }, { x: 5, y: 0 }], [{ x: 5, y: 0 }, { x: 5, y: 4 }]]);
  });
  // the first level, done exactly as the coach says, wherever the player drops the resistor
  it('0-0 as taught never shorts the resistor', () => {
    const lv = findLevel('0-0') as Level, top = { x: 10, y: -7 }, gnd = { x: 10, y: 3 };
    for (const x of [14, 16, 18, 20, 5]) for (const y of [-3, -2, 0, 1]) for (const rot of [1, 3] as const) for (const flip of [false, true]) {
      const s: Schematic = structuredClone(lv.start);
      s.parts.push(R(x, y, rot));
      const legs = [{ x: x - 3, y }, { x: x + 3, y }];
      if (flip) legs.reverse();
      for (const [a, b] of [[legs[0], top], [legs[1], gnd]]) lRoute(s, a, b).forEach(([p, q], i) => s.wires.push({ id: `${a.x}${i}`, a: p, b: q }));
      const n = toCircuit(s).circuit.parts.find((p) => p.name === 'R1')!.nets, v = toCircuit(s).circuit.parts.find((p) => p.kind === 'V')!.nets;
      expect([n.p, n.n].sort(), `R at ${x},${y} rot ${rot} flip ${flip}`).toEqual(['0', v.p].sort());
      expect(v.p, `shorted: R at ${x},${y} rot ${rot} flip ${flip}`).not.toBe('0');
    }
  });
});

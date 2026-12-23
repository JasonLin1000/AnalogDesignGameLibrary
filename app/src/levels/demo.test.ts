// "Show me" revealed step by step from an empty canvas must end with exactly the reference circuit.
import { describe, expect, it } from 'vitest';
import { toCircuit } from '../schematic/connectivity';
import type { Circuit, PartKind } from '../schematic/types';
import { demoSolution, demoStep } from './demo';
import { ALL_LEVELS } from './index';

function partition(c: Circuit): string[] {
  const groups = new Map<string, string[]>();
  for (const p of c.parts) for (const [pin, net] of Object.entries(p.nets)) {
    const k = net === '0' ? '0' : `n:${net}`;
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k)!.push(`${p.name.toUpperCase()}.${pin}`);
  }
  return [...groups.entries()].map(([k, v]) => `${k === '0' ? 'GND' : ''}[${v.sort().join(',')}]`).sort();
}

describe('show-me hints', () => {
  for (const level of ALL_LEVELS.filter((l) => demoSolution(l))) {
    it(`${level.id}: revealing every part rebuilds the reference circuit`, () => {
      let sch = structuredClone(level.start);
      const budget = (k: PartKind) => {
        if (k === 'GND') return Infinity;
        const item = level.palette.find((p) => p.kind === k);
        return item ? (item.max ?? Infinity) - sch.parts.filter((p) => p.kind === k && !p.locked).length : 0;
      };
      for (let n = 0; n < 40; n++) {
        const s = demoStep(level, sch, budget);
        expect(s?.kind, `${level.id} step ${n}`).not.toBe('budget');
        if (!s || s.kind !== 'part') break;
        sch = s.sch;
      }
      const { circuit, diagnostics } = toCircuit(sch);
      expect(diagnostics.filter((d) => d.level === 'error')).toEqual([]);
      expect(partition(circuit)).toEqual(partition(demoSolution(level)!.circuit));
    });
  }
});

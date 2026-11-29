// The last hint tier, "show me": place one part of the reference solution on the canvas, already
// connected with net labels. Parts the player has already placed (same kind) are skipped; once every
// part is there, the reference values are given instead.
import { schematicBox } from '../schematic/geometry';
import { PARTS, pinPositions } from '../schematic/parts';
import { nextName } from '../schematic/store';
import type { Part, PartKind, Schematic } from '../schematic/types';
import { circuitToSchematic } from './autoplace';
import type { Level } from './types';

/** Levels where "show me" was used during the current visit (no first-try or speed achievements then). */
export const assisted = new Set<string>();

/** The simplest passing reference solution (fewest stars ≥ 1): what a beginner should aim for. */
export function demoSolution(level: Level) {
  return [...level.solutions].filter((s) => s.stars >= 1).sort((a, b) => a.stars - b.stars)[0];
}

export type DemoStep =
  | { kind: 'part'; sch: Schematic; name: string; partKind: PartKind }
  | { kind: 'values'; lines: string[] }
  | { kind: 'budget'; partKind: PartKind };

/** One "show me" step for the current schematic. `remaining` is the editor's part budget. */
export function demoStep(level: Level, sch: Schematic, remaining: (k: PartKind) => number): DemoStep | null {
  const sol = demoSolution(level);
  if (!sol) return null;
  const full = circuitToSchematic(sol.circuit, level.start);
  const solParts = full.parts.filter((p) => /^sol\d+$/.test(p.id));
  const mine = sch.parts.filter((p) => !p.locked);
  const seen = new Map<PartKind, number>();
  for (const sp of solParts) {
    const rank = (seen.get(sp.kind) ?? 0) + 1;
    seen.set(sp.kind, rank);
    if (mine.filter((p) => p.kind === sp.kind).length >= rank) continue; // the player has this one
    if (remaining(sp.kind) <= 0) return { kind: 'budget', partKind: sp.kind };
    const i = Number(sp.id.slice(3));
    const out = structuredClone(sch);
    const box = schematicBox(out) ?? { x0: 0, y0: 0, x1: 0, y1: 0 };
    const name = out.parts.some((p) => p.name.toUpperCase() === sp.name.toUpperCase()) ? nextName(out, sp.kind) : sp.name;
    const stamp = Date.now().toString(36);
    const part: Part = { ...structuredClone(sp), id: `demo${stamp}${i}`, name, x: Math.round(box.x1) + 12, y: Math.round(box.y0) + 4 };
    const dx = part.x - sp.x, dy = part.y - sp.y;
    out.parts.push(part);
    for (const l of full.labels) {
      if (!new RegExp(`^sl${i}\\D`).test(l.id)) continue;
      out.labels.push({ id: `dl${stamp}${l.id}`, name: l.name, x: l.x + dx, y: l.y + dy });
    }
    // the starting parts may connect through unlabelled wires: give their pins the solution's labels too
    for (const l of full.labels) {
      if (!l.id.startsWith('st')) continue;
      if (out.labels.some((m) => m.x === l.x && m.y === l.y) || !out.parts.some((p) => pinPositions(p).some((q) => q.pt.x === l.x && q.pt.y === l.y))) continue;
      out.labels.push({ id: `dl${stamp}${l.id}`, name: l.name, x: l.x, y: l.y });
    }
    return { kind: 'part', sch: out, name, partKind: sp.kind };
  }
  // everything is placed: give the reference values
  const lines = solParts.map((p) => {
    const v = PARTS[p.kind].valueText(p.params);
    return v ? `${p.name}: ${v}` : '';
  }).filter(Boolean);
  return { kind: 'values', lines };
}

/** The reference answer, for the last hint tier: the whole schematic and each part's value. */
export function answerOf(level: Level): { sch: Schematic; lines: string[] } | null {
  const sol = demoSolution(level);
  if (!sol) return null;
  const sch = circuitToSchematic(sol.circuit, level.start);
  const lines = sch.parts.filter((p) => /^sol\d+$/.test(p.id)).map((p) => {
    const v = PARTS[p.kind].valueText(p.params);
    return v ? `${p.name}: ${v}` : '';
  }).filter(Boolean);
  return { sch, lines };
}

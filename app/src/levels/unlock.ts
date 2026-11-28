// The skill tree: which levels must be passed before a level opens.
// A level not listed here requires the previous level of its chapter (the first level of a chapter,
// the last level of the previous chapter). Every prerequisite points to an earlier chapter or an
// earlier level of the same chapter, so progress made under the old linear order stays open.
import { CHAPTERS, findLevel } from '.';
import type { AnyLevel } from './types';

export const REQUIRES: Record<string, string[]> = {
  // after Ohm's law: LED, series/parallel, and from there the filters or the semiconductors
  '0-2': ['0-1'],
  '0-3': ['0-1'],
  '1-1': ['0-3'],
  '1-2': ['0-3'],
  '1-3': ['1-2'],
  '1-4': ['1-1', '1-3'],
  '2-1': ['0-2'], // an LED is a diode
  '3-1': ['2-3'],
  '3-2': ['2-3', '1-1'],
  '4-1': ['3-1', '3-2'],
  '4-3': ['4-1'],
  '5-1a': ['4-2', '1-3'], // an op-amp needs the OTA and frequency response
  '5-2': ['4-2'],
  '6-1a': ['5-1', '2-1'],
  '6-2a': ['5-1'],
  '7-0': ['2-2'], // layout opens as soon as you know a transistor
  '8-1': ['7-3', '4-1'],
  '9-1': ['7-3', '1-2'],
  '10-1': ['6-2', '8-2', '9-2'],
};

/** The levels that must be passed (or whose chapter must be complete) before `level` opens. */
export function prereqs(level: AnyLevel): AnyLevel[] {
  const ids = REQUIRES[level.id];
  if (ids) return ids.map((id) => findLevel(id)).filter((l): l is AnyLevel => !!l);
  const ci = CHAPTERS.findIndex((c) => c.id === level.chapter);
  if (ci < 0) return [];
  const ch = CHAPTERS[ci];
  const i = ch.levels.findIndex((l) => l.id === level.id);
  if (i > 0) return [ch.levels[i - 1]];
  const prev = CHAPTERS[ci - 1];
  return prev ? [prev.levels[prev.levels.length - 1]] : [];
}

/** Depth in the tree (0 = no prerequisites): the column of the skill-tree view. */
export function depths(): Map<string, number> {
  const d = new Map<string, number>();
  const walk = (l: AnyLevel): number => {
    const k = d.get(l.id);
    if (k !== undefined) return k;
    const v = prereqs(l).reduce((m, p) => Math.max(m, walk(p) + 1), 0);
    d.set(l.id, v);
    return v;
  };
  for (const c of CHAPTERS) for (const l of c.levels) walk(l);
  return d;
}

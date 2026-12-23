// The parts library: every circuit the player passes is kept, so later levels and the whole-chip test
// can use the player's own designs instead of reference values.
import { create } from 'zustand';
import { ALL_LEVELS } from '../levels';
import { scoreLevel, type LevelScore } from '../levels/evaluate';
import { FORKS } from '../levels/forks';
import type { Level } from '../levels/types';
import { toCircuit } from '../schematic/connectivity';
import type { Circuit, LogicalPart, Schematic } from '../schematic/types';
import { simulate } from '../sim/client';
import { passed, useProgress } from './progress';
import { executeRuns, planRuns, toRunSet, type Simulator } from './runs';

export interface Block {
  parts: LogicalPart[]; stars: number; values: Record<string, number>;
  /** The whole circuit with its test bench, kept for levels that become a fork (levels/forks.ts). */
  circuit?: Circuit;
}

const KEY = 'adg.blocks.v1';
const load = (): Record<string, Block> => { try { return JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {}; } catch { return {}; } };

/** The parts the player added (everything that is not a locked part of the test bench). */
export function playerParts(sch: Schematic): LogicalPart[] {
  const locked = new Set(sch.parts.filter((p) => p.locked).map((p) => p.name));
  return toCircuit(sch).circuit.parts.filter((p) => !locked.has(p.name));
}
const valuesOf = (s: LevelScore) => Object.fromEntries(s.main.filter((r) => Number.isFinite(r.value)).map((r) => [r.spec.id, r.value]));

export const useLibrary = create<{ blocks: Record<string, Block>; put: (id: string, b: Block) => void }>((set, get) => ({
  blocks: load(),
  // a later pass replaces the design unless it earned fewer stars
  put: (id, b) => {
    if ((get().blocks[id]?.stars ?? 0) > b.stars) return;
    const blocks = { ...get().blocks, [id]: b };
    set({ blocks });
    try { localStorage.setItem(KEY, JSON.stringify(blocks)); } catch { /* ignore */ }
  },
}));

export function keepDesign(level: Level, sch: Schematic, score: LevelScore) {
  if (score.stars > 0) useLibrary.getState().put(level.id, { parts: playerParts(sch), stars: score.stars, values: valuesOf(score), ...(FORKS[level.id] ? { circuit: toCircuit(sch).circuit } : {}) });
}

/** Simulate a schematic at nominal conditions and return it as a block if it passes the level. */
export async function verify(level: Level, sch: Schematic, sim: Simulator): Promise<Block | null> {
  const { circuit, diagnostics } = toCircuit(sch);
  if (diagnostics.some((d) => d.level === 'error')) return null;
  const parts = playerParts(sch);
  const set = toRunSet(await executeRuns(circuit, level.analyses, planRuns(undefined, level.corner), parts.map((p) => p.name), sim));
  if (!set) return null;
  const score = scoreLevel(level, set);
  return score.stars > 0 ? { parts, stars: score.stars, values: valuesOf(score), ...(FORKS[level.id] ? { circuit } : {}) } : null;
}

/** Players from before the library existed: re-check the drafts of levels they have passed and keep the good ones. */
export async function backfill(ids?: string[]) {
  const stars = useProgress.getState().stars;
  await Promise.all(ALL_LEVELS.filter((l) => (!ids || ids.includes(l.id)) && passed(stars, l.id) && (!useLibrary.getState().blocks[l.id] || (!!FORKS[l.id] && !useLibrary.getState().blocks[l.id].circuit))).map(async (l) => {
    try {
      const raw = localStorage.getItem(`adg.draft.${l.id}`);
      const b = raw ? await verify(l, JSON.parse(raw), simulate) : null;
      if (b) useLibrary.getState().put(l.id, b);
    } catch { /* an unreadable draft is simply not added */ }
  }));
}

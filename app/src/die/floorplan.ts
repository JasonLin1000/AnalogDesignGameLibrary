// The game as one chip: every chapter is a block on the die, every level a cell inside its block.
// Units are "world" units; the renderer, the labels and the share picture all use this one plan.
import { CHAPTERS } from '../levels';
import { prereqs } from '../levels/unlock';

export interface Rect { x: number; y: number; w: number; h: number }
export interface Block extends Rect { chapter: number }
export interface Cell extends Rect { id: string; chapter: number; index: number }
export interface Trace { from: string; to: string; pts: [number, number][] }

export const WORLD = { w: 1600, h: 1000 };
/** Height of the strip at the top of a block that carries the chapter name. */
export const HEADER = 34;
const PAD = 12, GAP = 12;

const PLAN: Record<number, Rect & { cols: number }> = {
  0: { x: 90, y: 90, w: 300, h: 250, cols: 2 },
  1: { x: 90, y: 370, w: 300, h: 260, cols: 2 },
  2: { x: 420, y: 90, w: 300, h: 250, cols: 2 },
  3: { x: 420, y: 370, w: 300, h: 260, cols: 2 },
  4: { x: 750, y: 370, w: 330, h: 260, cols: 2 },
  5: { x: 750, y: 90, w: 330, h: 250, cols: 2 },
  6: { x: 1110, y: 90, w: 400, h: 380, cols: 2 },
  7: { x: 90, y: 660, w: 430, h: 250, cols: 2 },
  8: { x: 550, y: 660, w: 290, h: 250, cols: 2 },
  9: { x: 870, y: 660, w: 270, h: 250, cols: 1 },
  10: { x: 1170, y: 500, w: 340, h: 410, cols: 1 },
};

export const BLOCKS: Block[] = CHAPTERS.filter((c) => PLAN[c.id]).map((c) => {
  const { x, y, w, h } = PLAN[c.id];
  return { chapter: c.id, x, y, w, h };
});

export const CELLS: Cell[] = CHAPTERS.flatMap((c) => {
  const p = PLAN[c.id];
  if (!p) return [];
  const n = c.levels.length, rows = Math.ceil(n / p.cols);
  const h = (p.h - HEADER - PAD - GAP * (rows - 1)) / rows;
  return c.levels.map((l, i) => {
    const row = Math.floor(i / p.cols);
    // a short last row stretches to fill the block
    const inRow = row === rows - 1 ? n - row * p.cols : p.cols;
    const w = (p.w - PAD * 2 - GAP * (inRow - 1)) / inRow;
    return { id: l.id, chapter: c.id, index: i, x: p.x + PAD + (i % p.cols) * (w + GAP), y: p.y + HEADER + row * (h + GAP), w, h };
  });
});

const byId = new Map(CELLS.map((c) => [c.id, c]));
export const cellOf = (id: string): Cell | undefined => byId.get(id);
export const blockOf = (chapter: number): Block | undefined => BLOCKS.find((b) => b.chapter === chapter);
export const center = (r: Rect): [number, number] => [r.x + r.w / 2, r.y + r.h / 2];

/** The way sound takes across the chip (sim/chip.ts CHAIN): microphone pad on the left, earphone pad on the right. */
export const SOUND_PATH: [number, number][] = (() => {
  const at = (id: string) => center(byId.get(id)!);
  const vf = at('1-4'), pre = at('3-2'), amp = at('5-1'), nf = at('1-3'), drv = at('3-3');
  return [[31, vf[1] + 14], [vf[0], vf[1] + 14], [vf[0], vf[1] - 14], [405, vf[1] - 14], [405, pre[1]], [735, pre[1]], [735, amp[1]], [amp[0], amp[1]], [amp[0], 355], [81, 355], [81, nf[1] - 22], [nf[0], nf[1] - 22], [nf[0], 645], [drv[0], 645], [drv[0], drv[1] + 10], [735, drv[1] + 10], [735, 645], [1155, 645], [1155, 485], [WORLD.w - 31, 485]];
})();

/** Top-metal traces from each prerequisite to the level it opens: out of the cell, along a channel, into the next. */
export const TRACES: Trace[] = CHAPTERS.flatMap((c) => c.levels).flatMap((l, k) => {
  const b = byId.get(l.id);
  if (!b) return [];
  return prereqs(l).flatMap((q, j) => {
    const a = byId.get(q.id);
    if (!a) return [];
    // fan traces out so parallel ones do not cover each other
    const off = ((k * 7 + j * 3) % 5 - 2) * 5;
    const ay = a.y + a.h / 2 + off, by = b.y + b.h / 2 - off;
    const right = b.x >= a.x + a.w - 1, left = b.x + b.w <= a.x + 1;
    if (!right && !left) { // stacked: straight down (or up) through the overlap
      const x = (Math.max(a.x, b.x) + Math.min(a.x + a.w, b.x + b.w)) / 2 + off;
      return [{ from: q.id, to: l.id, pts: b.y > a.y ? [[x, a.y + a.h - 8], [x, b.y + 8]] : [[x, a.y + 8], [x, b.y + b.h - 8]] } as Trace];
    }
    const block = blockOf(b.chapter)!;
    const same = a.chapter === b.chapter;
    const mx = same ? (right ? b.x - GAP / 2 : b.x + b.w + GAP / 2) : right ? block.x - 15 + off * 0.8 : block.x + block.w + 15 + off * 0.8;
    return [{ from: q.id, to: l.id, pts: [[right ? a.x + a.w - 8 : a.x + 8, ay], [mx, ay], [mx, by], [right ? b.x + 8 : b.x + b.w - 8, by]] } as Trace];
  });
});

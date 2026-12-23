// Paints the die once into two canvases: colour (as under a microscope) and a data map
// (red = surface height, green = powered, blue = oxide thickness) that the shader turns into light.
// What each block looks like follows its chapter: serpentine resistors, matched pairs, a pnp array…
import { BLOCKS, CELLS, HEADER, TRACES, WORLD, type Cell, type Rect } from './floorplan';

export const SCALE = 2;
type Layer = 'sub' | 'field' | 'nwell' | 'diff' | 'poly' | 'res' | 'cap' | 'm1' | 'm2' | 'pad';
const LAYERS: Record<Layer, { rgb: string; h: number }> = {
  sub: { rgb: '16,44,50', h: 28 }, field: { rgb: '26,72,74', h: 44 }, nwell: { rgb: '92,88,56', h: 56 },
  diff: { rgb: '44,132,108', h: 72 }, poly: { rgb: '206,92,86', h: 112 }, res: { rgb: '222,132,92', h: 118 },
  cap: { rgb: '168,100,146', h: 160 }, m1: { rgb: '120,172,188', h: 150 }, m2: { rgb: '232,182,98', h: 205 }, pad: { rgb: '244,216,160', h: 220 },
};

export interface DieArt { color: HTMLCanvasElement; base: HTMLCanvasElement }

function rng(seed: string) {
  let s = 2166136261;
  for (const ch of seed) s = Math.imul(s ^ ch.charCodeAt(0), 16777619);
  return () => { s = Math.imul(s ^ (s >>> 15), 2246822507); s = Math.imul(s ^ (s >>> 13), 3266489909); s ^= s >>> 16; return (s >>> 0) / 4294967296; };
}

class Pen {
  constructor(private c: CanvasRenderingContext2D, private d: CanvasRenderingContext2D) {}
  rect(l: Layer, x: number, y: number, w: number, h: number, a = 1) {
    this.c.fillStyle = `rgba(${LAYERS[l].rgb},${a})`; this.c.fillRect(x, y, w, h);
    this.d.fillStyle = `rgba(${LAYERS[l].h},0,0,${a})`; this.d.fillRect(x, y, w, h);
  }
  ring(l: Layer, r: Rect, t: number) {
    this.rect(l, r.x, r.y, r.w, t); this.rect(l, r.x, r.y + r.h - t, r.w, t);
    this.rect(l, r.x, r.y, t, r.h); this.rect(l, r.x + r.w - t, r.y, t, r.h);
  }
  path(l: Layer, pts: [number, number][], w: number) {
    for (const [g, s] of [[this.c, `rgb(${LAYERS[l].rgb})`], [this.d, `rgb(${LAYERS[l].h},0,0)`]] as const) {
      g.strokeStyle = s; g.lineWidth = w; g.lineJoin = 'miter'; g.lineCap = 'square';
      g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
    }
  }
  disc(l: Layer, x: number, y: number, r: number) {
    for (const [g, s] of [[this.c, `rgb(${LAYERS[l].rgb})`], [this.d, `rgb(${LAYERS[l].h},0,0)`]] as const) { g.fillStyle = s; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  }
}

const inset = (r: Rect, d: number): Rect => ({ x: r.x + d, y: r.y + d, w: r.w - 2 * d, h: r.h - 2 * d });
const part = (r: Rect, x0: number, y0: number, x1: number, y1: number): Rect => ({ x: r.x + r.w * x0, y: r.y + r.h * y0, w: r.w * (x1 - x0), h: r.h * (y1 - y0) });

/** A multi-finger transistor: diffusion crossed by gates, with metal straps between them. */
function mos(p: Pen, r: Rect, pitch = 9, well = false) {
  if (well) p.rect('nwell', r.x - 5, r.y - 5, r.w + 10, r.h + 10);
  p.rect('diff', r.x, r.y + r.h * 0.12, r.w, r.h * 0.76);
  const n = Math.max(1, Math.floor((r.w - pitch / 2) / pitch)), x0 = r.x + (r.w - (n - 1) * pitch) / 2;
  for (let i = 0; i < n; i++) p.rect('poly', x0 + i * pitch - 1.5, r.y, 3, r.h);
  for (let i = 0; i <= n; i++) p.rect('m1', x0 + (i - 0.5) * pitch - 1.4, r.y + r.h * 0.2, 2.8, r.h * 0.6);
  p.rect('poly', r.x, r.y, r.w, 3);
}
function serpentine(p: Pen, r: Rect, w = 4, pitch = 9) {
  const n = Math.max(2, Math.floor(r.w / pitch)), pts: [number, number][] = [];
  for (let i = 0; i < n; i++) { const x = r.x + pitch / 2 + i * pitch; pts.push(i % 2 ? [x, r.y + r.h - 3] : [x, r.y + 3], i % 2 ? [x, r.y + 3] : [x, r.y + r.h - 3]); }
  p.path('res', pts, w);
}
function plate(p: Pen, r: Rect) {
  p.rect('m1', r.x, r.y, r.w, r.h); p.rect('cap', r.x + 4, r.y + 4, r.w - 8, r.h - 8);
  for (let x = r.x + 10; x < r.x + r.w - 8; x += 9) for (let y = r.y + 10; y < r.y + r.h - 8; y += 9) p.rect('m2', x - 1, y - 1, 2, 2);
}
function grid(r: Rect, nx: number, ny: number, gap: number, f: (q: Rect, i: number, j: number) => void) {
  const w = (r.w - gap * (nx - 1)) / nx, h = (r.h - gap * (ny - 1)) / ny;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) f({ x: r.x + i * (w + gap), y: r.y + j * (h + gap), w, h }, i, j);
}

const DRAW: Record<number, (p: Pen, r: Rect, c: Cell, rand: () => number) => void> = {
  // pads, a wide strap and one resistor: the simplest circuit there is
  0: (p, r, c) => {
    p.rect('pad', r.x + 4, r.y + 6, r.h * 0.42, r.h * 0.42); p.rect('m2', r.x + 4 + r.h * 0.42, r.y + 6 + r.h * 0.15, r.w * 0.3, r.h * 0.12);
    serpentine(p, part(r, 0.48, 0.08, 0.96, 0.62), 5, 11 - c.index);
    for (let i = 0; i <= c.index; i++) p.rect('m1', r.x + 6, r.y + r.h * (0.66 + i * 0.085), r.w - 12, 3);
  },
  1: (p, r, c) => {
    const flip = c.index % 2;
    serpentine(p, part(r, flip ? 0.52 : 0.03, 0.06, flip ? 0.97 : 0.48, 0.94), 3.4, 8);
    grid(part(r, flip ? 0.03 : 0.54, 0.06, flip ? 0.46 : 0.97, 0.94), c.index > 1 ? 2 : 1, c.index > 0 ? 2 : 1, 6, (q) => plate(p, q));
  },
  2: (p, r, c) => grid(inset(r, 5), 3 + (c.index % 2), 2, 10, (q, i, j) => mos(p, q, 11, (i + j) % 3 === 0)),
  3: (p, r, c) => {
    serpentine(p, part(r, 0.04, 0.05, 0.96, 0.36), 3, 7);
    if (c.index === 0) grid(part(r, 0.06, 0.46, 0.94, 0.95), 2, 1, 14, (q) => mos(p, q, 8));
    else mos(p, part(r, 0.08, 0.46, 0.92, 0.95), 8 + c.index * 2, c.index === 2);
  },
  // everything mirrored about the centre line
  4: (p, r) => {
    for (const [a, b] of [[0.05, 0.45], [0.55, 0.95]]) { mos(p, part(r, a, 0.5, b, 0.95), 7); mos(p, part(r, a, 0.08, b, 0.36), 9, true); }
    p.rect('m2', r.x + r.w / 2 - 2, r.y + 4, 4, r.h - 8);
  },
  5: (p, r, c) => {
    plate(p, part(r, 0.5, 0.06, 0.97, c.index === 1 ? 0.94 : 0.6));
    mos(p, part(r, 0.04, 0.08, 0.44, 0.44), 7, true); mos(p, part(r, 0.04, 0.56, 0.44, 0.94), 7);
    if (c.index !== 1) mos(p, part(r, 0.52, 0.7, 0.96, 0.94), 6);
  },
  // the bandgap's 8:1 pnp array, or the LDO's huge pass device
  6: (p, r, c) => {
    if (c.id.startsWith('6-1')) {
      grid(part(r, 0.03, 0.05, 0.56, 0.95), 3, 3, 5, (q, i, j) => { p.rect('nwell', q.x, q.y, q.w, q.h); p.ring('m1', q, 2.4); p.rect(i === 1 && j === 1 ? 'm2' : 'diff', q.x + q.w * 0.3, q.y + q.h * 0.28, q.w * 0.4, q.h * 0.44); });
      serpentine(p, part(r, 0.62, 0.05, 0.97, 0.95), 3, 7);
    } else {
      grid(part(r, 0.03, 0.06, 0.97, 0.78), 1, 2, 8, (q) => mos(p, q, 5.5, true));
      p.rect('m2', r.x + 5, r.y + r.h * 0.84, r.w - 10, r.h * 0.11);
    }
  },
  // rows of standard cells between their power rails
  7: (p, r, _c, rand) => {
    const rows = 4, h = r.h / rows;
    for (let j = 0; j < rows; j++) {
      const y = r.y + j * h;
      p.rect('nwell', r.x, y + 3, r.w, h * 0.42); p.rect('m1', r.x, y, r.w, 3);
      for (let x = r.x + 6; x < r.x + r.w - 10;) {
        const w = 6 + rand() * 16;
        p.rect('diff', x, y + h * 0.2, w, h * 0.2); p.rect('diff', x, y + h * 0.66, w, h * 0.2);
        for (let g = x + 3; g < x + w - 1; g += 6) p.rect('poly', g, y + 5, 2.2, h - 7);
        if (rand() > 0.4) p.rect('m1', x + 1, y + h * 0.5, w - 2, 2.4);
        x += w + 5;
      }
    }
  },
  // A B B A / B A A B inside a ring of dummies
  8: (p, r) => {
    p.ring('m1', inset(r, 3), 3);
    grid(inset(r, 13), 4, 4, 5, (q, i, j) => { const a = ((i === 0 || i === 3) ? 0 : 1) ^ (j % 2); p.rect(a ? 'diff' : 'nwell', q.x, q.y, q.w, q.h); for (let k = 0; k < 3; k++) p.rect(a ? 'poly' : 'm1', q.x + q.w * (0.2 + k * 0.27), q.y - 1, 2.6, q.h + 2); });
  },
  // long buses turning a corner
  9: (p, r) => {
    for (let i = 0; i < 9; i++) {
      const d = i * 7;
      p.path(i % 3 ? 'm1' : 'm2', [[r.x + 6, r.y + 7 + d * (r.h - 14) / 62], [r.x + r.w * 0.36 + d, r.y + 7 + d * (r.h - 14) / 62], [r.x + r.w * 0.36 + d, r.y + r.h - 6 - (56 - d) * 0.5], [r.x + r.w - 6, r.y + r.h - 6 - (56 - d) * 0.5]], i % 3 ? 2.4 : 4);
    }
  },
  // chip art: engineers really do hide drawings on their silicon. Ours is Ohm.
  10: (p, r) => {
    p.ring('m2', inset(r, 4), 5); p.ring('m1', inset(r, 13), 3);
    for (let i = 0; i < 11; i++) for (const y of [r.y + 24, r.y + r.h - 40]) p.rect('pad', r.x + 26 + i * (r.w - 66) / 10, y, 15, 15);
    const cx = r.x + r.w / 2, cy = r.y + r.h / 2 + 6, w = 118, h = 124;
    p.rect('m2', cx - 2.5, cy - h / 2 - 28, 5, 30); p.disc('pad', cx, cy - h / 2 - 32, 9);
    p.rect('m2', cx - w / 2 - 13, cy - 18, 14, 36); p.rect('m2', cx + w / 2 - 1, cy - 18, 14, 36);
    p.rect('cap', cx - w / 2, cy - h / 2, w, h); p.ring('m2', { x: cx - w / 2, y: cy - h / 2, w, h }, 5);
    p.disc('pad', cx - 25, cy - 14, 12); p.disc('pad', cx + 25, cy - 14, 12); p.disc('sub', cx - 23, cy - 12, 5); p.disc('sub', cx + 27, cy - 12, 5);
    p.path('pad', [[cx - 28, cy + 22], [cx - 16, cy + 33], [cx + 16, cy + 33], [cx + 28, cy + 22]], 5);
  },
};

let art: DieArt | null = null;
const canvas = () => { const c = document.createElement('canvas'); c.width = WORLD.w * SCALE; c.height = WORLD.h * SCALE; return c; };

export function dieArt(): DieArt {
  if (art) return art;
  const color = canvas(), base = canvas();
  const c = color.getContext('2d')!, d = base.getContext('2d')!;
  c.scale(SCALE, SCALE); d.scale(SCALE, SCALE);
  const p = new Pen(c, d), rand = rng('die');
  p.rect('sub', 0, 0, WORLD.w, WORLD.h);
  // dummy fill keeps the metal density even: small squares wherever nothing else is
  for (let x = 74; x < WORLD.w - 74; x += 9) for (let y = 74; y < WORLD.h - 74; y += 9) p.rect('field', x, y, 5, 5, 0.75);
  // pad ring and power rings
  const pad = (x: number, y: number) => { p.rect('m1', x - 3, y - 3, 40, 40); p.rect('pad', x, y, 34, 34); };
  for (let i = 0; i < 25; i++) { const x = 66 + i * (WORLD.w - 166) / 24; pad(x, 14); pad(x, WORLD.h - 48); }
  for (let i = 0; i < 14; i++) { const y = 74 + i * (WORLD.h - 182) / 13; pad(14, y); pad(WORLD.w - 48, y); }
  p.ring('m2', { x: 58, y: 58, w: WORLD.w - 116, h: WORLD.h - 116 }, 6); p.ring('m1', { x: 68, y: 68, w: WORLD.w - 136, h: WORLD.h - 136 }, 4);
  for (const b of BLOCKS) {
    p.rect('sub', b.x - 5, b.y - 5, b.w + 10, b.h + 10); p.rect('field', b.x, b.y, b.w, b.h); p.ring('m1', b, 3);
    p.rect('sub', b.x + 3, b.y + 3, b.w - 6, HEADER - 9);
  }
  for (const cell of CELLS) {
    p.rect('sub', cell.x, cell.y, cell.w, cell.h);
    for (const g of [c, d]) { g.save(); g.beginPath(); g.rect(cell.x, cell.y, cell.w, cell.h); g.clip(); }
    DRAW[cell.chapter]?.(p, inset(cell, 7), cell, rng(cell.id));
    c.restore(); d.restore();
    p.ring('m1', cell, 1.6);
  }
  for (const t of TRACES) { p.path('sub', t.pts, 8); p.path('m2', t.pts, 4.6); for (const e of [t.pts[0], t.pts[t.pts.length - 1]]) p.rect('pad', e[0] - 5, e[1] - 5, 10, 10); }
  // fine grain, so nothing looks like flat vector art up close
  c.globalAlpha = 0.05;
  for (let i = 0; i < 26000; i++) { c.fillStyle = rand() > 0.5 ? '#fff' : '#000'; c.fillRect(rand() * WORLD.w, rand() * WORLD.h, 1.2, 1.2); }
  c.globalAlpha = 1;
  // oxide thickness: each block grew a slightly different film, which is what tints it
  d.globalCompositeOperation = 'lighter';
  const tint = d.createLinearGradient(0, 0, WORLD.w, WORLD.h);
  tint.addColorStop(0, 'rgb(0,0,30)'); tint.addColorStop(0.5, 'rgb(0,0,110)'); tint.addColorStop(1, 'rgb(0,0,60)');
  d.fillStyle = tint; d.fillRect(0, 0, WORLD.w, WORLD.h);
  for (const b of BLOCKS) { d.fillStyle = `rgb(0,0,${Math.round(rand() * 110)})`; d.fillRect(b.x, b.y, b.w, b.h); }
  d.globalCompositeOperation = 'source-over';
  art = { color, base };
  return art;
}

/** The data map with the powered cells and traces added in the green channel: full = on, half = on once the
 *  wave of power reaches it (everything in `wave`). */
export function powerMap(lit: ReadonlySet<string>, wave: ReadonlySet<string>, off: ReadonlySet<string> = new Set()): HTMLCanvasElement {
  const out = canvas(), g = out.getContext('2d')!;
  g.drawImage(dieArt().base, 0, 0);
  g.scale(SCALE, SCALE);
  g.globalCompositeOperation = 'lighten'; // per-channel max: a half-lit trace over a half-lit cell stays half
  g.lineWidth = 6;
  const paint = (half: boolean) => { g.fillStyle = g.strokeStyle = half ? 'rgb(0,128,0)' : 'rgb(0,255,0)'; };
  const on = (id: string) => lit.has(id);
  for (const b of BLOCKS) {
    const cells = CELLS.filter((c) => c.chapter === b.chapter), live = cells.filter((c) => on(c.id));
    if (!live.length) continue;
    // the block's own area, then its powered cells
    paint(live.every((c) => wave.has(c.id)));
    g.beginPath(); g.rect(b.x - 5, b.y - 5, b.w + 10, b.h + 10); for (const c of cells) g.rect(c.x, c.y, c.w, c.h); g.fill('evenodd');
    for (const c of live) { paint(wave.has(c.id)); g.fillRect(c.x, c.y, c.w, c.h); }
  }
  for (const t of TRACES) if (on(t.from) && !off.has(`${t.from}>${t.to}`)) { paint(wave.has(t.from)); g.beginPath(); t.pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); }
  paint([...lit].every((id) => wave.has(id)));
  if (lit.size) { g.fillRect(0, 0, 72, WORLD.h); g.fillRect(72, 0, WORLD.w - 72, 72); g.fillRect(WORLD.w - 72, 72, 72, WORLD.h - 72); g.fillRect(72, WORLD.h - 72, WORLD.w - 144, 72); }
  return out;
}

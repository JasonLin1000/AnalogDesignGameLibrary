// Editor state: schematic document, history, tools, selection, viewport.
import { create } from 'zustand';
import { sfx } from '../game/sfx';
const sfxPlace = () => sfx.place();
import type { PaletteItem } from '../levels/types';
import { onSegment } from './connectivity';
import { PARTS, defaultParams, nextRot, pinPositions } from './parts';
import type { Label, Part, PartKind, Pt, Rot, Schematic, Wire } from './types';
import { emptySchematic } from './types';

export type Tool =
  | { kind: 'select' }
  | { kind: 'wire'; from?: Pt }
  | { kind: 'place'; partKind: PartKind; rot: Rot; mirror: boolean; params: Record<string, string>; lockedParams?: string[] }
  | { kind: 'label'; name: string }
  | { kind: 'probe' };

export interface View { x: number; y: number; zoom: number }

interface EditorState {
  sch: Schematic;
  version: number;              // bumps on every document change
  docId: number;                // bumps when a new document is loaded
  past: Schematic[];
  future: Schematic[];
  selection: string[];
  tool: Tool;
  view: View;
  cursor: Pt | null;
  palette: PaletteItem[] | null; // null = sandbox (everything allowed)
  editing: string | null;        // part id whose property dialog is open
  askLabel: boolean;             // label-name prompt open
  canPaste: boolean;             // something has been copied

  load: (sch: Schematic, palette: PaletteItem[] | null) => void;
  commit: (fn: (s: Schematic) => void) => void;
  undo: () => void;
  redo: () => void;
  setTool: (t: Tool) => void;
  setSelection: (ids: string[]) => void;
  setView: (v: View) => void;
  setCursor: (p: Pt | null) => void;
  setEditing: (id: string | null) => void;
  setAskLabel: (b: boolean) => void;

  remaining: (kind: PartKind) => number;
  placePart: (at: Pt) => void;
  addWirePath: (a: Pt, b: Pt) => void;
  addLabel: (at: Pt, name: string) => void;
  deleteSelection: () => void;
  rotateSelection: () => void;
  mirrorSelection: () => void;
  moveSelection: (dx: number, dy: number) => void;
  selectAll: () => void;
  copySelection: () => boolean;
  cutSelection: () => void;
  /** Paste the clipboard with its top-left corner at `at` (default: next to where it was copied). */
  paste: (at?: Pt) => number;
  duplicateSelection: () => void;
  updatePart: (id: string, name: string, params: Record<string, string>) => void;
}

let uid = 0;
/** Copied items, shared across levels and the sandbox; `pastes` offsets repeated keyboard pastes. */
let clipboard: { sch: Schematic; pastes: number } | null = null;
const newId = (p: string) => `${p}${Date.now().toString(36)}${(uid++).toString(36)}`;
const clone = (s: Schematic): Schematic => structuredClone(s);
const HISTORY = 100;

export function nextName(sch: Schematic, kind: PartKind): string {
  const prefix = PARTS[kind].prefix;
  const used = new Set(sch.parts.map((p) => p.name.toUpperCase()));
  for (let i = 1; ; i++) if (!used.has(`${prefix}${i}`.toUpperCase())) return `${prefix}${i}`;
}

/** Manhattan route with as few bends as it can, horizontal first. A plain L is kept unless it would run over other pins
 *  or wires, which would connect them: then the other L, or a short way round, so a wire never shorts something out
 *  just because of where it turned. */
export function lRoute(sch: Pick<Schematic, 'parts' | 'wires'>, a: Pt, b: Pt): [Pt, Pt][] {
  const same = (p: Pt, q: Pt) => p.x === q.x && p.y === q.y;
  const others = [...sch.parts.flatMap((p) => pinPositions(p).map((x) => x.pt)), ...sch.wires.flatMap((x) => [x.a, x.b])].filter((p) => !same(p, a) && !same(p, b));
  const way = (...mids: Pt[]) => {
    const pts = [a, ...mids, b].filter((p, i, l) => !i || !same(p, l[i - 1]));
    const segs = pts.slice(1).map((p, i): [Pt, Pt] => [pts[i], p]);
    const corners = pts.slice(1, -1).filter((c) => sch.wires.some((x) => onSegment(c, x.a, x.b))).length;
    const len = segs.reduce((s, [p, q]) => s + Math.abs(p.x - q.x) + Math.abs(p.y - q.y), 0);
    return { segs, hits: corners + others.filter((p) => segs.some(([u, v]) => onSegment(p, u, v))).length, len };
  };
  let best = way({ x: b.x, y: a.y });
  if (!best.hits) return best.segs;
  const round = [-2, 2, -4, 4];
  for (const c of [
    way({ x: a.x, y: b.y }),
    ...[a.x, b.x].flatMap((x) => round.map((d) => way({ x: x + d, y: a.y }, { x: x + d, y: b.y }))),
    ...[a.y, b.y].flatMap((y) => round.map((d) => way({ x: a.x, y: y + d }, { x: b.x, y: y + d }))),
  ]) if (c.hits < best.hits || (c.hits === best.hits && (c.segs.length < best.segs.length || (c.segs.length === best.segs.length && c.len < best.len)))) best = c;
  return best.segs;
}

export const useEditor = create<EditorState>((set, get) => ({
  sch: emptySchematic(),
  version: 0,
  docId: 0,
  past: [],
  future: [],
  selection: [],
  tool: { kind: 'select' },
  view: { x: 400, y: 300, zoom: 2 },
  cursor: null,
  palette: null,
  editing: null,
  askLabel: false,
  canPaste: false,

  load: (sch, palette) => set((s) => ({
    sch: clone(sch), palette, past: [], future: [], selection: [], tool: { kind: 'select' },
    version: s.version + 1, docId: s.docId + 1, editing: null,
  })),

  commit: (fn) => set((s) => {
    const next = clone(s.sch);
    fn(next);
    return { sch: next, past: [...s.past.slice(-HISTORY + 1), s.sch], future: [], version: s.version + 1 };
  }),
  undo: () => set((s) => {
    if (!s.past.length) return {};
    return { sch: s.past[s.past.length - 1], past: s.past.slice(0, -1), future: [s.sch, ...s.future], selection: [], version: s.version + 1 };
  }),
  redo: () => set((s) => {
    if (!s.future.length) return {};
    return { sch: s.future[0], future: s.future.slice(1), past: [...s.past, s.sch], selection: [], version: s.version + 1 };
  }),

  setTool: (tool) => set({ tool }),
  setSelection: (selection) => set({ selection }),
  setView: (view) => set({ view }),
  setCursor: (cursor) => set({ cursor }),
  setEditing: (editing) => set({ editing }),
  setAskLabel: (askLabel) => set({ askLabel }),

  remaining: (kind) => {
    const { palette, sch } = get();
    if (kind === 'GND' || !palette) return Infinity;
    const item = palette.find((p) => p.kind === kind);
    if (!item) return 0;
    const used = sch.parts.filter((p) => p.kind === kind && !p.locked).length;
    return (item.max ?? Infinity) - used;
  },

  placePart: (at) => {
    const t = get().tool;
    if (t.kind !== 'place' || get().remaining(t.partKind) <= 0) return;
    get().commit((s) => {
      const part: Part = {
        id: newId('p'), kind: t.partKind, name: nextName(s, t.partKind), x: at.x, y: at.y,
        rot: t.rot, mirror: t.mirror || undefined, params: { ...t.params }, lockedParams: t.lockedParams,
      };
      s.parts.push(part);
    });
    sfxPlace();
    if (get().remaining(t.partKind) <= 0) set({ tool: { kind: 'select' } });
  },

  addWirePath: (a, b) => {
    const segs = lRoute(get().sch, a, b);
    if (!segs.length) return;
    get().commit((s) => { for (const [p, q] of segs) s.wires.push({ id: newId('w'), a: p, b: q }); });
  },

  addLabel: (at, name) => get().commit((s) => { s.labels.push({ id: newId('l'), name, x: at.x, y: at.y }); }),

  deleteSelection: () => {
    const sel = new Set(get().selection);
    if (!sel.size) return;
    get().commit((s) => {
      s.parts = s.parts.filter((p) => !sel.has(p.id) || p.locked);
      s.wires = s.wires.filter((w) => !sel.has(w.id) || w.locked);
      s.labels = s.labels.filter((l) => !sel.has(l.id) || l.locked);
    });
    set({ selection: [] });
  },

  rotateSelection: () => {
    const t = get().tool;
    if (t.kind === 'place') { set({ tool: { ...t, rot: nextRot(t.rot) } }); return; }
    const sel = new Set(get().selection);
    const targets = get().sch.parts.filter((p) => sel.has(p.id) && !p.locked);
    if (!targets.length) return;
    get().commit((s) => { for (const p of s.parts) if (sel.has(p.id) && !p.locked) p.rot = nextRot(p.rot); });
  },

  mirrorSelection: () => {
    const t = get().tool;
    if (t.kind === 'place') { set({ tool: { ...t, mirror: !t.mirror } }); return; }
    const sel = new Set(get().selection);
    get().commit((s) => { for (const p of s.parts) if (sel.has(p.id) && !p.locked) p.mirror = !p.mirror || undefined; });
  },

  moveSelection: (dx, dy) => {
    if (!dx && !dy) return;
    const sel = new Set(get().selection);
    get().commit((s) => moveItems(s, sel, dx, dy));
  },

  selectAll: () => {
    const { sch } = get();
    set({ selection: [...sch.parts, ...sch.wires, ...sch.labels].filter((x) => !x.locked).map((x) => x.id) });
  },

  copySelection: () => {
    const sel = new Set(get().selection);
    const { sch } = get();
    const clip: Schematic = {
      parts: sch.parts.filter((p) => sel.has(p.id)),
      wires: sch.wires.filter((w) => sel.has(w.id)),
      labels: sch.labels.filter((l) => sel.has(l.id)),
    };
    if (!clip.parts.length && !clip.wires.length && !clip.labels.length) return false;
    clipboard = { sch: clone(clip), pastes: 0 };
    set({ canPaste: true });
    return true;
  },

  cutSelection: () => { if (get().copySelection()) get().deleteSelection(); },

  paste: (at) => {
    if (!clipboard) return 0;
    const src = clipboard.sch;
    const pts = [...src.parts.map((p) => ({ x: p.x, y: p.y })), ...src.wires.flatMap((w) => [w.a, w.b]), ...src.labels.map((l) => ({ x: l.x, y: l.y }))];
    const x0 = Math.min(...pts.map((p) => p.x)), y0 = Math.min(...pts.map((p) => p.y));
    clipboard.pastes++;
    const [dx, dy] = at ? [at.x - x0, at.y - y0] : [2 * clipboard.pastes, 2 * clipboard.pastes];
    const ids: string[] = [];
    let skipped = 0;
    get().commit((s) => {
      const left = new Map<PartKind, number>();
      for (const p of src.parts) {
        if (!left.has(p.kind)) left.set(p.kind, get().remaining(p.kind));
        if ((left.get(p.kind) ?? 0) <= 0) { skipped++; continue; } // over the level's part budget
        left.set(p.kind, left.get(p.kind)! - 1);
        const q: Part = { ...structuredClone(p), id: newId('p'), name: nextName(s, p.kind), x: p.x + dx, y: p.y + dy, locked: undefined };
        s.parts.push(q); ids.push(q.id);
      }
      for (const w of src.wires) {
        const q: Wire = { id: newId('w'), a: { x: w.a.x + dx, y: w.a.y + dy }, b: { x: w.b.x + dx, y: w.b.y + dy } };
        s.wires.push(q); ids.push(q.id);
      }
      for (const l of src.labels) {
        const q: Label = { id: newId('l'), name: l.name, x: l.x + dx, y: l.y + dy };
        s.labels.push(q); ids.push(q.id);
      }
    });
    set({ selection: ids, tool: { kind: 'select' } });
    if (ids.length) sfxPlace();
    return skipped;
  },

  duplicateSelection: () => { if (get().copySelection()) get().paste(); },

  updatePart: (id, name, params) => get().commit((s) => {
    const p = s.parts.find((q) => q.id === id);
    if (!p || p.locked) return;
    p.name = name.trim() || p.name;
    for (const [k, v] of Object.entries(params)) if (!p.lockedParams?.includes(k)) p.params[k] = v;
  }),
}));

/** Move selected items; wires attached to moved pins stretch (rubber-banding). */
export function moveItems(s: Schematic, sel: Set<string>, dx: number, dy: number) {
  const moved = s.parts.filter((p) => sel.has(p.id) && !p.locked);
  const oldPins = new Set(moved.flatMap((p) => pinPositions(p).map((q) => `${q.pt.x},${q.pt.y}`)));
  const mv = (pt: Pt) => { pt.x += dx; pt.y += dy; };
  for (const p of moved) { p.x += dx; p.y += dy; }
  for (const w of s.wires) {
    if (w.locked) continue;
    if (sel.has(w.id)) { mv(w.a); mv(w.b); continue; }
    if (oldPins.has(`${w.a.x},${w.a.y}`)) mv(w.a);
    if (oldPins.has(`${w.b.x},${w.b.y}`)) mv(w.b);
  }
  for (const l of s.labels) {
    if (l.locked) continue;
    if (sel.has(l.id) || oldPins.has(`${l.x},${l.y}`)) { l.x += dx; l.y += dy; }
  }
}

export function makePlaceTool(kind: PartKind, item?: PaletteItem): Tool {
  return {
    kind: 'place', partKind: kind, rot: 0, mirror: false,
    params: { ...defaultParams(kind), ...(item?.params ?? {}) }, lockedParams: item?.lockedParams,
  };
}

export type { Label, Wire };

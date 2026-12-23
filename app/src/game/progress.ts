// Player progress (stars per level). Stored in localStorage; the game works without it.
import { create } from 'zustand';
import { CHAPTERS, EVERY_LEVEL, findLevel } from '../levels';
import { FORKS, routeTo, sides, type Side } from '../levels/forks';
import { prereqs } from '../levels/unlock';
import type { AnyLevel } from '../levels/types';

export type Routes = Record<string, Side[]>;

interface ProgressState {
  stars: Record<string, number>;
  unlockAll: boolean;
  /** Levels whose answer (the last hint tier) was opened; cleared by a later pass without it. */
  peeked: Record<string, true>;
  /** Fork routes that have been given power (levels/forks.ts). They never close again. */
  routes: Routes;
  openRoute: (forkId: string, side: Side) => void;
  record: (levelId: string, stars: number, clean?: boolean) => void;
  markPeeked: (levelId: string) => void;
  setUnlockAll: (b: boolean) => void;
  reset: () => void;
}

const KEY = 'adg.progress.v1';
type Saved = Pick<ProgressState, 'stars' | 'unlockAll' | 'peeked' | 'routes'>;
/** Saves from before the forks: whatever a passed fork used to open stays open. */
const oldRoutes = (stars: Record<string, number>): Routes => Object.fromEntries(Object.keys(FORKS).filter((id) => (stars[id] ?? 0) > 0).map((id) => [id, [...sides]]));
function load(): Saved {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const j = JSON.parse(raw);
      const stars: Record<string, number> = j.stars ?? {};
      if ((j.v ?? 1) < 2) {
        // v2 swapped levels 0-1 (was LED) and 0-2 (was Ohm's law): keep stars with their level.
        const a = stars['0-1'], b = stars['0-2'];
        delete stars['0-1']; delete stars['0-2'];
        if (b !== undefined) stars['0-1'] = b;
        if (a !== undefined) stars['0-2'] = a;
        const d1 = localStorage.getItem('adg.draft.0-1'), d2 = localStorage.getItem('adg.draft.0-2');
        localStorage.removeItem('adg.draft.0-1'); localStorage.removeItem('adg.draft.0-2');
        if (d2 !== null) localStorage.setItem('adg.draft.0-1', d2);
        if (d1 !== null) localStorage.setItem('adg.draft.0-2', d1);
        save({ stars, unlockAll: !!j.unlockAll, peeked: {}, routes: oldRoutes(stars) });
      }
      return { stars, unlockAll: !!j.unlockAll, peeked: j.peeked ?? {}, routes: j.routes ?? oldRoutes(stars) };
    }
  } catch { /* ignore */ }
  return { stars: {}, unlockAll: false, peeked: {}, routes: {} };
}
function save(s: Saved) {
  try { localStorage.setItem(KEY, JSON.stringify({ v: 2, stars: s.stars, unlockAll: s.unlockAll, peeked: s.peeked, routes: s.routes })); } catch { /* ignore */ }
}
const saved = (s: ProgressState): Saved => ({ stars: s.stars, unlockAll: s.unlockAll, peeked: s.peeked, routes: s.routes });

export const useProgress = create<ProgressState>((set, get) => ({
  ...load(),
  record: (id, stars, clean = false) => {
    const cur = get().stars[id] ?? 0;
    const unpeek = clean && stars > 0 && get().peeked[id];
    if (stars <= cur && !unpeek) return;
    const peeked = { ...get().peeked };
    if (unpeek) delete peeked[id];
    set({ stars: stars > cur ? { ...get().stars, [id]: stars } : get().stars, peeked });
    save(saved(get()));
  },
  markPeeked: (id) => { if (get().peeked[id]) return; set({ peeked: { ...get().peeked, [id]: true } }); save(saved(get())); },
  openRoute: (id, side) => { const had = get().routes[id] ?? []; if (had.includes(side)) return; set({ routes: { ...get().routes, [id]: [...had, side] } }); save(saved(get())); },
  setUnlockAll: (unlockAll) => { set({ unlockAll }); save(saved(get())); },
  reset: () => { set({ stars: {}, peeked: {}, routes: {} }); save(saved(get())); },
}));

/** Tool tutorials and IP part-steps (all but the final assembly) do not gate chapter completion. */
export const optionalLevel = (l: AnyLevel) => !!l.guide || (!!l.part && l.part.step < l.part.of);

export const passed = (stars: Record<string, number>, id: string) => (stars[id] ?? 0) > 0;

export function chapterComplete(stars: Record<string, number>, chapterId: number): boolean {
  const ch = CHAPTERS.find((c) => c.id === chapterId);
  if (!ch) return false;
  // tool tutorials and the part-steps of an IP track are optional: the assembled level is what counts
  return ch.levels.some((l) => l.skipTest && passed(stars, l.id)) || ch.levels.filter((l) => !optionalLevel(l)).every((l) => passed(stars, l.id));
}

/** A chapter is open once any of its levels is. */
export function chapterUnlocked(stars: Record<string, number>, chapterId: number, all = false, routes = useProgress.getState().routes): boolean {
  if (all) return true;
  const ch = CHAPTERS.find((c) => c.id === chapterId);
  return !!ch && ch.levels.some((l) => levelUnlocked(stars, l, false, routes));
}

const satisfied = (stars: Record<string, number>, l: AnyLevel) => passed(stars, l.id) || chapterComplete(stars, l.chapter);

/** The fork a level is waiting for: passed, but the level's route has no power yet. */
export function waitingFork(stars: Record<string, number>, level: AnyLevel, routes = useProgress.getState().routes): { fork: string; side: Side } | undefined {
  const mine = routeTo(level.id);
  if (mine.some((m) => routes[m.fork]?.includes(m.side))) return undefined;
  const needs = prereqs(level).map((p) => p.id);
  return mine.find((m) => needs.includes(m.fork) && passed(stars, m.fork));
}

/** Map traces that a fork keeps dark, as "from>to". */
export const darkTraces = (stars: Record<string, number>, routes: Routes): Set<string> =>
  new Set(EVERY_LEVEL.flatMap((l) => { const f = !passed(stars, l.id) && waitingFork(stars, l, routes); return f ? [`${f.fork}>${l.id}`] : []; }));

/** Skill tree (levels/unlock.ts): a level opens when all its prerequisites are passed (or their chapters complete)
 *  and no fork holds it back, or when a fork route leading to it has power.
 *  A chapter's skip test opens with the chapter's first level. A level also stays open once it or any later
 *  level of its chapter is passed (e.g. after a tutorial was inserted before it). */
export function levelUnlocked(stars: Record<string, number>, level: AnyLevel, all = false, routes = useProgress.getState().routes): boolean {
  if (all) return true;
  const ch = CHAPTERS.find((c) => c.id === level.chapter);
  if (!ch) return true; // custom levels
  const i = ch.levels.findIndex((l) => l.id === level.id);
  if (ch.levels.slice(i).some((l) => passed(stars, l.id)) || chapterComplete(stars, level.chapter)) return true;
  if (routeTo(level.id).some((m) => routes[m.fork]?.includes(m.side))) return true;
  const open = (l: AnyLevel) => prereqs(l).every((p) => satisfied(stars, p)) && !waitingFork(stars, l, routes);
  if (open(level)) return true;
  return !!level.skipTest && open(ch.levels[0]);
}

/** Levels that `after` opens and `before` did not. */
export function newlyUnlocked(before: Record<string, number>, after: Record<string, number>, rBefore = useProgress.getState().routes, rAfter = rBefore): AnyLevel[] {
  return EVERY_LEVEL.filter((l) => !passed(after, l.id) && levelUnlocked(after, l, false, rAfter) && !levelUnlocked(before, l, false, rBefore));
}

/** A passed fork that still has somewhere new to send power. */
export function forkPending(stars: Record<string, number>, id: string, all = false, routes = useProgress.getState().routes): boolean {
  const f = FORKS[id];
  return !!f && !all && passed(stars, id) && sides.some((s) => !routes[id]?.includes(s) && f[s].levels.some((x) => !levelUnlocked(stars, findLevel(x)!, false, routes)));
}

/** Where "next level" goes: the next open, unpassed level of the same chapter. Undefined at the end of a chapter (or
 *  when a fork has to be set first): the unlocking is not a straight line, so the player picks on the map. */
export function nextLevel(level: AnyLevel, stars = useProgress.getState().stars, all = useProgress.getState().unlockAll, routes = useProgress.getState().routes): AnyLevel | undefined {
  const ls = CHAPTERS.find((c) => c.id === level.chapter)?.levels ?? [];
  const i = ls.findIndex((l) => l.id === level.id);
  if (i < 0) return undefined; // custom levels have no next level
  if (all) return ls[i + 1];
  if (chapterComplete(stars, level.chapter)) return undefined;
  const rest = [...ls.slice(i + 1), ...ls.slice(0, i)].filter((l) => !passed(stars, l.id) && levelUnlocked(stars, l, all, routes));
  return rest.find((l) => !l.skipTest) ?? rest[0];
}

/** Everything the player could start now, in book order. */
export const openLevels = (stars: Record<string, number>, all = false, routes = useProgress.getState().routes): AnyLevel[] =>
  EVERY_LEVEL.filter((l) => !passed(stars, l.id) && levelUnlocked(stars, l, all, routes));

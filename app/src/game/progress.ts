// Player progress (stars per level). Stored in localStorage; the game works without it.
import { create } from 'zustand';
import { CHAPTERS, EVERY_LEVEL } from '../levels';
import { prereqs } from '../levels/unlock';
import type { AnyLevel } from '../levels/types';

interface ProgressState {
  stars: Record<string, number>;
  unlockAll: boolean;
  /** Levels whose answer (the last hint tier) was opened; cleared by a later pass without it. */
  peeked: Record<string, true>;
  record: (levelId: string, stars: number, clean?: boolean) => void;
  markPeeked: (levelId: string) => void;
  setUnlockAll: (b: boolean) => void;
  reset: () => void;
}

const KEY = 'adg.progress.v1';
type Saved = Pick<ProgressState, 'stars' | 'unlockAll' | 'peeked'>;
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
        save({ stars, unlockAll: !!j.unlockAll, peeked: {} });
      }
      return { stars, unlockAll: !!j.unlockAll, peeked: j.peeked ?? {} };
    }
  } catch { /* ignore */ }
  return { stars: {}, unlockAll: false, peeked: {} };
}
function save(s: Saved) {
  try { localStorage.setItem(KEY, JSON.stringify({ v: 2, stars: s.stars, unlockAll: s.unlockAll, peeked: s.peeked })); } catch { /* ignore */ }
}
const saved = (s: ProgressState): Saved => ({ stars: s.stars, unlockAll: s.unlockAll, peeked: s.peeked });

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
  setUnlockAll: (unlockAll) => { set({ unlockAll }); save(saved(get())); },
  reset: () => { set({ stars: {}, peeked: {} }); save(saved(get())); },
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
export function chapterUnlocked(stars: Record<string, number>, chapterId: number, all = false): boolean {
  if (all) return true;
  const ch = CHAPTERS.find((c) => c.id === chapterId);
  return !!ch && ch.levels.some((l) => levelUnlocked(stars, l));
}

const satisfied = (stars: Record<string, number>, l: AnyLevel) => passed(stars, l.id) || chapterComplete(stars, l.chapter);

/** Skill tree (levels/unlock.ts): a level opens when all its prerequisites are passed (or their chapters complete).
 *  A chapter's skip test opens with the chapter's first level. A level also stays open once it or any later
 *  level of its chapter is passed (e.g. after a tutorial was inserted before it). */
export function levelUnlocked(stars: Record<string, number>, level: AnyLevel, all = false): boolean {
  if (all) return true;
  const ch = CHAPTERS.find((c) => c.id === level.chapter);
  if (!ch) return true; // custom levels
  const i = ch.levels.findIndex((l) => l.id === level.id);
  if (ch.levels.slice(i).some((l) => passed(stars, l.id)) || chapterComplete(stars, level.chapter)) return true;
  const open = (l: AnyLevel) => prereqs(l).every((p) => satisfied(stars, p));
  if (open(level)) return true;
  return !!level.skipTest && open(ch.levels[0]);
}

/** Levels that `after` opens and `before` did not. */
export function newlyUnlocked(before: Record<string, number>, after: Record<string, number>): AnyLevel[] {
  return EVERY_LEVEL.filter((l) => !passed(after, l.id) && levelUnlocked(after, l) && !levelUnlocked(before, l));
}

/** Where "next level" goes: the next open, unpassed level in book order (wrapping round), preferring
 *  unfinished chapters; on the skill tree the following level in the list may still be locked. */
export function nextLevel(level: AnyLevel, stars = useProgress.getState().stars, all = useProgress.getState().unlockAll): AnyLevel | undefined {
  const i = EVERY_LEVEL.findIndex((l) => l.id === level.id);
  if (i < 0) return undefined; // custom levels have no next level
  if (all) return EVERY_LEVEL[i + 1];
  const after = [...EVERY_LEVEL.slice(i + 1), ...EVERY_LEVEL.slice(0, i)];
  const open = (l: AnyLevel) => !passed(stars, l.id) && levelUnlocked(stars, l, all);
  return after.find((l) => open(l) && !l.skipTest && !chapterComplete(stars, l.chapter)) ?? after.find(open)
    ?? (EVERY_LEVEL[i + 1] && levelUnlocked(stars, EVERY_LEVEL[i + 1], all) ? EVERY_LEVEL[i + 1] : undefined);
}

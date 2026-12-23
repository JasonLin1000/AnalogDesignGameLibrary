// The hands-on coach for the tool tutorials (levels with a `guide`): one thing to do at a time, and the next one
// comes only after the player has done it. The checklist in the side panel shows the same steps.
import { create } from 'zustand';
import type { GuideStep } from '../levels/types';
import { advanceGuide, type GuideCtx } from './guide';
import { markTours, type TourId } from './tours';

const key = (id: string) => `adg.tour.coach.${id}`; // cleared together with the tours
const seen = (id: string) => { try { return localStorage.getItem(key(id)) === '1'; } catch { return true; } };

interface CoachState {
  level: string | null;
  done: Set<string>;
  /** Whether the coach talks; the checklist ticks either way. */
  on: boolean;
  /** Canvas gestures since the level opened: moving the view and zooming leave no trace in the drawing. */
  pan: number; zoom: number;
  /** The level was already passed when the coach started. */
  before: boolean;
  open: (level: string, passed: boolean) => void;
  gesture: (k: 'pan' | 'zoom') => void;
  update: (steps: GuideStep[], ctx: GuideCtx) => void;
  /** Finished or skipped: never comes up by itself again. The first interface tours cover the same ground. */
  stop: () => void;
  /** The "?" button: teach it again from the top. */
  restart: () => void;
}

const remember = (level: string) => { try { localStorage.setItem(key(level), '1'); } catch { /* ignore */ } markTours(COVERS[level] ?? []); };
const COVERS: Record<string, TourId[]> = { '0-0': ['bench1', 'bench2', 'bench3', 'results'], '7-0': ['layout1', 'layout2'] };

export const useCoach = create<CoachState>((set, get) => ({
  level: null, done: new Set(), on: false, pan: 0, zoom: 0, before: false,
  open: (level, passed) => set({ level, done: new Set(), on: !passed && !seen(level), pan: 0, zoom: 0, before: passed }),
  gesture: (k) => set(k === 'pan' ? { pan: get().pan + 1 } : { zoom: get().zoom + 1 }),
  update: (steps, ctx) => {
    const done = advanceGuide(steps.map((s) => s.key), ctx, get().done);
    if (done !== get().done) set({ done });
    // whoever passes the tutorial knows the tools, even with some steps left out
    const { level, before } = get();
    if (level && ctx.passed && !before) { set({ before: true }); remember(level); }
  },
  stop: () => {
    const { level } = get();
    set({ on: false });
    if (level) remember(level);
  },
  restart: () => set({ done: new Set(), on: true, pan: 0, zoom: 0 }),
}));

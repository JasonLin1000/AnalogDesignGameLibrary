// "Are they stuck?": when to make the next hint button glow. Pure rules plus a small React hook.
import { useEffect, useRef, useState } from 'react';

export const STUCK = { slowMs: 180_000, idleMs: 120_000, fails: 4 } as const;

export interface StuckState {
  /** Last time the clock restarted: level opened, cards closed, or a hint read. */
  since: number;
  lastEdit: number;
  /** Last time a run passed more specs than any run before it. */
  lastBetter: number;
  failStreak: number;
  bestPassing: number;
}

export const freshStuck = (now: number): StuckState => ({ since: now, lastEdit: now, lastBetter: now, failStreak: 0, bestPassing: 0 });

export type StuckReason = 'slow' | 'fails' | 'idle';

/** Why the player looks stuck, or null. */
export function stuckReason(s: StuckState, now: number): StuckReason | null {
  if (s.failStreak >= STUCK.fails) return 'fails';
  if (now - Math.max(s.since, s.lastBetter) >= STUCK.slowMs) return 'slow';
  if (now - Math.max(s.since, s.lastEdit) >= STUCK.idleMs) return 'idle';
  return null;
}

/** A finished check or simulation: `passing` = specs met, `pass` = earned at least one star. */
export function afterRun(s: StuckState, now: number, passing: number, pass: boolean): StuckState {
  const better = passing > s.bestPassing;
  return { ...s, failStreak: pass ? 0 : s.failStreak + 1, bestPassing: Math.max(s.bestPassing, passing), lastBetter: better ? now : s.lastBetter };
}

/**
 * Tracks edits (`version` changes), runs (`run.gen` changes) and hint reads (`hintsShown` changes).
 * Returns true while the next hint should glow. Off while `paused` (cards open), once `solved`, or when `enabled` is false.
 */
export function useStuck({ levelKey, version, run, hintsShown, paused, solved, enabled }: {
  levelKey: string; version: number; run: { gen: number; passing: number; pass: boolean } | null;
  hintsShown: number; paused: boolean; solved: boolean; enabled: boolean;
}): boolean {
  const st = useRef<StuckState>(freshStuck(Date.now()));
  const [now, setNow] = useState(Date.now());
  useEffect(() => { st.current = freshStuck(Date.now()); }, [levelKey, hintsShown]);
  useEffect(() => { st.current.lastEdit = Date.now(); }, [version]);
  useEffect(() => { if (run) st.current = afterRun(st.current, Date.now(), run.passing, run.pass); }, [run?.gen]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (paused) { st.current = freshStuck(Date.now()); return; }
    const id = setInterval(() => setNow(Date.now()), 5000);
    return () => clearInterval(id);
  }, [paused]);
  if (!enabled || paused || solved) return false;
  return stuckReason(st.current, now) !== null;
}

// Mini-games won (tutorial-card and boot-camp games). Stored per viewer; erased by "reset progress".
import { create } from 'zustand';

const KEY = 'adg.games.v1';
const load = (): Record<string, true> => { try { return JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {}; } catch { return {}; } };

export const useGames = create<{ won: Record<string, true>; win: (id: string) => void }>((set, get) => ({
  won: load(),
  win: (id) => {
    if (get().won[id]) return;
    const won = { ...get().won, [id]: true as const };
    set({ won });
    try { localStorage.setItem(KEY, JSON.stringify(won)); } catch { /* ignore */ }
  },
}));

/** E-series style values that real parts come in. */
export const E_VALUES = [100, 150, 220, 330, 470, 680, 1e3, 1.5e3, 2.2e3, 3.3e3, 4.7e3, 6.8e3, 1e4, 1.5e4, 2.2e4, 3.3e4, 4.7e4, 6.8e4, 1e5];
export const C_VALUES = [1e-8, 2.2e-8, 4.7e-8, 1e-7, 2.2e-7, 4.7e-7, 1e-6];

/** How close `got` is to `want`: 'ok' within tol (fraction), else 'low' or 'high'. */
export function judge(got: number, want: number, tol: number): 'ok' | 'low' | 'high' {
  if (Math.abs(got - want) <= tol * Math.abs(want)) return 'ok';
  return got < want ? 'low' : 'high';
}

// ---- the three batch-1 games, as pure rules (the UI is in ui/Games.tsx) ----

/** Plumber: water tower height V and pipe resistance R; the wheel needs current I. */
export const PLUMBER_ROUNDS: { I: number; fixV?: number; fixR?: number }[] = [
  { I: 3e-3 }, { I: 0.5e-3, fixV: 5 }, { I: 12e-3, fixR: 470 },
];
export const PLUMBER_TOL = 0.1;

/** Cake: a 3 V cake cut by R1 (top) and R2 (bottom); the slice under the knife is Vout. */
export const CAKE_VIN = 3;
export const CAKE_ROUNDS = [1.5, 1, 2.2];
export const CAKE_TOL = 0.03;
export const cakeCut = (r1: number, r2: number) => CAKE_VIN * r2 / (r1 + r2);

/** Water tower: tap R and tank C; it must be 63 % full when the bell rings at T. */
export const TOWER_ROUNDS = [1e-3, 1e-2, 4.7e-4];
export const TOWER_WINDOW = [0.58, 0.68] as const;
export const towerFill = (t: number, r: number, c: number) => 1 - Math.exp(-t / (r * c));

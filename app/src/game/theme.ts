// Light / dark theme, applied as <html data-theme>. Every screen follows it, from the die to the workbench.
// Until the player chooses, it follows the system setting.
import { create } from 'zustand';

export type Theme = 'light' | 'dark';
const KEY = 'adg.theme';
const system = (): Theme => { try { return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'; } catch { return 'light'; } };
const load = (): Theme => { try { const v = localStorage.getItem(KEY); return v === 'dark' || v === 'light' ? v : system(); } catch { return 'light'; } };
const apply = (t: Theme) => { if (typeof document !== 'undefined') document.documentElement.dataset.theme = t; };

export const useTheme = create<{ theme: Theme; choose: (t: Theme) => void; toggle: () => void }>((set, get) => {
  const theme = load();
  apply(theme);
  return {
    theme,
    choose: (next) => {
      apply(next);
      try { localStorage.setItem(KEY, next); } catch { /* ignore */ }
      set({ theme: next });
    },
    toggle: () => get().choose(get().theme === 'light' ? 'dark' : 'light'),
  };
});
/** How far towards daylight the die is drawn. */
export const dayOfTheme = (t: Theme) => (t === 'light' ? 1 : 0);

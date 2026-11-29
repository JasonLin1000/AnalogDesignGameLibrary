// Backup / restore of every adg.* key (progress, drafts, settings) as a downloadable JSON file.
import { downloadJson, readJsonFile } from './custom';

export function backupProgress() {
  const data: Record<string, unknown> = { app: 'analog-design-game', version: 1, savedAt: new Date().toISOString(), storage: {} };
  try {
    for (const k of Object.keys(localStorage)) if (k.startsWith('adg.')) (data.storage as Record<string, string>)[k] = localStorage.getItem(k)!;
  } catch { /* ignore */ }
  downloadJson(`analog-design-game-save-${new Date().toISOString().slice(0, 10)}.json`, data);
}

/** Returns false for a file that is not a save; asks before overwriting and reloads on success. */
export async function restoreProgress(f: File, confirmText: string): Promise<boolean> {
  try {
    const d = (await readJsonFile(f)) as { app?: string; storage?: Record<string, string> };
    if (d.app !== 'analog-design-game' || !d.storage) return false;
    if (!confirm(confirmText)) return true;
    for (const [k, v] of Object.entries(d.storage)) if (k.startsWith('adg.')) localStorage.setItem(k, v);
    location.reload();
    return true;
  } catch { return false; }
}

/** Display settings that survive "reset progress"; everything else under adg.* is the player's play history. */
const KEEP = ['adg.lang', 'adg.theme', 'adg.fontScale', 'adg.muted'];
export const keptOnReset = (k: string, keepCustom: boolean) => KEEP.includes(k) || k.startsWith('adg.view.') || (keepCustom && k === 'adg.custom.v1');

/** Every adg.* key that a full reset removes. */
export function resetKeys(storage: Pick<Storage, 'length' | 'key'>, keepCustom: boolean): string[] {
  const out: string[] = [];
  for (let i = 0; i < storage.length; i++) {
    const k = storage.key(i);
    if (k && k.startsWith('adg.') && !keptOnReset(k, keepCustom)) out.push(k);
  }
  return out;
}

/** Erase stars, drafts, tutorial-card and tour state, achievements, records and the prologue, then reload so
 *  no in-memory store writes the old state back. */
export function wipeProgress(keepCustom: boolean) {
  try { for (const k of resetKeys(localStorage, keepCustom)) localStorage.removeItem(k); } catch { /* ignore */ }
  location.hash = '';
  location.reload();
}

/** "Redo this level": forget its draft and that its tutorial cards were seen. Stars stay. */
export function forgetLevel(id: string) {
  try { for (const k of [`adg.draft.${id}`, `adg.layout.${id}`, `adg.intro.${id}`]) localStorage.removeItem(k); } catch { /* ignore */ }
}

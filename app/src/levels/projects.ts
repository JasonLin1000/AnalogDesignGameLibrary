// Each chapter builds one section of the hearing-aid chip (levels/product.ts). Passing a required level lights its tile;
// finishing the chapter completes the section.
import type { Localized } from '../i18n';
import { CHAPTERS } from '.';
import { optionalLevel } from '../game/progress';
import type { AnyLevel } from './types';
import { L } from './build';

export interface Project { name: Localized; icon: string }

export const PROJECTS: Record<number, Project> = {
  0: { icon: 'bolt', name: L('電源與指示燈', 'Power and its light') },
  1: { icon: 'sound', name: L('聲音濾波器', 'Sound filters') },
  2: { icon: 'flow', name: L('開關與電流單元', 'Switches and current cells') },
  3: { icon: 'sound', name: L('麥克風前級與耳機驅動', 'Mic preamp and earphone driver') },
  4: { icon: 'flow', name: L('主放大器的第一級', 'Main amplifier, stage one') },
  5: { icon: 'chip', name: L('主放大器', 'Main amplifier') },
  6: { icon: 'bolt', name: L('電池電源管理', 'Battery power management') },
  7: { icon: 'pcell', name: L('開關鍵的實體電路', 'The on/off button in silicon') },
  8: { icon: 'pcell', name: L('放大器的精密佈局', 'Precise amplifier layout') },
  9: { icon: 'wire', name: L('全晶片走線', 'Chip-wide wiring') },
  10: { icon: 'chip', name: L('下線！送去晶圓廠', 'Tape-out! Off to the factory') },
};

/** The levels that make up a chapter's chip (tutorials and IP part-steps are optional and do not count). */
export function chipLevels(chapterId: number): AnyLevel[] {
  const required = CHAPTERS.find((c) => c.id === chapterId)?.levels.filter((l) => !optionalLevel(l)) ?? [];
  // skip tests are shortcuts, not tiles, unless the chapter is nothing but its final test (chapter 10)
  const tiles = required.filter((l) => !l.skipTest);
  return tiles.length ? tiles : required;
}

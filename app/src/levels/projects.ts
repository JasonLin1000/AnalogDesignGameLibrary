// Each chapter builds one section of the hearing-aid chip (levels/product.ts). Passing a required level lights its tile;
// finishing the chapter completes the section.
import type { Localized } from '../i18n';
import { CHAPTERS } from '.';
import { optionalLevel } from '../game/progress';
import type { AnyLevel } from './types';
import { L } from './build';

export interface Project { name: Localized; story: Localized; icon: string }

export const PROJECTS: Record<number, Project> = {
  0: { icon: 'bolt', name: L('電源與指示燈', 'Power and its light'), story: L('讓電第一次流進助聽器晶片，並點亮電源指示燈。', 'Get current into the hearing-aid chip for the first time and light its power lamp.') },
  1: { icon: 'sound', name: L('聲音濾波器', 'Sound filters'), story: L('留下說話聲、擋掉雜音，再加上不會「啪」一聲的開機電路。', 'Keep the voice, block the noise, and switch on without a pop.') },
  2: { icon: 'flow', name: L('開關與電流單元', 'Switches and current cells'), story: L('保護接腳、開關指示燈，並做出放大器要用的 20 µA。', 'Protect the pins, switch the light, and make the 20 µA the amplifiers need.') },
  3: { icon: 'sound', name: L('麥克風前級與耳機驅動', 'Mic preamp and earphone driver'), story: L('聲音鏈的頭和尾：先把微弱的聲音放大，最後有力氣推動耳機。', 'Both ends of the sound path: boost the faint signal first, drive the earphone last.') },
  4: { icon: 'flow', name: L('主放大器的第一級', 'Main amplifier, stage one'), story: L('只聽「差」的電路，把共同的干擾消掉。', 'A circuit that hears only the difference and cancels shared interference.') },
  5: { icon: 'chip', name: L('主放大器', 'Main amplifier'), story: L('用你在第 4 章做的第一級，加上第二級和補償，組成助聽器的心臟。', 'Your stage one from chapter 4, plus a second stage and a stabiliser: the heart of the hearing aid.') },
  6: { icon: 'bolt', name: L('電池電源管理', 'Battery power management'), story: L('不怕冷熱的基準電壓，加上撐得住用電暴增的穩壓器。', 'A reference that ignores temperature and a regulator that holds when demand spikes.') },
  7: { icon: 'pcell', name: L('開關鍵的實體電路', 'The on/off button in silicon'), story: L('從電路圖走到真正的圖形：從一顆電晶體到開關鍵的反相器。', 'From schematic to real shapes: from one transistor to the button\'s inverter.') },
  8: { icon: 'pcell', name: L('放大器的精密佈局', 'Precise amplifier layout'), story: L('把主放大器成對的電晶體畫得一模一樣，每一顆晶片才會一樣準。', 'Draw the main amplifier\'s paired transistors truly identical, so every chip is equally accurate.') },
  9: { icon: 'wire', name: L('全晶片走線', 'Chip-wide wiring'), story: L('把各個區塊接起來：訊號要快，地線要穩。', 'Join the blocks: fast signals, steady ground.') },
  10: { icon: 'chip', name: L('下線！送去晶圓廠', 'Tape-out! Off to the factory'), story: L('補上最後一塊，良率夠高，整顆助聽器晶片就變成真的。', 'Add the last block, reach the yield, and the whole hearing-aid chip becomes real.') },
};

/** The levels that make up a chapter's chip (tutorials and IP part-steps are optional and do not count). */
export function chipLevels(chapterId: number): AnyLevel[] {
  const required = CHAPTERS.find((c) => c.id === chapterId)?.levels.filter((l) => !optionalLevel(l)) ?? [];
  // skip tests are shortcuts, not tiles, unless the chapter is nothing but its final test (chapter 10)
  const tiles = required.filter((l) => !l.skipTest);
  return tiles.length ? tiles : required;
}

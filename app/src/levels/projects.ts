// Each chapter builds toward one small "chip" from everyday life. Passing a required level lights its tile;
// finishing the chapter completes the chip.
import type { Localized } from '../i18n';
import { CHAPTERS } from '.';
import { optionalLevel } from '../game/progress';
import type { AnyLevel } from './types';
import { L } from './build';

export interface Project { name: Localized; story: Localized; icon: string }

export const PROJECTS: Record<number, Project> = {
  0: { icon: 'bolt', name: L('會發光的手電筒', 'A flashlight that glows'), story: L('先讓電流乖乖流過去，再點亮一顆 LED。', 'Get current flowing politely, then light an LED.') },
  1: { icon: 'sound', name: L('耳機的音色調整器', 'A tone control for headphones'), story: L('用電阻和電容切電壓、擋雜音、留下想聽的聲音。', 'Use resistors and capacitors to cut voltages, block noise and keep the sound you want.') },
  2: { icon: 'hint', name: L('天黑自動亮的夜燈', 'A night light that switches itself on'), story: L('二極體和電晶體當開關，讓燈自己決定什麼時候亮。', 'Diodes and transistors as switches, so the light decides when to turn on.') },
  3: { icon: 'sound', name: L('麥克風放大器', 'A microphone amplifier'), story: L('把麥克風微弱的聲音放大，讓它錄得下來。', 'Make a microphone\'s faint signal big enough to record.') },
  4: { icon: 'flow', name: L('降噪耳機的輸入級', 'The input stage of noise-cancelling headphones'), story: L('只聽「差」的電路，把兩條線上共同的雜音抵消掉。', 'A circuit that only hears the difference, cancelling noise shared by both wires.') },
  5: { icon: 'chip', name: L('萬用的運算放大器晶片', 'An all-purpose op-amp chip'), story: L('兩級放大、穩定補償、壓低雜訊：一顆真正的運放。', 'Two gain stages, stable compensation, low noise: a real op-amp.') },
  6: { icon: 'bolt', name: L('手機的電源管理晶片', 'A phone\'s power-management chip'), story: L('不怕冷熱的參考電壓，加上撐得住用電暴增的穩壓器。', 'A reference that ignores temperature, plus a regulator that holds when the load spikes.') },
  7: { icon: 'pcell', name: L('第一個晶片佈局', 'Your first chip layout'), story: L('從電路圖走到晶片上真正的形狀：從一顆電晶體到反相器。', 'From schematic to real shapes on silicon: from one transistor to an inverter.') },
  8: { icon: 'pcell', name: L('精密匹配的電晶體對', 'A precisely matched transistor pair'), story: L('對稱擺放、避開井的邊緣，讓兩顆電晶體一模一樣。', 'Symmetric placement and distance from the well edge make two transistors identical.') },
  9: { icon: 'wire', name: L('又快又穩的走線', 'Fast, sturdy wiring'), story: L('導線也有電阻和電容：讓訊號跑得快、電送得到。', 'Wires have resistance and capacitance too: keep signals fast and power arriving.') },
  10: { icon: 'chip', name: L('下線！送去晶圓廠', 'Tape-out! Off to the factory'), story: L('畫好、量好、良率夠：你的設計要變成真的晶片了。', 'Drawn, measured, high yield: your design is about to become a real chip.') },
};

/** The levels that make up a chapter's chip (tutorials and IP part-steps are optional and do not count). */
export function chipLevels(chapterId: number): AnyLevel[] {
  const required = CHAPTERS.find((c) => c.id === chapterId)?.levels.filter((l) => !optionalLevel(l)) ?? [];
  // skip tests are shortcuts, not tiles, unless the chapter is nothing but its final test (chapter 10)
  const tiles = required.filter((l) => !l.skipTest);
  return tiles.length ? tiles : required;
}

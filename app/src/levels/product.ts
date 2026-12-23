// The one product every level contributes to: a hearing-aid chip. Each level is one part of it, and `job` says
// what the part does there and who uses it next. `REUSE` lists where a design the player already made can be dropped in.
import type { Localized } from '../i18n';
import { PARTS, pinPositions } from '../schematic/parts';
import { schematicBox } from '../schematic/geometry';
import { nextName } from '../schematic/store';
import type { LogicalPart, Part, PartKind, Schematic } from '../schematic/types';
import { L } from './build';

export interface Role { part: Localized; job: Localized }
const r = (zh: string, en: string, jobZh: string, jobEn: string): Role => ({ part: L(zh, en), job: L(jobZh, jobEn) });

export const PRODUCT = L('助聽器晶片', 'Hearing-aid chip');

export const ROLES: Record<string, Role> = {
  '0-0': r('測試接點', 'Test pads', '工程師從這裡把電送進晶片、量它的反應。後面每一塊都靠它檢查。', 'Where engineers feed power in and measure the chip. Every later block is checked from here.'),
  '0-1': r('基準電流電阻', 'Reference-current resistor', '決定晶片的第一道電流，後面的電路都從它開始分配。', 'Sets the chip\'s first current; every later circuit takes its share from it.'),
  '0-2': r('電源指示燈', 'Power light', '告訴使用者助聽器開了沒。第 2 章會替它加上開關。', 'Tells the wearer the hearing aid is on. Chapter 2 gives it a switch.'),
  '0-3': r('微調電阻組', 'Trim resistors', '用同一種電阻拼出各種阻值，出廠時拿來微調。', 'One resistor size combined into many values, used to trim the chip at the factory.'),
  '1-1': r('偏壓分壓器', 'Bias divider', '從電池切出一個中間電壓，給放大器當站立的高度。', 'Cuts a middle voltage from the battery for the amplifiers to rest at.'),
  '1-2': r('開機延遲', 'Power-on delay', '等電源穩了才打開聲音，耳朵不會聽到「啪」一聲。', 'Waits for the supply to settle before turning the sound on, so there is no pop in the ear.'),
  '1-3': r('雜音濾波器', 'Noise filter', '接在主放大器後面，擋掉高頻的嘶嘶聲，再交給耳機驅動級。', 'Sits after the main amplifier, removes high-frequency hiss and hands over to the earphone driver.'),
  '1-4': r('人聲濾波器', 'Voice filter', '麥克風後的第一站：留下說話聲，擋掉低頻隆隆聲，再交給麥克風前級。', 'First stop after the microphone: keeps speech, blocks rumble, then feeds the mic preamp.'),
  '2-1': r('接腳保護二極體', 'Pin protection diode', '手指的靜電從接腳進來時，由它導走，不會打壞裡面的電路。', 'Carries static from a fingertip safely away before it reaches the circuits inside.'),
  '2-2': r('指示燈開關', 'Power-light switch', '用一顆電晶體，讓晶片自己開關第 0 章的指示燈。', 'One transistor that lets the chip switch the power light from chapter 0.'),
  '2-3': r('20 µA 電流單元', '20 µA current cell', '先用簡單模型算出 20 µA 要多寬的電晶體。放大器就靠這個電流工作。', 'Works out, on a simple model, how wide a 20 µA transistor is. The amplifiers live on this current.'),
  '2-4': r('20 µA 電流單元（量產版）', '20 µA current cell (production)', '同一個單元換成真實製程，主放大器用的就是這種電晶體。', 'The same cell in the real process, the kind of transistor the main amplifier uses.'),
  '3-1': r('偏壓分配器', 'Bias distributor', '把一道基準電流影印好幾份，送給各個放大器。', 'Copies one reference current and sends the copies to each amplifier.'),
  '3-2': r('麥克風前級', 'Microphone preamp', '把人聲濾波器送來的微弱聲音先放大一次，再交給主放大器。', 'Gives the faint voice from the filter its first boost, then feeds the main amplifier.'),
  '3-3': r('耳機驅動級', 'Earphone driver', '最後一站：不再放大，但有力氣推動耳機。', 'The last stop: no more gain, but the strength to drive the earphone.'),
  '4-1': r('主放大器的輸入對', 'Main amp: input pair', '只聽兩條線的差，把共同的干擾消掉。下一關直接拿去做 OTA。', 'Hears only the difference between two wires and cancels shared interference. The next level builds the OTA around it.'),
  '4-2': r('主放大器的第一級', 'Main amp: first stage', '輸入對加上電流鏡。第 5 章的主放大器直接用它當第一級。', 'The input pair plus a current mirror. Chapter 5 uses it as the main amplifier\'s first stage.'),
  '4-3': r('第一級的準度檢驗', 'First-stage accuracy check', '確認量產的每一顆助聽器都一樣準，不是只有運氣好的那幾顆。', 'Makes sure every hearing aid produced is equally accurate, not just the lucky ones.'),
  '5-1a': r('主放大器的第二級', 'Main amp: second stage', '接在第一級後面，再放大一次。', 'Follows the first stage and amplifies again.'),
  '5-1b': r('主放大器的穩定補償', 'Main amp: stabiliser', '沒有它，助聽器會發出尖銳的嘯叫聲。', 'Without it the hearing aid would squeal.'),
  '5-1': r('主放大器', 'Main amplifier', '把第一級、第二級和補償組起來。它把前級的聲音再放大 10 倍，交給雜音濾波器。', 'First stage, second stage and stabiliser together. It makes the preamp\'s sound 10× bigger and feeds the noise filter.'),
  '5-2': r('低雜訊改良版', 'Low-noise version', '安靜的房間裡，使用者不該聽到晶片自己的嘶嘶聲。', 'In a quiet room, the wearer should not hear the chip\'s own hiss.'),
  '6-1a': r('基準電壓：下降的一半', 'Reference: the falling half', '夏天冬天都要一樣準。先做會隨溫度下降的那一半。', 'It must stay accurate summer and winter. First, the half that falls with temperature.'),
  '6-1b': r('基準電壓：上升的一半', 'Reference: the rising half', '再做會隨溫度上升的那一半，下一關兩個抵消。', 'Then the half that rises with temperature; the next level cancels the two.'),
  '6-1': r('基準電壓源', 'Voltage reference', '整顆晶片的「尺」。穩壓器拿它來比對，才知道輸出準不準。', 'The chip\'s ruler. The regulator compares against it to know its output is right.'),
  '6-2a': r('穩壓器的閥門', 'Regulator: the valve', '電池的電從這裡流進聲音處理器。', 'Battery power flows through here to the sound processor.'),
  '6-2b': r('穩壓器的回授', 'Regulator: the feedback', '一直拿輸出和基準電壓比，自動開關閥門。', 'Keeps comparing the output with the reference and adjusts the valve.'),
  '6-2': r('電池穩壓器', 'Battery regulator', '閥門加回授。聲音處理器突然忙起來時，電壓也不會晃。', 'Valve plus feedback. The voltage holds even when the sound processor suddenly gets busy.'),
  '7-0': r('佈局練習區', 'Layout practice area', '電路圖要變成真的圖形了。先在角落練習畫圖工具。', 'Schematics now become real shapes. Practise the drawing tools in a corner of the die.'),
  '7-1': r('第一顆實體電晶體', 'First physical transistor', '前面用過的電晶體，在矽晶片上真正的樣子。', 'What the transistors you have been using really look like in silicon.'),
  '7-2': r('接觸窗與接線', 'Contacts and wiring', '把電晶體接到上面的金屬線，電才進得來。', 'Connects the transistor up to the metal wires so current can reach it.'),
  '7-3': r('開關鍵邏輯', 'On/off button logic', '一個反相器：按下按鈕時，叫晶片醒來或睡著。', 'An inverter: when the button is pressed, it wakes the chip or puts it to sleep.'),
  '8-1': r('輸入對的實體佈局', 'Input-pair layout', '第 4 章的輸入對畫成圖形。對稱擺放，兩邊才真的一樣。', 'The input pair from chapter 4 as shapes, placed symmetrically so both halves really match.'),
  '8-2': r('負載電晶體的實體佈局', 'Load-transistor layout', '放大器上半部的 PMOS，也要離井的邊緣遠一點才會準。', 'The PMOS devices in the top half of the amplifier also need distance from the well edge to stay accurate.'),
  '9-1': r('開關訊號長走線', 'Long wake-up wire', '把開關鍵的訊號送到晶片另一頭，不能拖太慢。', 'Carries the button\'s signal across the chip without slowing down.'),
  '9-2': r('驅動級的地線', 'Driver ground wire', '耳機驅動級的電流最大，地線要夠寬才不會影響聲音。', 'The earphone driver uses the most current; its ground must be wide enough not to disturb the sound.'),
  '10-1': r('輸出偏壓鏡與下線', 'Output bias mirror and tape-out', '最後一塊：供應驅動級的偏壓電流。通過良率，整顆助聽器晶片就送進晶圓廠。', 'The last block: bias current for the driver. Pass the yield test and the whole hearing-aid chip goes to the fab.'),
};

export interface Reuse {
  from: string;
  /** Net in the old design → net on this level's bench. Other nets stay private to the block. */
  nets: Record<string, string>;
  only?: PartKind[];
  note?: Localized;
}
const same = (...n: string[]) => Object.fromEntries(n.map((x) => [x, x]));
export const REUSE: Record<string, Reuse[]> = {
  '1-3': [{ from: '1-2', nets: same('vin', 'out'), note: L('開機延遲也是一個 RC，但它太慢了：把截止頻率調到 10 kHz。', 'The power-on delay is an RC too, only far too slow: retune it to 10 kHz.') }],
  '1-4': [{ from: '1-3', nets: { vin: 'hp', out: 'out' }, note: L('放在後半段，輸入叫 hp。前面再做一個高通，並把截止頻率調低。', 'It goes in the second half, with its input named hp. Build a high-pass in front and lower the cutoff.') }],
  '4-2': [{ from: '4-1', nets: { inp: 'inp', inn: 'inn', tail: 'tail', outn: 'x', outp: 'out' }, only: ['NFET'], note: L('只帶兩顆輸入電晶體。負載換成電流鏡，接在 x 和 out。', 'Brings just the two input transistors. Replace the loads with a current mirror on x and out.') }],
  '4-3': [{ from: '4-2', nets: { inp: 'inp', inn: 'out', out: 'out', vdd: 'vdd', nbias: 'nbias' }, note: L('已經接成緩衝器。偏移太大的話，就把電晶體加大。', 'Already wired as a buffer. If the offset is too big, make the transistors larger.') }],
  '5-1': [
    { from: '4-2', nets: { inp: 'vn', inn: 'vp', out: 'x1', vdd: 'vdd', nbias: 'nbias' }, note: L('當第一級，輸出叫 x1。', 'Goes in as stage one, with its output named x1.') },
    { from: '5-1a', nets: same('x1', 'out', 'vdd', 'nbias'), note: L('當第二級，從 x1 接到 out。', 'Goes in as stage two, from x1 to out.') },
    { from: '5-1b', nets: same('x1', 'out'), note: L('跨在 x1 和 out 之間。換了放大級，可能要重新調。', 'Bridges x1 and out. With different stages it may need retuning.') },
  ],
  '5-2': [{ from: '4-2', nets: { inp: 'vp', inn: 'vn', out: 'out', vdd: 'vdd', nbias: 'nbias' }, note: L('同一個 OTA，這次把它變安靜。', 'The same OTA; this time make it quiet.') }],
  '6-2': [
    { from: '6-2a', nets: same('vin', 'vg', 'out'), note: L('閥門：閘極叫 vg。', 'The valve, with its gate named vg.') },
    { from: '6-2b', nets: same('vin', 'vref', 'vg', 'out', 'fb'), note: L('誤差放大器和分壓電阻。', 'The error amplifier and divider.') },
  ],
};

/** Levels whose saved design is used somewhere later (in a level or in the whole-chip test). */
export const usedIn = (id: string) => Object.entries(REUSE).filter(([, rs]) => rs.some((x) => x.from === id)).map(([to]) => to);

export type Placed = { sch: Schematic; ids: string[] } | { full: PartKind };

/** Put a saved design on the canvas, to the right of what is there and wired up by labels. */
export function placeBlock(sch: Schematic, parts: LogicalPart[], re: Reuse, remaining: (k: PartKind) => number): Placed {
  const use = parts.filter((p) => !re.only || re.only.includes(p.kind));
  for (const k of new Set(use.map((p) => p.kind))) if (use.filter((p) => p.kind === k).length > remaining(k)) return { full: k };
  const out = structuredClone(sch), tag = `b${re.from.replace(/\W/g, '')}`, stamp = `${tag}${Date.now().toString(36)}_`; // unique per block: two may land in the same millisecond
  const box = schematicBox(out) ?? { x0: 0, y0: 0, x1: 0, y1: 0 };
  const net = (n: string) => (n === '0' ? 'gnd' : re.nets[n] ?? `${tag}_${n}`);
  const cols = Math.ceil(Math.sqrt(use.length)), ids: string[] = [];
  use.forEach((lp, i) => {
    const part: Part = {
      id: `lib${stamp}${i}`, kind: lp.kind, name: nextName(out, lp.kind), rot: 0, params: { ...lp.params },
      x: Math.round(box.x1) + 14 + (i % cols) * 14, y: Math.round(box.y0) + 4 + Math.floor(i / cols) * 12,
    };
    out.parts.push(part); ids.push(part.id);
    for (const pin of pinPositions(part)) if (lp.nets[pin.name]) out.labels.push({ id: `lib${stamp}${i}${pin.name}`, name: net(lp.nets[pin.name]), x: pin.pt.x, y: pin.pt.y });
  });
  return { sch: out, ids };
}

export const describeParts = (parts: LogicalPart[]) => parts.map((p) => PARTS[p.kind].valueText(p.params)).filter(Boolean).join('、');

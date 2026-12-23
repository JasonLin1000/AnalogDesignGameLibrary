// The one product every level contributes to: a hearing-aid chip. Each level makes one named part of it.
// `REUSE` lists where a design the player already made can be dropped in.
import type { Localized } from '../i18n';
import { PARTS, pinPositions } from '../schematic/parts';
import { schematicBox } from '../schematic/geometry';
import { nextName } from '../schematic/store';
import type { LogicalPart, Part, PartKind, Schematic } from '../schematic/types';
import { L } from './build';

export interface Role { part: Localized }
const r = (zh: string, en: string): Role => ({ part: L(zh, en) });

export const PRODUCT = L('助聽器晶片', 'Hearing-aid chip');

export const ROLES: Record<string, Role> = {
  '0-0': r('測試接點', 'Test pads'),
  '0-1': r('基準電流電阻', 'Reference-current resistor'),
  '0-2': r('電源指示燈', 'Power light'),
  '0-3': r('微調電阻組', 'Trim resistors'),
  '1-1': r('偏壓分壓器', 'Bias divider'),
  '1-2': r('開機延遲', 'Power-on delay'),
  '1-3': r('雜音濾波器', 'Noise filter'),
  '1-4': r('人聲濾波器', 'Voice filter'),
  '2-1': r('接腳保護二極體', 'Pin protection diode'),
  '2-2': r('指示燈開關', 'Power-light switch'),
  '2-3': r('20 µA 電流單元', '20 µA current cell'),
  '2-4': r('20 µA 電流單元（量產版）', '20 µA current cell (production)'),
  '3-1': r('偏壓分配器', 'Bias distributor'),
  '3-2': r('麥克風前級', 'Microphone preamp'),
  '3-3': r('耳機驅動級', 'Earphone driver'),
  '4-1': r('主放大器的輸入對', 'Main amp: input pair'),
  '4-2': r('主放大器的第一級', 'Main amp: first stage'),
  '4-3': r('第一級的準度檢驗', 'First-stage accuracy check'),
  '5-1a': r('主放大器的第二級', 'Main amp: second stage'),
  '5-1b': r('主放大器的穩定補償', 'Main amp: stabiliser'),
  '5-1': r('主放大器', 'Main amplifier'),
  '5-2': r('低雜訊改良版', 'Low-noise version'),
  '6-1a': r('基準電壓：下降的一半', 'Reference: the falling half'),
  '6-1b': r('基準電壓：上升的一半', 'Reference: the rising half'),
  '6-1': r('基準電壓源', 'Voltage reference'),
  '6-2a': r('穩壓器的閥門', 'Regulator: the valve'),
  '6-2b': r('穩壓器的回授', 'Regulator: the feedback'),
  '6-2': r('電池穩壓器', 'Battery regulator'),
  '7-0': r('佈局練習區', 'Layout practice area'),
  '7-1': r('第一顆實體電晶體', 'First physical transistor'),
  '7-2': r('接觸窗與接線', 'Contacts and wiring'),
  '7-3': r('開關鍵邏輯', 'On/off button logic'),
  '8-1': r('輸入對的實體佈局', 'Input-pair layout'),
  '8-2': r('負載電晶體的實體佈局', 'Load-transistor layout'),
  '9-1': r('開關訊號長走線', 'Long wake-up wire'),
  '9-2': r('驅動級的地線', 'Driver ground wire'),
  '10-1': r('輸出偏壓鏡與下線', 'Output bias mirror and tape-out'),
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

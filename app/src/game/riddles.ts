// One hidden achievement per level. The player only sees a riddle ("Kaboom!") until they find it; the
// check runs after every simulation (schematic levels) or layout check (layout levels).
import type { Localized } from '../i18n';
import type { Layout } from '../layout/types';
import type { LayoutCheck } from '../layout/score';
import { L } from '../levels/build';
import type { LevelScore } from '../levels/evaluate';
import type { Heat } from '../sim/heat';
import { mosRegion, partOpVec, plotFor, type SimResult } from '../sim/measure';
import { parseSpice } from '../schematic/units';

export interface SimCtx { res: SimResult; heat: Heat[]; score?: LevelScore }
export interface LayCtx { doc: Layout; r: LayoutCheck; checks: number }

export interface Riddle {
  level: string;
  icon: string;
  /** what the player sees before finding it */
  riddle: Localized;
  title: Localized;
  desc: Localized;
  sim?: (c: SimCtx) => boolean;
  lay?: (c: LayCtx) => boolean;
}

export const riddleId = (level: string) => `riddle:${level}`;

// ---- helpers ----
type CPart = SimResult['circuit']['parts'][number];
const parts = (c: SimCtx, ...kinds: string[]) => c.res.circuit.parts.filter((p) => kinds.includes(p.kind));
const num = (p: CPart, key: string) => parseSpice(p.params[key] ?? '');
const burnt = (c: SimCtx, kind: string) => c.heat.some((h) => h.kind === kind && h.frac >= 1);
const FETS = ['NMOS', 'PMOS', 'NFET', 'PFET'];
const region = (c: SimCtx, p: CPart) => { try { return mosRegion(c.res, p.name); } catch { return -1; } };
function volt(c: SimCtx, net: string | undefined): number | undefined {
  if (net === undefined) return undefined;
  if (net === '0') return 0;
  return plotFor(c.res, 'op')?.byName.get(net.toLowerCase())?.re[0];
}
const nets = (c: SimCtx) => [...new Set(c.res.circuit.parts.flatMap((p) => Object.values(p.nets)))];
function val(score: LevelScore | undefined, id: string): number | undefined {
  const r = score && [...score.main, ...score.bonus.flat()].find((x) => x.spec.id === id);
  return r && !r.error && Number.isFinite(r.value) ? r.value : undefined;
}
function lval(r: LayoutCheck, id: string): number | undefined {
  const x = [...r.main, ...r.bonus.flat()].find((s) => s.spec.id === id);
  return x?.value !== undefined && Number.isFinite(x.value) ? x.value : undefined;
}
const at = (v: number | undefined, f: (v: number) => boolean) => v !== undefined && f(v);
const dims = (s: { x0: number; y0: number; x1: number; y1: number }) => [Math.abs(s.x1 - s.x0), Math.abs(s.y1 - s.y0)];

export const RIDDLES: Riddle[] = [
  // ---- chapter 0 ----
  { level: '0-0', icon: 'flow', riddle: L('越大越安靜', 'The bigger, the quieter'),
    title: L('涓涓細流', 'A mere trickle'), desc: L('用 1 MΩ 以上的電阻，讓電流小到幾乎看不見。', 'Use a resistor of 1 MΩ or more, so the current almost vanishes.'),
    sim: (c) => parts(c, 'R').some((p) => num(p, 'value') >= 1e6) },
  { level: '0-1', icon: 'flame', riddle: L('燙手山芋', 'Hot potato'),
    title: L('燒紅的電阻', 'Red-hot resistor'), desc: L('9 V 接上太小的電阻，功率超過 1/4 W，電阻燒起來了。', 'Put too small a resistor across 9 V: over 1/4 W and it burns.'),
    sim: (c) => burnt(c, 'R') },
  { level: '0-2', icon: 'smoke', riddle: L('爆炸啦！', 'Kaboom!'),
    title: L('LED 煙火秀', 'LED fireworks'), desc: L('拿掉限流的保護，讓 LED 燒掉。這就是為什麼一定要串電阻。', 'Take away the current limit and burn the LED. That is why it always needs a resistor.'),
    sim: (c) => burnt(c, 'LED') },
  { level: '0-3', icon: 'chip', riddle: L('人多力量大', 'Strength in numbers'),
    title: L('電阻大家族', 'Resistor family reunion'), desc: L('用 6 顆以上的電阻組出正確的等效電阻。', 'Build the right equivalent resistance out of six or more resistors.'),
    sim: (c) => parts(c, 'R').length >= 6 && (c.score?.stars ?? 0) > 0 },
  // ---- chapter 1 ----
  { level: '1-1', icon: 'ruler', riddle: L('一刀切在正中間', 'Cut right down the middle'),
    title: L('對半分', 'Fifty-fifty'), desc: L('讓分壓器剛好分出一半的電壓（1.65 V）。', 'Make the divider split the supply exactly in half (1.65 V).'),
    sim: (c) => nets(c).some((n) => at(volt(c, n), (v) => Math.abs(v - 1.65) <= 0.01)) },
  { level: '1-2', icon: 'clock', riddle: L('慢郎中', 'Slowpoke'),
    title: L('等到天荒地老', 'Wait forever'), desc: L('選一組 R 和 C，讓時間常數 RC 超過 1 秒。', 'Pick an R and a C whose time constant RC is over one second.'),
    sim: (c) => { const r = Math.max(0, ...parts(c, 'R').map((p) => num(p, 'value')).filter(Number.isFinite)); const cap = Math.max(0, ...parts(c, 'C').map((p) => num(p, 'value')).filter(Number.isFinite)); return r * cap >= 1; } },
  { level: '1-3', icon: 'sound', riddle: L('人耳聽不見', 'Too high to hear'),
    title: L('超音波', 'Ultrasonic'), desc: L('把截止頻率推到 20 kHz 以上，人耳聽不到的地方。', 'Push the cutoff above 20 kHz, beyond human hearing.'),
    sim: (c) => at(val(c.score, 'f3'), (v) => v >= 20e3) },
  { level: '1-4', icon: 'flow', riddle: L('一點都不能少', 'Not a drop lost'),
    title: L('無損通過', 'Lossless pass'), desc: L('讓通帶的衰減小於 1 dB。', 'Lose less than 1 dB in the pass band.'),
    sim: (c) => at(val(c.score, 'pass'), (v) => v >= -1) },
  // ---- chapter 2 ----
  { level: '2-1', icon: 'arrowLeft', riddle: L('此路不通', 'Road closed'),
    title: L('單行道', 'One-way street'), desc: L('把二極體反過來接：反向偏壓下幾乎沒有電流。', 'Connect the diode backwards: reverse-biased, almost no current flows.'),
    sim: (c) => parts(c, 'D').some((p) => at(volt(c, p.nets.a), (va) => at(volt(c, p.nets.k), (vk) => va - vk <= -0.5))) },
  { level: '2-2', icon: 'moon', riddle: L('關燈睡覺', 'Lights out, bedtime'),
    title: L('晚安', 'Good night'), desc: L('讓電晶體開關截止，LED 熄滅。', 'Turn the transistor switch off so the LED goes dark.'),
    sim: (c) => parts(c, ...FETS).length > 0 && at(val(c.score, 'iled'), (v) => Math.abs(v) < 1e-6) },
  { level: '2-3', icon: 'chip', riddle: L('又矮又胖', 'Short and wide'),
    title: L('胖胖電晶體', 'Chunky transistor'), desc: L('做一顆 W/L ≥ 100 的電晶體。', 'Make a transistor with W/L of 100 or more.'),
    sim: (c) => parts(c, ...FETS).some((p) => num(p, 'w') / num(p, 'l') >= 100) },
  { level: '2-4', icon: 'ruler', riddle: L('瘦長的竹竿', 'A bamboo pole'),
    title: L('竹竿電晶體', 'Beanpole transistor'), desc: L('做一顆長度 L 是寬度 W 十倍以上的電晶體。', 'Make a transistor whose length L is at least ten times its width W.'),
    sim: (c) => parts(c, ...FETS).some((p) => num(p, 'l') >= 10 * num(p, 'w')) },
  // ---- chapter 3 ----
  { level: '3-1', icon: 'copy', riddle: L('影印十份', 'Ten copies, please'),
    title: L('印鈔機', 'Money printer'), desc: L('讓電流鏡印出參考電流的 10 倍以上（≥ 100 µA）。', 'Make the mirror print ten times the reference or more (≥ 100 µA).'),
    sim: (c) => at(val(c.score, 'iout'), (v) => v >= 100e-6) },
  { level: '3-2', icon: 'warning', riddle: L('掉進坑裡', 'Fell into the pit'),
    title: L('三極區探險家', 'Triode explorer'), desc: L('讓放大器的電晶體掉出飽和區，進入三極區。', 'Push the amplifier\'s transistor out of saturation into triode.'),
    sim: (c) => parts(c, ...FETS).some((p) => region(c, p) === 1) },
  { level: '3-3', icon: 'moon', riddle: L('跟屁蟲睡著了', 'The copycat fell asleep'),
    title: L('跟丟了', 'Lost track'), desc: L('讓源極隨耦器的電晶體完全沒有電流，輸出再也跟不上輸入。', 'Starve the follower\'s transistor of all current, so the output stops following.'),
    sim: (c) => parts(c, ...FETS).some((p) => at(partOpVec(c.res, p.name, 'id'), (i) => Math.abs(i) <= 1e-9)) },
  // ---- chapter 4 ----
  { level: '4-1', icon: 'flow', riddle: L('一邊倒', 'All on one side'),
    title: L('蹺蹺板翻了', 'Seesaw tipped over'), desc: L('讓差動對的一邊拿走 20 倍以上的電流。', 'Make one side of the pair carry over twenty times the other\'s current.'),
    sim: (c) => { const ids = parts(c, 'NFET', 'NMOS').map((p) => Math.abs(partOpVec(c.res, p.name, 'id') ?? NaN)).filter(Number.isFinite).sort((a, b) => b - a); return ids.length >= 2 && ids[0] > 1e-9 && ids[0] >= 20 * ids[ids.length - 1]; } },
  { level: '4-2', icon: 'ruler', riddle: L('大長腿', 'Long legs'),
    title: L('長通道', 'Long channel'), desc: L('用長度 L ≥ 4 µm 的電晶體。L 越長，增益越高。', 'Use a transistor with L ≥ 4 µm. The longer L, the higher the gain.'),
    sim: (c) => parts(c, ...FETS).some((p) => num(p, 'l') >= 4e-6) },
  { level: '4-3', icon: 'factory', riddle: L('沒有兩片雪花一樣', 'No two snowflakes alike'),
    title: L('亂數產生器', 'Random-number generator'), desc: L('Monte Carlo 偏移超過 20 mV：電晶體太小，每一顆都不一樣。', 'Over 20 mV of Monte Carlo offset: transistors so small no two are alike.'),
    sim: (c) => at(val(c.score, 'mc'), (v) => v >= 20e-3) },
  // ---- chapter 5 ----
  { level: '5-1a', icon: 'arrowRight', riddle: L('越放越小', 'An amplifier that shrinks'),
    title: L('衰減器', 'Attenuator'), desc: L('讓「放大器」的增益掉到 0 dB 以下。', 'Drop the "amplifier" gain below 0 dB.'),
    sim: (c) => at(val(c.score, 'a'), (v) => v < 0) },
  { level: '5-1b', icon: 'live', riddle: L('停不下來的鞦韆', 'A swing that never stops'),
    title: L('自激振盪', 'Self-oscillation'), desc: L('把相位邊限壓到 10° 以下，輸出會晃個不停。', 'Push the phase margin under 10° and the output rings forever.'),
    sim: (c) => at(val(c.score, 'pm'), (v) => v < 10) },
  { level: '5-1', icon: 'moon', riddle: L('太冷靜了', 'Too calm'),
    title: L('佛系運放', 'Zen op-amp'), desc: L('相位邊限超過 85°：非常穩，但也非常慢。', 'Over 85° of phase margin: very steady, and very slow.'),
    sim: (c) => at(val(c.score, 'pm'), (v) => v >= 85) },
  { level: '5-2', icon: 'sound', riddle: L('吵死了！', 'So noisy!'),
    title: L('雜訊製造機', 'Noise machine'), desc: L('讓輸入雜訊超過 1 µV/√Hz。', 'Make the input noise exceed 1 µV/√Hz.'),
    sim: (c) => at(val(c.score, 'vn'), (v) => v >= 1e-6) },
  // ---- chapter 6 ----
  { level: '6-1a', icon: 'flow', riddle: L('有氣無力', 'Out of breath'),
    title: L('涓流偏壓', 'Trickle bias'), desc: L('電流小到 VEB 掉到 0.55 V 以下。', 'Bias so lightly that VEB drops below 0.55 V.'),
    sim: (c) => at(val(c.score, 'veb'), (v) => v < 0.55) },
  { level: '6-1b', icon: 'ruler', riddle: L('拉開差距', 'Widen the gap'),
    title: L('大落差', 'A big drop'), desc: L('讓 ΔVBE 超過 150 mV：兩邊電流差 40 倍以上才做得到。', 'Push ΔVBE past 150 mV: it takes a current ratio of about 40 or more.'),
    sim: (c) => at(val(c.score, 'dv'), (v) => v >= 0.15) },
  { level: '6-1', icon: 'flame', riddle: L('怕冷又怕熱', 'Hates the cold, hates the heat'),
    title: L('溫度計', 'Thermometer'), desc: L('溫度係數超過 1000 ppm/°C：這不是參考電壓，是溫度計！', 'Over 1000 ppm/°C: that is not a reference, it is a thermometer!'),
    sim: (c) => at(val(c.score, 'tc'), (v) => v >= 1000) },
  { level: '6-2a', icon: 'bolt', riddle: L('巨人的開關', 'A giant\'s switch'),
    title: L('巨無霸開關', 'Colossal switch'), desc: L('用寬度 W ≥ 1 mm 的電晶體。', 'Use a transistor at least 1 mm wide.'),
    sim: (c) => parts(c, ...FETS).some((p) => num(p, 'w') >= 1e-3) },
  { level: '6-2b', icon: 'copy', riddle: L('照抄就好', 'Just copy it'),
    title: L('單位增益', 'Unity gain'), desc: L('讓輸出等於參考電壓（0.9 V）：完全不放大。', 'Make the output equal the reference (0.9 V): no gain at all.'),
    sim: (c) => at(val(c.score, 'vout'), (v) => Math.abs(v - 0.9) <= 0.005) },
  { level: '6-2', icon: 'bolt', riddle: L('光速反應', 'Speed of light'),
    title: L('超高速運放', 'Hyperspeed op-amp'), desc: L('用增益頻寬積 1 GHz 以上的運放。', 'Use an op-amp with a gain-bandwidth of 1 GHz or more.'),
    sim: (c) => parts(c, 'OPAMP').some((p) => num(p, 'gbw') >= 1e9) },
  // ---- layout ----
  { level: '7-0', icon: 'sun', riddle: L('彩虹', 'Rainbow'),
    title: L('調色盤', 'Full palette'), desc: L('在 8 種以上的圖層上都畫東西。', 'Draw on eight or more different layers.'),
    lay: (c) => new Set(c.doc.shapes.map((s) => s.layer)).size >= 8 },
  { level: '7-1', icon: 'ruler', riddle: L('長長的跑道', 'A long runway'),
    title: L('跑道', 'Runway'), desc: L('畫一塊 10 µm 以上長的主動區（diff）。', 'Draw an active (diff) area 10 µm long or more.'),
    lay: (c) => c.doc.shapes.some((s) => s.layer === 'diff' && Math.max(...dims(s)) >= 10000) || c.doc.instances.some((i) => i.params.w * Math.max(1, i.params.nf) >= 10000) },
  { level: '7-2', icon: 'star', riddle: L('滿天星', 'A starry sky'),
    title: L('接觸窗星空', 'Contact constellation'), desc: L('畫 20 個以上的接觸窗（licon 或 mcon）。', 'Draw twenty or more contacts (licon or mcon).'),
    lay: (c) => c.doc.shapes.filter((s) => s.layer === 'licon' || s.layer === 'mcon').length >= 20 },
  { level: '7-3', icon: 'error', riddle: L('錯誤百出', 'A hundred mistakes'),
    title: L('紅色警戒', 'Red alert'), desc: L('一次檢查就拿到 20 個以上的 DRC 錯誤。', 'Get twenty or more DRC errors in a single check.'),
    lay: (c) => c.r.violations.length >= 20 },
  { level: '8-1', icon: 'factory', riddle: L('圈地為王', 'Land grab'),
    title: L('大地主', 'Landlord'), desc: L('LVS 正確，但佈局面積超過 100 µm²。晶片的每一平方微米都要錢！', 'LVS-clean, but over 100 µm² of layout. Every square micron of silicon costs money!'),
    lay: (c) => c.r.lvs.ok && c.r.area >= 100 },
  { level: '8-2', icon: 'warning', riddle: L('貼著牆走', 'Hugging the wall'),
    title: L('井邊住戶', 'Living on the edge'), desc: L('讓電晶體離井邊太近，WPE 偏移超過 10 mV。', 'Put a transistor so close to the well edge that WPE shifts it over 10 mV.'),
    lay: (c) => at(lval(c.r, 'wpe'), (v) => v >= 10) },
  { level: '9-1', icon: 'clock', riddle: L('繞遠路', 'The long way round'),
    title: L('蜿蜒小路', 'Winding road'), desc: L('走線長到延遲超過 0.2 ns，是規格的兩倍。', 'Make the wire so long the delay passes 0.2 ns, twice the spec.'),
    lay: (c) => at(lval(c.r, 'tpd'), (v) => v >= 0.2e-9) },
  { level: '9-2', icon: 'flow', riddle: L('高速公路', 'Superhighway'),
    title: L('八線道', 'Eight-lane highway'), desc: L('畫一條 20 µm 寬以上的金屬線。', 'Draw a metal wire at least 20 µm wide.'),
    lay: (c) => c.doc.shapes.some((s) => (s.layer === 'met1' || s.layer === 'met2') && Math.min(...dims(s)) >= 20000) },
  { level: '10-1', icon: 'trophy', riddle: L('一次就好', 'Once is enough'),
    title: L('一次下線', 'First-time tape-out'), desc: L('這次進關的第一次檢查就 DRC、LVS 全過。', 'Pass DRC and LVS on your very first check of the visit.'),
    lay: (c) => c.checks === 1 && c.r.violations.length === 0 && c.r.lvs.ok },
];

export const riddleOf = (level: string) => RIDDLES.find((r) => r.level === level);

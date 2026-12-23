// Forks: levels whose output steers where the power goes next. After passing one, the player's own circuit becomes a
// junction: turn one knob, it is simulated again, and the reading decides which of two routes gets power.
// A route is a set of levels. Opening it unlocks them, even if their usual prerequisites are not met; a level that
// normally follows the fork waits until its route is opened. Routes never close again (see game/progress.ts).
import type { Localized } from '../i18n';
import type { Circuit } from '../schematic/types';
import { formatEng, parseSpice } from '../schematic/units';
import { evaluate, type SimResult } from '../sim/measure';
import { C, L, X } from './build';

export type Side = 'a' | 'b';
export interface Route { when: Localized; why: Localized; levels: string[] }
export interface Fork {
  lead: Localized;
  knob: Localized;
  /** Knob positions; `start` is where it stands at first. */
  steps: number[];
  start: number;
  /** The knob's reading, from the player's own circuit. */
  label: (c: Circuit, step: number) => string;
  apply: (c: Circuit, step: number) => Circuit;
  reads: Localized;
  read: (r: SimResult) => number;
  show: (v: number) => string;
  /** Where the needle points: 0 (far left, route a) … 1 (far right, route b). */
  pos: (v: number) => number;
  side: (v: number) => Side | null;
  /** What to say when the needle is between the routes. */
  between: (v: number) => Localized;
  /** Brightness of the lamp in the picture, for forks that have one. */
  glow?: (v: number) => number;
  a: Route; b: Route;
}

const A = (v: number) => formatEng(v, 'A', 3), V = (v: number) => `${v.toFixed(2)} V`;
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const logPos = (lo: number, hi: number) => (v: number) => clamp(Math.log10(Math.max(v, lo) / lo) / Math.log10(hi / lo));
const NEITHER = L('兩邊都還不到。再轉。', 'Not enough for either side. Keep turning.');
const set = (c: Circuit, name: string, params: Record<string, string>): Circuit =>
  ({ ...c, parts: c.parts.map((p) => (p.name === name ? { ...p, params: { ...p.params, ...params } } : p)) });
const num = (v: number) => String(Number(v.toPrecision(6)));
const current = (part: string) => (r: SimResult) => evaluate({ kind: 'op_i', part }, r);
const volts = (node: string) => (r: SimResult) => evaluate({ kind: 'op_v', node }, r);
/** The player's only resistor, scaled. */
const theR = (c: Circuit) => c.parts.find((p) => p.kind === 'R');
const scaleR = (c: Circuit, k: number) => { const r = theR(c); return r ? set(c, r.name, { value: num(parseSpice(r.params.value) * k) }) : c; };
const labelR = (c: Circuit, k: number) => formatEng(parseSpice(theR(c)?.params.value ?? '1k') * k, 'Ω', 3);
/** The mirror's output transistor: the one that feeds the output meter. */
const outFet = (c: Circuit) => { const net = c.parts.find((p) => p.name === 'VOUT')?.nets.p; return c.parts.find((p) => p.kind === 'NMOS' && p.nets.d === net); };

export const FORKS: Record<string, Fork> = {
  '0-1': {
    lead: L('你的電阻現在管一個路口。流過去的多寡，決定往哪邊走。', 'Your resistor runs a junction now. How much gets through decides which way it goes.'),
    knob: L('電阻換成', 'Change the resistor to'), steps: [0.1, 0.3, 1, 3, 10], start: 2, label: labelR, apply: scaleR,
    reads: L('電流', 'Current'), read: current('V1'), show: A, pos: logPos(1e-4, 1e-2), side: (v) => (v <= 0.4e-3 ? 'a' : v >= 2.9e-3 ? 'b' : null), between: () => NEITHER,
    a: { when: L('細細地流，0.4 mA 以下', 'A trickle, under 0.4 mA'), why: L('省著用。去玩電阻的組合。', 'Thrifty. Go and combine resistors.'), levels: ['0-3', '1-1'] },
    b: { when: L('大口地流，3 mA 以上', 'A gulp, over 3 mA'), why: L('夠點一盞燈了。', 'Enough to light a lamp.'), levels: ['0-2'] },
  },
  '0-2': {
    lead: L('燈多亮，你決定。亮的跟暗的會照到不同的地方。', 'You decide how bright it is. Bright and dim light up different places.'),
    knob: L('電阻換成', 'Change the resistor to'), steps: [0.5, 0.7, 1, 2, 4], start: 2, label: labelR, apply: scaleR,
    reads: L('LED 電流', 'LED current'), read: current('LED1'), show: A, pos: logPos(3e-3, 27e-3), side: (v) => (v > 25e-3 || v < 0.5e-3 ? null : v < 9e-3 ? 'a' : 'b'),
    between: (v) => (v > 25e-3 ? L('太亮了，快燒了。轉回來。', 'Too bright, it\'s about to burn. Turn it back.') : L('太暗，什麼都照不到。', 'Too dim to light anything.')),
    glow: (v) => clamp(Math.sqrt(v / 15e-3)),
    a: { when: L('暗暗的，9 mA 以下', 'Dim, under 9 mA'), why: L('慢慢來。去看會拖時間的零件。', 'No rush. Meet the part that takes its time.'), levels: ['1-2'] },
    b: { when: L('很亮，9 mA 以上', 'Bright, over 9 mA'), why: L('照到 LED 的親戚了。', 'It lights up the LED\'s relatives.'), levels: ['2-1'] },
  },
  '2-2': {
    lead: L('這是開關。開跟關，通往不同的地方。', 'This is a switch. On and off lead to different places.'),
    knob: L('閘極電壓', 'Gate voltage'), steps: [0, 0.6, 1, 1.4, 1.8], start: 2, label: (_, v) => V(v), apply: (c, v) => set(c, 'V2', { dc: num(v) }),
    reads: L('LED 電流', 'LED current'), read: current('LED1'), show: (v) => (v < 1e-6 ? '0 A' : A(v)), pos: (v) => clamp(v / 10e-3), side: (v) => (v <= 0.1e-3 ? 'a' : v >= 7.9e-3 ? 'b' : null),
    between: () => L('半開半關，誰也沒到。', 'Half open. It reaches nobody.'), glow: (v) => clamp(Math.sqrt(Math.max(0, v) / 12e-3)),
    a: { when: L('關掉，燈不亮', 'Off, no light'), why: L('趁它沒通電，拆開看它長什麼樣子。', 'While the power is off, open it up and see what it looks like.'), levels: ['7-0'] },
    b: { when: L('打開，燈亮了', 'On, the light is lit'), why: L('電過來了。去管它流多少。', 'The current is here. Go and control how much.'), levels: ['2-3'] },
  },
  '3-1': {
    lead: L('影印機可以印大張，也可以印小張。', 'The copier prints big and small.'),
    knob: L('右邊那顆的寬度', 'Width of the right transistor'), steps: [0.25, 0.5, 1, 2, 4], start: 2,
    label: (c, k) => `${num(parseSpice(outFet(c)?.params.w ?? '2u') * k * 1e6)} µm`, apply: (c, k) => { const m = outFet(c); return m ? set(c, m.name, { w: num(parseSpice(m.params.w) * k) }) : c; },
    reads: L('印出來的電流', 'Printed current'), read: current('VOUT'), show: A, pos: logPos(5e-6, 80e-6), side: (v) => (v <= 12e-6 ? 'a' : v >= 35e-6 ? 'b' : null), between: () => NEITHER,
    a: { when: L('印小張，12 µA 以下', 'Small, under 12 µA'), why: L('小電流，安靜。給麥克風用。', 'A small, quiet current. For the microphone.'), levels: ['3-2'] },
    b: { when: L('印大張，35 µA 以上', 'Big, over 35 µA'), why: L('大電流，夠推耳機，也夠兩邊分。', 'Big enough to push an earphone, or to share between two.'), levels: ['4-1', '3-3'] },
  },
  '4-1': {
    lead: L('蹺蹺板往哪邊倒，電就往哪邊滾。', 'Whichever way the seesaw tips, that\'s where the power rolls.'),
    knob: L('inp 比 inn 高', 'inp above inn by'), steps: [-0.1, -0.02, 0, 0.02, 0.1], start: 2, label: (_, d) => `${d > 0 ? '+' : ''}${(d * 1e3).toFixed(0)} mV`,
    apply: (c, d) => set(set(c, 'VIP', { dc: num(0.9 + d / 2) }), 'VIN', { dc: num(0.9 - d / 2) }),
    reads: L('輸出差', 'Output difference'), read: (r) => volts('outp')(r) - volts('outn')(r), show: (v) => `${v > 0 ? '+' : ''}${v.toFixed(2)} V`,
    pos: (v) => clamp(0.5 + v / 1.2), side: (v) => (v <= -0.3 ? 'a' : v >= 0.3 ? 'b' : null), between: () => L('還平平的。推一邊。', 'Still level. Push one side.'),
    a: { when: L('往左倒', 'Tips left'), why: L('世上沒有完全平的蹺蹺板。先去找一把尺。', 'No seesaw is ever quite level. Go and find a ruler first.'), levels: ['6-1a', '4-3'] },
    b: { when: L('往右倒', 'Tips right'), why: L('去把它接成真正的放大器。', 'Go and turn it into a real amplifier.'), levels: ['4-2'] },
  },
  '5-1': {
    lead: L('把回授拆掉，放大器就變成裁判：哪邊高，它就倒向哪邊。', 'Take the feedback off and the amplifier turns into a referee. It sides with whoever is higher.'),
    knob: L('+ 端電壓（− 端是 0.90 V）', 'Voltage at + (− is at 0.90 V)'), steps: [0.8, 0.88, 0.92, 1], start: 1, label: (_, v) => V(v),
    apply: (c, v) => ({ ...set(c, 'VP', { dc: num(v) }), parts: [...set(c, 'VP', { dc: num(v) }).parts.filter((p) => p.name !== 'LFB' && p.name !== 'CFB'), X('V', 'VREF9', { dc: '0.9' }, { p: 'vn', n: '0' })] }),
    reads: L('輸出', 'Output'), read: volts('out'), show: V, pos: (v) => clamp(v / 1.8), side: (v) => (v <= 0.5 ? 'a' : v >= 1.3 ? 'b' : null), between: () => L('裁判還在猶豫。', 'The referee can\'t decide.'),
    a: { when: L('判「太低」，輸出掉到底', 'Ruled too low: the output drops'), why: L('低是跟誰比？去做一把準的尺。', 'Low compared with what? Go and make a ruler.'), levels: ['6-1a', '6-1b'] },
    b: { when: L('判「夠高」，輸出衝到頂', 'Ruled high enough: the output shoots up'), why: L('電夠了。去開電池的閥門。', 'Plenty of power. Go and open the battery valve.'), levels: ['6-2a'] },
  },
  '7-3': {
    lead: L('你畫的反相器愛唱反調。按下去，它就關；放開，它就開。', 'The inverter you drew likes to disagree. Press and it goes off. Let go and it comes on.'),
    knob: L('按鈕 in', 'The button, in'), steps: [0, 0.9, 1.8], start: 1, label: (_, v) => (v === 0 ? '0' : v === 1.8 ? '1' : '0.9 V'),
    apply: (c, v) => C(...c.parts.map((p) => ({ ...p, nets: Object.fromEntries(Object.entries(p.nets).map(([k, n]) => [k, n === 'gnd' ? '0' : n])) })), X('V', 'VDD', { dc: '1.8' }, { p: 'vdd', n: '0' }), X('V', 'VBTN', { dc: num(v) }, { p: 'in', n: '0' })),
    reads: L('輸出', 'Output'), read: volts('out'), show: V, pos: (v) => clamp(v / 1.8), side: (v) => (v <= 0.2 ? 'a' : v >= 1.6 ? 'b' : null), between: () => L('按到一半，它不知道聽誰的。', 'Half pressed. It doesn\'t know what to do.'),
    a: { when: L('輸出 0，睡著', 'Output 0: asleep'), why: L('拉一條長線去把它叫醒。', 'Run a long wire over there and wake it.'), levels: ['9-1'] },
    b: { when: L('輸出 1，醒著', 'Output 1: awake'), why: L('去幫放大器排座位。', 'Go and arrange seats for the amplifier.'), levels: ['8-1'] },
  },
};

export const sides: Side[] = ['a', 'b'];
/** The fork route a level belongs to, if any. */
export const routeTo = (levelId: string) => Object.entries(FORKS).flatMap(([id, f]) => sides.filter((s) => f[s].levels.includes(levelId)).map((side) => ({ fork: id, side })));

import { contactStack } from '../layout/pcell';
import type { LayerId, Layout, Shape } from '../layout/types';
import { emptyLayout } from '../layout/types';
import { C, L, X } from './build';
import { inverter, inverterRef } from './ch7';
import { rowLayout } from './layoutKit';
import type { Chapter, LayoutLevel } from './types';

const DRC = { id: 'drc', label: L('DRC 全部通過', 'DRC clean'), kind: 'drc' as const };
const LVS = { id: 'lvs', label: L('LVS 與電路圖一致', 'LVS matches the schematic'), kind: 'lvs' as const };
let seq = 0;
const sh = (layer: LayerId, x0: number, y0: number, x1: number, y1: number): Shape => ({ id: `n9${seq++}`, layer, x0, y0, x1, y1 });

// ---------- 9-1: an inverter whose pins are far away ----------
/** The chapter-7 inverter with its in / out pins dragged `len` µm away on `layer`. */
function farInverter(len: number, layer: 'met1' | 'li1', width?: number): Layout {
  const l = structuredClone(inverter(2600));
  const far = len * 1000, h = width ? width / 2 : layer === 'met1' ? 115 : 85;
  // every label is a pin: drop the inverter's own in / out labels so the far ends are the only pins
  l.labels = l.labels.filter((x) => x.text !== 'in' && x.text !== 'out');
  // in: from the NMOS gate contact (365, 1265) to the left
  l.shapes.push(sh(layer, -far - h, 1265 - h, 480, 1265 + h));
  l.labels.push({ id: `n9l${seq++}`, layer, text: 'in', x: -far, y: 1265 });
  // out: from the vertical out wire (x = 1000) to the right
  if (layer === 'li1') l.shapes.push(...contactStack('mcon', 1000, 2000).map((p) => sh(p.layer, p.box.x0, p.box.y0, p.box.x1, p.box.y1)));
  l.shapes.push(sh(layer, 885, 2000 - h, far + h, 2000 + h));
  l.labels.push({ id: `n9l${seq++}`, layer, text: 'out', x: far, y: 2000 });
  return l;
}
const invBench = {
  parts: [
    X('V', 'VDD', { dc: '1.8' }, { p: 'vdd', n: '0' }),
    X('V', 'VIN', { dc: '0', tran: 'PULSE(0 1.8 50p 10p 10p 500p 1.1n)' }, { p: 'in', n: '0' }),
    X('C', 'CL', { value: '20f' }, { p: 'out', n: '0' }),
  ],
  analyses: [{ kind: 'tran' as const, tstep: '1p', tstop: '600p' }],
};
const delay = { kind: 'tran_delay' as const, from: 'in', to: 'out', level: 0.9, edgeFrom: 'rise' as const, edgeTo: 'fall' as const };

// ---------- 9-2: source degeneration from a long, thin ground wire ----------
const degRef = C(X('NFET', 'MN', { w: '20u', l: '0.5u', nf: '10' }, { d: 'd', g: 'g', s: 'gnd', b: 'gnd' }));
const degenerate = (width: number) => rowLayout({
  type: 'nmos', wf: 2000, l: 500,
  units: Array.from({ length: 10 }, () => ({ dev: 'N', g: 'g', s: 'gnd', d: 'd' })),
  labels: ['d', 'g', 'gnd'],
  stubs: { gnd: { x: -40000, width } },
});
const degBench = {
  parts: [X('V', 'VG', { dc: '1.8' }, { p: 'g', n: '0' }), X('V', 'VD', { dc: '1.8' }, { p: 'd', n: '0' })],
  analyses: [{ kind: 'op' as const }],
};

const levels: LayoutLevel[] = [
  {
    id: '9-1', chapter: 9, mode: 'layout',
    title: L('寄生 RC：走線也有代價', 'Parasitic RC: wires are not free'),
    story: L('開關在最左邊，要叫醒的傢伙在最右邊，中間 200 µm。對訊號來說是長途。', 'The button is far left, the one to wake is far right, 200 µm apart. For a signal that\'s a road trip.'),
    objective: L('反相器的 in 接腳放在 x ≤ −100 µm、out 接腳放在 x ≥ 100 µm（負載 20 fF）。Post-layout 傳遞延遲 ≤ 100 ps。', 'Put the inverter\'s in pin at x ≤ −100 µm and its out pin at x ≥ 100 µm (20 fF load). Post-layout propagation delay ≤ 100 ps.'),
    concept: {
      title: L('Pre-sim vs. Post-sim', 'Pre-sim vs. post-sim'),
      body: L('長途走金屬。li1 的電阻大約是 met1 的 100 倍。', 'Take metal for long trips. li1 has about 100 times the resistance of met1.'),
    },
    hints: [
      L('從第 7 章的反相器開始（教師模式可以載入），把 in、out 用長導線拉到指定位置，接腳標籤放在導線末端。', 'Start from your chapter-7 inverter (teacher mode can load it). Run long wires out to the required positions and put the pin labels at their ends.'),
      L('比較「Post-sim」分頁裡 pre 與 post 的延遲。li1 的電阻比 met1 大很多，長線要用 met1。', 'Compare the pre and post delays in the Post-sim tab. li1 is far more resistive than met1, so use met1 for the long runs.'),
      L('★★：met1 電阻已經很小，延遲主要來自導線電容。把長線畫細（最小 0.14 µm），面積電容和邊緣電容都會變小。', '★★: met1 resistance is already tiny, so the delay comes from wire capacitance. Draw the long wires narrower (0.14 µm minimum) to trim area and fringe capacitance.'),
    ],
    reference: inverterRef, ports: ['in', 'out', 'vdd', 'gnd'], checkBody: true, pcells: ['nmos', 'pmos', 'ptap', 'ntap'],
    bench: invBench,
    start: emptyLayout(),
    specs: [
      DRC, LVS,
      { id: 'pin-in', label: L('in 接腳在 x ≤ −100 µm', 'in pin at x ≤ −100 µm'), kind: 'pinRegion', pin: 'in', region: { x1: -100 } },
      { id: 'pin-out', label: L('out 接腳在 x ≥ 100 µm', 'out pin at x ≥ 100 µm'), kind: 'pinRegion', pin: 'out', region: { x0: 100 } },
      { id: 'tpd', label: L('Post-sim 延遲 ≤ 100 ps', 'Post-sim delay ≤ 100 ps'), kind: 'post', measure: delay, max: 100e-12, unit: 's' },
    ],
    stars: [[{ id: 'tpd2', label: L('Post-sim 延遲 ≤ 69.3 ps', 'Post-sim delay ≤ 69.3 ps'), kind: 'post', measure: delay, max: 69.3e-12, unit: 's' }]],
    solutions: [
      { stars: 0, layout: farInverter(100, 'li1') },
      { stars: 1, layout: farInverter(100, 'met1') },
      { stars: 2, layout: farInverter(100, 'met1', 140) },
    ],
  },
  {
    id: '9-2', chapter: 9, mode: 'layout', skipTest: true,
    title: L('IR drop：細細的地線', 'IR drop: a thin ground wire'),
    story: L('這顆電晶體一口氣要喝好幾 mA，你卻只給它一根吸管。', 'This transistor gulps several mA, and you gave it a straw.'),
    objective: L('NMOS（10 個 finger，總 W = 20 µm、L = 0.5 µm），gnd 接腳放在 x ≤ −35 µm。Post-sim 的汲極電流要達到 pre-sim 的 97% 以上。', 'An NMOS (10 fingers, total W = 20 µm, L = 0.5 µm) with its gnd pin at x ≤ −35 µm. The post-layout drain current must reach at least 97% of the pre-layout value.'),
    concept: {
      title: L('IR drop 與電遷移', 'IR drop and electromigration'),
      body: L('線寬加倍，電阻減半，路上掉的電壓也減半。', 'Double the width: half the resistance, half the voltage lost on the way.'),
    },
    hints: [
      L('用 NMOS PCell，W = 20 µm、L = 0.5 µm、nf = 10（或放 10 顆 2 µm 的單元並聯）。', 'Use an NMOS PCell with W = 20 µm, L = 0.5 µm, nf = 10 (or ten 2 µm units in parallel).'),
      L('所有源極用 met1 連起來，再拉一條 met1 到 x = −40 µm 放 gnd 標籤。', 'Join every source on met1, then run a met1 line out to x = −40 µm for the gnd label.'),
      L('0.14 µm 寬、40 µm 長的 met1 大約是 36 Ω。乘上 4.6 mA，壓降多少？把線加寬到 4 µm 以上試試；★★ 要 10 µm 左右。', 'A 0.14 µm × 40 µm met1 line is about 36 Ω. Times 4.6 mA — how big is the drop? Widen it to 4 µm or more; ★★ needs about 10 µm.'),
    ],
    reference: degRef, ports: ['d', 'g', 'gnd'], pcells: ['nmos', 'ptap'],
    bench: degBench,
    start: emptyLayout(),
    specs: [
      DRC, LVS,
      { id: 'pin-gnd', label: L('gnd 接腳在 x ≤ −35 µm', 'gnd pin at x ≤ −35 µm'), kind: 'pinRegion', pin: 'gnd', region: { x1: -35 } },
      { id: 'id', label: L('Post-sim 汲極電流 ≥ 4.50 mA（pre-sim 的 97%）', 'Post-sim drain current ≥ 4.50 mA (97% of pre-sim)'), kind: 'post', measure: { kind: 'op_i', part: 'VD' }, min: 4.499e-3, unit: 'A' },
    ],
    stars: [[{ id: 'id2', label: L('Post-sim 汲極電流 ≥ 4.53 mA（pre-sim 的 97.7%）', 'Post-sim drain current ≥ 4.53 mA (97.7% of pre-sim)'), kind: 'post', measure: { kind: 'op_i', part: 'VD' }, min: 4.53e-3, unit: 'A' }]],
    solutions: [
      { stars: 0, layout: degenerate(140) },
      { stars: 0, layout: degenerate(1000) },
      { stars: 1, layout: degenerate(4000) },
      { stars: 2, layout: degenerate(10000) },
    ],
  },
];

export const ch9: Chapter = {
  id: 9,
  title: L('第 9 章：Post-layout 模擬', 'Chapter 9: Post-layout simulation'),
  intro: L('線會拖慢訊號，也會吃掉電壓。圖上沒說，現在告訴你。', 'Wires slow signals down and eat voltage. The schematic never mentioned it.'),
  levels,
};

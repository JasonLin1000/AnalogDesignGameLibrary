import { contactStack, instanceTerminals } from '../layout/pcell';
import type { Box, Instance, LayerId, Layout, LLabel, Shape } from '../layout/types';
import { emptyLayout } from '../layout/types';
import { C, L, X } from './build';
import type { Chapter, LayoutLevel } from './types';

// ---------- helpers for building reference layouts ----------
let seq = 0;
const sh = (layer: LayerId, x0: number, y0: number, x1: number, y1: number): Shape => ({ id: `c7s${seq++}`, layer, x0, y0, x1, y1 });
const lb = (layer: LayerId, text: string, x: number, y: number): LLabel => ({ id: `c7l${seq++}`, layer, text, x, y });
const inst = (kind: Instance['kind'], name: string, x: number, y: number, w: number, l: number, nf = 1): Instance =>
  ({ id: `c7i${seq++}`, kind, name, x, y, params: { w, l, nf } });
const mid = (b: Box) => ({ x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2 });
const stack = (kind: 'licon' | 'mcon' | 'via', x: number, y: number) => contactStack(kind, x, y).map((p) => sh(p.layer, p.box.x0, p.box.y0, p.box.x1, p.box.y1));
const m1 = (x0: number, y0: number, x1: number, y1: number) => sh('met1', Math.min(x0, x1), Math.min(y0, y1), Math.max(x0, x1), Math.max(y0, y1));

const tr = (zh: string, en: string) => L(zh, en);
const DRC = { id: 'drc', label: tr('DRC 全部通過', 'DRC clean'), kind: 'drc' as const };
const LVS = { id: 'lvs', label: tr('LVS 與電路圖一致', 'LVS matches the schematic'), kind: 'lvs' as const };
const area = (max: number) => ({ id: `area${max}`, label: tr(`面積 ≤ ${max} µm²`, `Area ≤ ${max} µm²`), kind: 'area' as const, max });
const pinsOn = (layer: LayerId) => ({ id: `pins-${layer}`, label: tr(`所有接腳標籤都在 ${layer}`, `All pin labels on ${layer}`), kind: 'pins' as const, layer });

// ---------- 7-1: hand-drawn transistor ----------
const nfet1 = C(X('NFET', 'M1', { w: '1u', l: '0.15u', nf: '1' }, { d: 'd', g: 'g', s: 's', b: 'gnd' }));
const handDrawn = (diffW: number, sd: number): Layout => ({
  shapes: [sh('diff', 0, 0, 2 * sd + 150, diffW), sh('poly', sd, -130, sd + 150, diffW + 130)],
  labels: [lb('diff', 's', sd / 2, diffW / 2), lb('diff', 'd', sd + 150 + sd / 2, diffW / 2), lb('poly', 'g', sd + 75, diffW + 65)],
  instances: [],
});

// ---------- 7-2: transistor with metal pins ----------
function metalPins(): Layout {
  const m = inst('nmos', 'M1', 0, 0, 1000, 150);
  const t = instanceTerminals(m);
  const shapes: Shape[] = [];
  const labels: LLabel[] = [];
  const pin = (b: Box, name: string) => { const c = mid(b); shapes.push(...stack('mcon', c.x, c.y)); labels.push(lb('met1', name, c.x, c.y)); };
  pin(t.g!, 'g'); pin(t.sd[0], 's'); pin(t.sd[1], 'd');
  return { shapes, labels, instances: [m] };
}

// ---------- 7-3: CMOS inverter ----------
export const inverterRef = C(
  X('NFET', 'MN', { w: '1u', l: '0.15u', nf: '1' }, { d: 'out', g: 'in', s: 'gnd', b: 'gnd' }),
  X('PFET', 'MP', { w: '2u', l: '0.15u', nf: '1' }, { d: 'out', g: 'in', s: 'vdd', b: 'vdd' }),
);
export function inverter(gap = 2600): Layout {
  const mn = inst('nmos', 'MN', 0, 0, 1000, 150);
  const mp = inst('pmos', 'MP', 0, gap, 2000, 150);
  const pt = inst('ptap', 'T1', -900, 300, 600, 400);
  const nt = inst('ntap', 'T2', -900, gap + 800, 600, 400);
  const tn = instanceTerminals(mn), tp = instanceTerminals(mp), ttp = instanceTerminals(pt), ttn = instanceTerminals(nt);
  const shapes: Shape[] = [];
  const labels: LLabel[] = [];
  // gates: a poly bridge from the NMOS gate head up to the PMOS finger
  shapes.push(sh('poly', 290, 1400, 440, gap - 130));
  // in: pin on the NMOS gate contact
  const g = mid(tn.g!); shapes.push(...stack('mcon', g.x, g.y)); labels.push(lb('met1', 'in', g.x, g.y));
  // gnd: ptap ↔ NMOS source
  const a = mid(ttp.tap!), s0 = { x: mid(tn.sd[0]).x, y: a.y };
  shapes.push(...stack('mcon', a.x, a.y), ...stack('mcon', s0.x, s0.y), m1(a.x - 115, a.y - 115, s0.x + 115, a.y + 115));
  labels.push(lb('met1', 'gnd', a.x, a.y));
  // vdd: ntap ↔ PMOS source
  const b = mid(ttn.tap!), p0 = { x: mid(tp.sd[0]).x, y: b.y };
  shapes.push(...stack('mcon', b.x, b.y), ...stack('mcon', p0.x, p0.y), m1(b.x - 115, b.y - 115, p0.x + 115, b.y + 115));
  labels.push(lb('met1', 'vdd', b.x, b.y));
  // out: NMOS drain ↔ PMOS drain, routed to the right of the gate contacts
  const dn = { x: mid(tn.sd[1]).x, y: a.y }, dp = { x: mid(tp.sd[1]).x, y: b.y };
  const xr = 1000;
  shapes.push(...stack('mcon', dn.x, dn.y), ...stack('mcon', dp.x, dp.y));
  shapes.push(m1(dn.x - 115, dn.y - 115, xr + 115, dn.y + 115), m1(xr - 115, dn.y - 115, xr + 115, dp.y + 115), m1(dp.x - 115, dp.y - 115, xr + 115, dp.y + 115));
  labels.push(lb('met1', 'out', xr, (dn.y + dp.y) / 2));
  return { shapes, labels, instances: [mn, mp, pt, nt] };
}

// ---------- 7-0: tool tutorial (PCell + labels on li1) ----------
function tutorialLayout(): Layout {
  const m = inst('nmos', 'M1', 0, 0, 1000, 150);
  const t = instanceTerminals(m);
  const at = (b: Box, name: string) => { const c = mid(b); return lb('li1', name, c.x, c.y); };
  return { shapes: [], labels: [at(t.g!, 'g'), at(t.sd[0], 's'), at(t.sd[1], 'd')], instances: [m] };
}

const ch7Levels: LayoutLevel[] = [
  {
    id: '7-0', chapter: 7, mode: 'layout',
    title: tr('工具教學：Layout 編輯器', 'Tool tutorial: the layout editor'),
    story: tr('從今天起不畫符號了。工廠看不懂符號，他們只看形狀。', 'No more symbols from today. The factory can\'t read them. It only looks at shapes.'),
    objective: tr('照著清單放一顆 NMOS PCell，在它的三個 li1 端子標上 d、g、s，然後按「檢查」。', 'Follow the checklist: place an NMOS PCell, label its three li1 terminals d, g and s, then press Check.'),
    concept: {
      title: tr('Layout 編輯器', 'The layout editor'),
      body: tr('「檢查」看兩件事：畫得合不合規矩，還有跟電路圖一不一樣。', 'Check asks two things: does it follow the rules, and does it match the schematic.'),
    },
    guide: [
      { key: 'pcell', target: 'toolbar', text: tr('按 [I] 或上面的「PCell」，放一顆 NMOS。尺寸不用改。', 'Press [I] or PCell above and place an NMOS. Keep the default size.') },
      { key: 'props', target: 'canvas', text: tr('雙擊它，看看可以改哪些數字，再按取消。', 'Double-click it, see what can be changed, then cancel.') },
      { key: 'ruler', target: 'canvas', text: tr('按 [K]，量一下紅色那條有多寬。', 'Press [K] and measure how wide the red strip is.') },
      { key: 'layer', target: 'layers', text: tr('按 [6]，或點右邊的 li1。', 'Press [6], or click li1 on the right.') },
      { key: 'rect', target: 'canvas', text: tr('按 [R]，在空白處拖出一個矩形。', 'Press [R] and drag out a rectangle in empty space.') },
      { key: 'del', target: 'canvas', text: tr('用不到了。選取它，按 [Delete]。', 'We don\'t need it. Select it and press [Delete].') },
      { key: 'label', target: 'canvas', text: tr('按 [L] 貼名牌：上面的閘極是 g，左右兩條紫色是 s 和 d。', 'Press [L] to label: the gate on top is g, the two purple strips are s and d.') },
      { key: 'net', target: 'canvas', text: tr('按 [N]，再點一條紫色。連在一起的會亮起來。', 'Press [N] and click a purple strip. Everything connected lights up.') },
      { key: 'check', target: 'run', text: tr('按「檢查」。', 'Press Check.') },
    ],
    hints: [
      L('左邊的清單會一步一步告訴你要做什麼。滾輪縮放、拖曳空白處平移，按 F 把整個 layout 縮放到畫面中。', 'The checklist on the left walks you through each step. Wheel to zoom, drag empty space to pan, and press F to fit the whole layout.'),
      L('標籤會放在「目前選取的圖層」上，所以放 d、g、s 前要先選 li1。', 'Labels go on the currently selected layer, so pick li1 before placing d, g and s.'),
      L('放一顆 NMOS PCell，在它左、中、右三個 li1 接點分別放 s、g、d 標籤（依清單），然後按「檢查」。', 'Place an NMOS PCell, put labels on its three li1 terminals as the checklist says, then press Check.'),
    ],
    reference: nfet1, ports: ['d', 'g', 's'], pcells: ['nmos'],
    start: emptyLayout(),
    specs: [DRC, LVS],
    solutions: [{ stars: 1, layout: tutorialLayout() }],
  },
  {
    id: '7-1', chapter: 7, mode: 'layout',
    title: tr('畫出第一顆電晶體', 'Draw your first transistor'),
    story: tr('電晶體的真面目：一條紅的跨過一塊綠的。就這樣。我當年也很失望。', 'What a transistor really looks like: a red strip across a green block. That\'s it. I was disappointed too.'),
    objective: tr('不用 PCell，親手畫出 W = 1 µm、L = 0.15 µm 的 NMOS，並在 d、g、s 放上標籤。', 'Without PCells, hand-draw an NMOS with W = 1 µm and L = 0.15 µm, and label d, g and s.'),
    concept: {
      title: tr('W、L 與設計規則', 'W, L and design rules'),
      body: tr('紅色有多窄，L 就多短。綠色被跨過的那一段是 W。', 'How narrow the red is, that\'s L. How much green it crosses, that\'s W.'),
    },
    hints: [
      tr('按 2 選 diff 圖層、按 R，拖曳畫出 0.65 × 1 µm 的矩形。', 'Press 2 to pick the diff layer, press R and drag a 0.65 × 1 µm rectangle.'),
      tr('按 4 選 poly，畫一條 0.15 µm 寬的直條橫跨 diff，上下各多伸出 0.13 µm。按 K 可以量距離。', 'Press 4 for poly and draw a 0.15 µm wide bar across the diff, extending 0.13 µm above and below. Press K to measure.'),
      tr('雙擊矩形可以直接輸入座標。標籤：選好圖層（diff 或 poly）再按 L。', 'Double-click a rectangle to type exact coordinates. Labels: pick the layer (diff or poly), then press L.'),
    ],
    reference: nfet1, ports: ['d', 'g', 's'], pcells: [],
    start: emptyLayout(),
    specs: [DRC, LVS],
    stars: [[area(0.85)]],
    solutions: [
      { stars: 1, layout: handDrawn(1000, 400) },
      { stars: 2, layout: handDrawn(1000, 250) },
    ],
  },
  {
    id: '7-2', chapter: 7, mode: 'layout',
    title: tr('接觸窗與金屬', 'Contacts and metal'),
    story: tr('電晶體在一樓，電在三樓。沒有樓梯，誰也見不到誰。', 'The transistor lives on the ground floor. The power is on the third. No stairs, no meeting.'),
    objective: tr('用 NMOS PCell，把 d、g、s 三個接腳都拉到 met1 並標籤。', 'Using the NMOS PCell, bring d, g and s up to met1 and label them there.'),
    concept: {
      title: tr('接觸窗堆疊', 'Contact stacks'),
      body: tr('一層一層上去，不能跳：diff → licon → li1 → mcon → met1。', 'One floor at a time, no skipping: diff → licon → li1 → mcon → met1.'),
    },
    hints: [
      tr('按 I 放 NMOS PCell（W = 1 µm、L = 0.15 µm）。它已經幫你畫好 licon 和 li1。', 'Press I to place an NMOS PCell (W = 1 µm, L = 0.15 µm). It already includes licon and li1.'),
      tr('按 O 切換到 mcon 堆疊，點在每個紫色 li1 條上：會放好 mcon 和 met1 方塊。', 'Press O until it shows mcon, then click on each purple li1 strip: it drops an mcon with a met1 pad.'),
      tr('按 8 選 met1，再按 L 放 d、g、s 標籤在 met1 方塊上。', 'Press 8 for met1, then press L to put the d, g, s labels on the met1 pads.'),
    ],
    reference: nfet1, ports: ['d', 'g', 's'], pcells: ['nmos'],
    start: emptyLayout(),
    specs: [DRC, LVS, pinsOn('met1')],
    stars: [[area(2.0)]],
    solutions: [{ stars: 2, layout: metalPins() }],
  },
  {
    id: '7-3', chapter: 7, mode: 'layout', skipTest: true,
    title: tr('CMOS 反相器', 'CMOS inverter'),
    story: tr('助聽器要有開關。按一下醒來，再按一下睡著。我也很想要一個。', 'The hearing aid needs a button. Press to wake, press to sleep. I\'d like one of those myself.'),
    objective: tr('畫出反相器（NMOS 1 µm、PMOS 2 µm，L = 0.15 µm），含基體接點；in、out、vdd、gnd 接腳都在 met1。', 'Lay out an inverter (NMOS 1 µm, PMOS 2 µm, L = 0.15 µm) with body taps; pins in, out, vdd and gnd on met1.'),
    concept: {
      title: tr('井、基體接點與閂鎖效應', 'Wells, taps and latch-up'),
      body: tr('N 井接 vdd，基板接 gnd。少接一個，晶片可能把自己短路燒掉。', 'N-well to vdd, substrate to gnd. Miss one and the chip may short itself to death.'),
    },
    hints: [
      L('NMOS 在下、PMOS（W = 2 µm）在上，閘極對齊。N 井要離 NMOS 的 diff 至少 0.34 µm。', 'NMOS below, PMOS (W = 2 µm) above, gates aligned. The N-well must stay 0.34 µm from the NMOS diff.'),
      L('用一條 poly 把兩個閘極接起來，它們就是同一個 in。ptap 放 NMOS 旁接 gnd；ntap 放 PMOS 旁、N 井和 PMOS 的重疊，接 vdd。', 'Join both gates with a poly bar so they are one "in". A ptap next to the NMOS goes to gnd; an ntap next to the PMOS, its well overlapping the PMOS well, goes to vdd.'),
      L('out 的 met1 繞到右側，避開閘極的 met1 方塊。用 N（網路高亮）檢查每條線連到哪裡。', 'Route the out met1 around the right side, clear of the gate pad. Use N (net highlight) to see what each wire connects to.'),
    ],
    reference: inverterRef, ports: ['in', 'out', 'vdd', 'gnd'], checkBody: true, pcells: ['nmos', 'pmos', 'ptap', 'ntap'],
    start: emptyLayout(),
    specs: [DRC, LVS, pinsOn('met1')],
    stars: [[area(12)]],
    solutions: [
      { stars: 1, layout: inverter(3400) },
      { stars: 2, layout: inverter(2600) },
    ],
  },
];

export const ch7: Chapter = {
  id: 7,
  title: L('第 7 章：Layout 入門', 'Chapter 7: Layout basics'),
  intro: L('符號收起來。從這章開始，你畫的就是工廠要做的形狀。', 'Put the symbols away. From here on, you draw the shapes the factory will make.'),
  levels: ch7Levels,
};

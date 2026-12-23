import { C, L, Lb, P, W, X, sch } from './build';
import type { Chapter } from './types';

export const ch2: Chapter = {
  id: 2,
  title: L('第 2 章：半導體元件', 'Chapter 2: Semiconductor devices'),
  intro: L('會看臉色的零件登場。推一點沒反應，再推一點就爆走。', 'Enter the moody parts. Push a little: nothing. Push a little more: chaos.'),
  levels: [
    {
      id: '2-1', chapter: 2,
      title: L('二極體的門檻', 'The diode threshold'),
      story: L('有人穿著毛衣摸了晶片。啪。所以接腳上要裝一扇單向門，把靜電送出去。', 'Someone touched the chip while wearing a wool sweater. Zap. The pin needs a one-way door to show static out.'),
      objective: L('讓二極體電流為 1 mA（±5%）。', 'Make the diode current 1 mA (±5%).'),
      concept: {
        title: L('指數型 I–V', 'Exponential I–V'),
        body: L('推不到 0.6 V，它不理你。過了之後，多推一點點就暴衝。', 'Below 0.6 V it ignores you. Past that, one more nudge and it bolts.'),
      },
      hints: [
        L('二極體導通時，兩端的電壓幾乎固定在 0.6–0.7 V，剩下的電壓都落在電阻上。', 'A conducting diode keeps roughly 0.6–0.7 V across itself; the rest of the voltage falls across the resistor.'),
        L('所以 R ≈ (5 − 0.6) / 1 mA。先跑一次模擬，看 OP 標註的二極體電壓。', 'So R ≈ (5 − 0.6) / 1 mA. Run once and read the diode voltage from the OP annotation.'),
        L('R = 4.3k 左右就會落在 1 mA 附近，再依模擬結果微調。', 'About R = 4.3k lands near 1 mA; fine-tune from the simulation.'),
      ],
      palette: [{ kind: 'R', max: 1 }],
      start: sch(
        [P('V', 'V1', 0, 0, { dc: '5' }), P('GND', 'G1', 0, 3), P('D', 'D1', 14, 0), P('GND', 'G2', 14, 3)],
        [W(0, -3, 0, -7), W(14, -3, 14, -7)],
      ),
      analyses: [{ kind: 'op' }],
      specs: [{ id: 'id', label: L('二極體電流', 'Diode current'), measure: { kind: 'op_i', part: 'D1' }, min: 0.95e-3, max: 1.05e-3, unit: 'A' }],
      stars: [[{ id: 'id1', label: L('誤差小於 1%', 'Within 1%'), measure: { kind: 'op_i', part: 'D1' }, min: 0.99e-3, max: 1.01e-3, unit: 'A' }]],
      solutions: [
        { stars: 1, circuit: C(X('V', 'V1', { dc: '5' }, { p: 'a', n: '0' }), X('R', 'R1', { value: '4.3k' }, { p: 'a', n: 'b' }), X('D', 'D1', {}, { a: 'b', k: '0' })) },
        { stars: 2, circuit: C(X('V', 'V1', { dc: '5' }, { p: 'a', n: '0' }), X('R', 'R1', { value: '4.4k' }, { p: 'a', n: 'b' }), X('D', 'D1', {}, { a: 'b', k: '0' })) },
      ],
    },
    {
      id: '2-2', chapter: 2,
      title: L('電晶體開關', 'Transistor switch'),
      story: L('晶片只有 1.8 V 的力氣，推不動 LED。沒關係，它負責按開關就好。', 'The chip only has 1.8 V of muscle, too little for an LED. Fine. It just has to press the switch.'),
      objective: L('用 NMOS 開關 LED：gate = 1.8 V 時，LED 電流在 8–15 mA。', 'Switch the LED with an NMOS: with gate = 1.8 V, the LED current must be 8–15 mA.'),
      concept: {
        title: L('三極區 = 可變電阻', 'Triode region = variable resistor'),
        body: L('閘極出一點電壓，就能管一大股電流。電晶體越寬，門開得越大。', 'A little voltage on the gate rules a lot of current. The wider the transistor, the wider the door.'),
      },
      hints: [
        L('電路：LED 陰極 → 電阻 → NMOS 汲極，NMOS 源極接地，閘極接到 gate 標籤。', 'Circuit: LED cathode → resistor → NMOS drain, source to ground, gate to the "gate" label.'),
        L('按 L 可以放一個同名標籤：同名的線會自動連在一起。', 'Press L to place a label: wires with the same label name are connected.'),
        L('預設 W = 1 µm 太窄了，電流上不去。試試 W = 200u。', 'The default W = 1 µm is far too narrow. Try W = 200u.'),
      ],
      palette: [{ kind: 'R', max: 1 }, { kind: 'NMOS', max: 1 }],
      start: sch(
        [P('V', 'V1', 0, 0, { dc: '5' }), P('GND', 'G1', 0, 3), P('V', 'V2', -10, 8, { dc: '1.8' }), P('GND', 'G2', -10, 11), P('LED', 'LED1', 14, -4)],
        [W(0, -3, 0, -10), W(0, -10, 14, -10), W(14, -10, 14, -7)],
        [Lb('vdd', 0, -10), Lb('gate', -10, 5)],
      ),
      analyses: [{ kind: 'op' }],
      specs: [{ id: 'iled', label: L('LED 電流', 'LED current'), measure: { kind: 'op_i', part: 'LED1' }, min: 8e-3, max: 15e-3, unit: 'A' }],
      stars: [[{ id: 'vds', label: L('NMOS 壓降 Vds ≤ 0.2 V', 'NMOS drop Vds ≤ 0.2 V'), measure: { kind: 'mos_param', partKind: 'NMOS', param: 'vds' }, max: 0.2, unit: 'V' }]],
      solutions: [
        { stars: 1, circuit: C(X('V', 'V1', { dc: '5' }, { p: 'vdd', n: '0' }), X('V', 'V2', { dc: '1.8' }, { p: 'gate', n: '0' }),
          X('LED', 'LED1', {}, { a: 'vdd', k: 'x' }), X('R', 'R1', { value: '270' }, { p: 'x', n: 'd' }),
          X('NMOS', 'M1', { w: '50u', l: '1u' }, { d: 'd', g: 'gate', s: '0', b: '0' })) },
        { stars: 2, circuit: C(X('V', 'V1', { dc: '5' }, { p: 'vdd', n: '0' }), X('V', 'V2', { dc: '1.8' }, { p: 'gate', n: '0' }),
          X('LED', 'LED1', {}, { a: 'vdd', k: 'x' }), X('R', 'R1', { value: '300' }, { p: 'x', n: 'd' }),
          X('NMOS', 'M1', { w: '400u', l: '1u' }, { d: 'd', g: 'gate', s: '0', b: '0' })) },
      ],
    },
    {
      id: '2-3', chapter: 2,
      title: L('平方律', 'The square law'),
      story: L('每個放大器都要喝 20 µA，多了少了都會鬧脾氣。杯子多寬，你決定。', 'Every amplifier drinks 20 µA. More or less and it sulks. You decide how wide the cup is.'),
      objective: L('L 固定 1 µm，選擇 W 讓 NMOS 電流為 20 µA（±5%）。', 'With L fixed at 1 µm, choose W so the NMOS carries 20 µA (±5%).'),
      concept: {
        title: L('飽和區平方律', 'Saturation square law'),
        body: L('寬度加倍，電流加倍。閘極多推一倍，電流變四倍：I = ½·k′·(W/L)·(Vgs − Vth)²。', 'Double the width, double the current. Push the gate twice as far past Vth and you get four times: I = ½·k′·(W/L)·(Vgs − Vth)².'),
      },
      hints: [
        L('飽和區的電流公式：Id = ½ · k\' · (W/L) · (Vgs − Vth)² · (1 + λVds)。只有 W 可以改。', 'Saturation current: Id = ½ · k\' · (W/L) · (Vgs − Vth)² · (1 + λVds). Only W can change.'),
        L('Vgs − Vth = 0.8 − 0.5 = 0.3 V；(1 + λVds) = 1.18。代進去，Id = 10.6 µA × (W/L)。', 'Vgs − Vth = 0.8 − 0.5 = 0.3 V; (1 + λVds) = 1.18. Plugging in, Id = 10.6 µA × (W/L).'),
        L('20 / 10.6 ≈ 1.88，L = 1 µm，所以 W ≈ 1.88 µm。', '20 / 10.6 ≈ 1.88 and L = 1 µm, so W ≈ 1.88 µm.'),
      ],
      palette: [{ kind: 'NMOS', max: 1, params: { l: '1u' }, lockedParams: ['l'] }],
      start: sch(
        [P('V', 'VD', 0, 0, { dc: '1.8' }), P('GND', 'G1', 0, 3), P('V', 'VG', -10, 0, { dc: '0.8' }), P('GND', 'G2', -10, 3)],
        [],
        [Lb('drain', 0, -3), Lb('gate', -10, -3)],
      ),
      analyses: [{ kind: 'op' }],
      specs: [{ id: 'id', label: L('汲極電流', 'Drain current'), measure: { kind: 'op_i', partKind: 'NMOS' }, min: 19e-6, max: 21e-6, unit: 'A' }],
      stars: [[{ id: 'id1', label: L('誤差小於 1%', 'Within 1%'), measure: { kind: 'op_i', partKind: 'NMOS' }, min: 19.8e-6, max: 20.2e-6, unit: 'A' }]],
      solutions: [
        { stars: 2, circuit: C(X('V', 'VD', { dc: '1.8' }, { p: 'drain', n: '0' }), X('V', 'VG', { dc: '0.8' }, { p: 'gate', n: '0' }),
          X('NMOS', 'M1', { w: '1.883u', l: '1u' }, { d: 'drain', g: 'gate', s: '0', b: '0' })) },
      ],
    },
    {
      id: '2-4', chapter: 2, skipTest: true,
      title: L('真實的電晶體', 'A real transistor'),
      story: L('同一顆電晶體，這次用工廠給的真模型。你剛才的答案，它不會買單。', 'Same transistor, but with the factory\'s real model. It will not accept your last answer.'),
      objective: L('用 SKY130 NFET（L = 1 µm）讓電流為 20 µA（±5%）。', 'Use a SKY130 NFET (L = 1 µm) to carry 20 µA (±5%).'),
      concept: {
        title: L('模型 vs. 課本', 'Model vs. textbook'),
        body: L('公式告訴你往哪邊走，模擬告訴你走到哪了。', 'The formula tells you which way to walk. The simulator tells you where you are.'),
      },
      hints: [
        L('先放 W = 1 µm 跑一次，看電流是多少。電流大致和 W 成正比。', 'Start with W = 1 µm and simulate. Current scales roughly with W.'),
        L('依比例調整：W_new = W_old × 20 µA / I_old。窄電晶體有「窄通道效應」，不完全成正比，要再微調一兩次。', 'Scale it: W_new = W_old × 20 µA / I_old. Narrow transistors show narrow-width effects, so it is not exactly proportional; iterate once or twice.'),
        L('答案大約是 W ≈ 3.2 µm。', 'The answer is around W ≈ 3.2 µm.'),
      ],
      palette: [{ kind: 'NFET', max: 1, params: { l: '1u' }, lockedParams: ['l'] }],
      start: sch(
        [P('V', 'VD', 0, 0, { dc: '1.8' }), P('GND', 'G1', 0, 3), P('V', 'VG', -10, 0, { dc: '0.8' }), P('GND', 'G2', -10, 3)],
        [],
        [Lb('drain', 0, -3), Lb('gate', -10, -3)],
      ),
      analyses: [{ kind: 'op' }],
      specs: [{ id: 'id', label: L('汲極電流', 'Drain current'), measure: { kind: 'op_i', partKind: 'NFET' }, min: 19e-6, max: 21e-6, unit: 'A' }],
      stars: [[{ id: 'id1', label: L('誤差小於 1%', 'Within 1%'), measure: { kind: 'op_i', partKind: 'NFET' }, min: 19.8e-6, max: 20.2e-6, unit: 'A' }]],
      solutions: [
        { stars: 2, circuit: C(X('V', 'VD', { dc: '1.8' }, { p: 'drain', n: '0' }), X('V', 'VG', { dc: '0.8' }, { p: 'gate', n: '0' }),
          X('NFET', 'M1', { w: '3.18u', l: '1u', nf: '1' }, { d: 'drain', g: 'gate', s: '0', b: '0' })) },
      ],
    },
  ],
};

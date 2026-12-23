import { C, L, Lb, P, W, X, sch } from './build';
import type { Chapter } from './types';

export const ch0: Chapter = {
  id: 0,
  title: L('第 0 章：電是什麼', 'Chapter 0: What is electricity?'),
  intro: L('先讓電流進來，再把一顆小燈點亮。', 'Let some current in, then light one small lamp.'),
  levels: [
    {
      id: '0-0', chapter: 0,
      title: L('工具教學：電路圖編輯器', 'Tool tutorial: the schematic editor'),
      story: L('新來的？電烙鐵不用帶，這裡全用滑鼠。跟著清單接一次，兩分鐘。', 'New here? Leave the soldering iron, we use a mouse. Follow the list once. Two minutes.'),
      objective: L('照著清單把一顆 1 kΩ 電阻接在 1 V 電源和地之間，然後執行模擬。', 'Follow the checklist: connect a 1 kΩ resistor between the 1 V source and ground, then simulate.'),
      concept: {
        title: L('電路圖編輯器', 'The schematic editor'),
        body: L('腳碰到腳，或用線連起來，電就過得去。', 'Pins that touch, or share a wire, are connected.'),
      },
      guide: [
        { key: 'pan', target: 'canvas', text: L('按住滑鼠[右鍵]，拖一下畫布。沒有右鍵就按住 [Alt] 再拖。', 'Hold the [right button] and drag the canvas. No right button? Hold [Alt] and drag.') },
        { key: 'zoom', target: 'canvas', text: L('在畫布上滾動[滾輪]，放大縮小。迷路了就按 [F]。', 'Roll the [wheel] over the canvas to zoom. Lost? Press [F].') },
        { key: 'pickR', target: 'parts', text: L('點右邊的「電阻」，把它拿起來。', 'Click "Resistor" on the right to pick one up.') },
        { key: 'placeR', target: 'canvas', text: L('在畫布空白的地方點一下，放下它。', 'Click an empty spot on the canvas to put it down.') },
        { key: 'rotate', target: 'tb-rotate', text: L('點一下電阻選取它，再按 [R] 或上面的「旋轉」。', 'Click the resistor to select it, then press [R] or Rotate above.') },
        { key: 'value', target: 'canvas', text: L('雙擊電阻，把數字改成 1k，再按「確定」。', 'Double-click the resistor, change the number to 1k and confirm.') },
        { key: 'wireTool', target: 'tb-wire', text: L('按 [W] 或上面的「拉線」，開始接線。', 'Press [W] or Wire above to start wiring.') },
        { key: 'wire', target: 'canvas', text: L('點電阻的一隻腳，再點右上方的線頭。', 'Click one leg of the resistor, then the loose wire end at the top right.') },
        { key: 'ground', target: 'canvas', text: L('再接一條：點另一隻腳，再點右下方的接地。看不到就按 [F]。', 'One more: click the other leg, then the ground at the bottom right. Can\'t see it? Press [F].') },
        { key: 'sim', target: 'run', text: L('按「模擬」或 [Ctrl+Enter]，看它活不活。', 'Press Simulate or [Ctrl+Enter] and see if it lives.') },
        { key: 'pass', target: 'specs', text: L('左邊要變成綠色勾勾。還沒過就檢查線有沒有接好。', 'The left side should turn into a green tick. If not, check your wires.') },
      ],
      hints: [
        L('看左邊清單，還沒打勾的那一行就是下一步。', 'The checklist on the left tells you each step and ticks it when done. When stuck, look at the first unticked line.'),
        L('線的端點要剛好落在腳位的小圓點上才會連上，按 Esc 結束拉線。放錯了就選取後按 Delete，或 Ctrl+Z 復原。', 'A wire connects only when its end lands exactly on a pin dot; press Esc to stop wiring. Made a mistake? Select and press Delete, or Ctrl+Z to undo.'),
        L('電阻值改成 1k，一端接右上方的線頭，另一端接右下方的接地，然後按「模擬」。', 'Set the resistor to 1k, join one end to the wire stub at the top right and the other to the ground at the bottom right, then press Simulate.'),
      ],
      palette: [{ kind: 'R', max: 1, params: { value: '100' } }],
      start: sch(
        [P('V', 'V1', 0, 0, { dc: '1' }), P('GND', 'G1', 0, 3), P('GND', 'G2', 10, 3)],
        [W(0, -3, 0, -7), W(0, -7, 10, -7)],
      ),
      analyses: [{ kind: 'op' }],
      specs: [{ id: 'i', label: L('電源電流', 'Source current'), measure: { kind: 'op_i', part: 'V1' }, min: 0.95e-3, max: 1.05e-3, unit: 'A' }],
      solutions: [
        { stars: 1, circuit: C(X('V', 'V1', { dc: '1' }, { p: 'a', n: '0' }), X('R', 'R1', { value: '1k' }, { p: 'a', n: '0' })) },
      ],
    },
    {
      id: '0-1', chapter: 0,
      title: L('歐姆定律', 'Ohm\'s law'),
      story: L('客戶要 1 mA，剛剛好的那種。電池是 9 V，換不掉。能換的只有電阻。', 'The client wants 1 mA. Exactly. The battery is 9 V and glued in. All you can change is the resistor.'),
      objective: L('讓 9 V 電源輸出剛好 1 mA 的電流（±2%）。', 'Make the 9 V source deliver exactly 1 mA (±2%).'),
      concept: {
        title: L('歐姆定律', 'Ohm\'s law'),
        body: L('V = I × R。知道其中兩個，第三個就跑不掉。', 'V = I × R. Know two of them and the third has nowhere to hide.'),
      },
      hints: [
        L('把電阻放在右邊那條線和接地符號之間，讓腳位剛好碰在一起就會連上。', 'Put the resistor between the wire on the right and the ground symbol; touching pins connect automatically.'),
        L('歐姆定律：R = V / I。單位字首：k = 1000、m = 0.001，所以 1 mA = 0.001 A。', 'Ohm\'s law: R = V / I. Prefixes: k = 1000, m = 0.001, so 1 mA = 0.001 A.'),
        L('9 V ÷ 0.001 A = 9000 Ω，也就是電阻值填 9k。', '9 V ÷ 0.001 A = 9000 Ω, so set the resistor to 9k.'),
      ],
      palette: [{ kind: 'R', max: 1 }],
      start: sch(
        [P('V', 'V1', 0, 0, { dc: '9' }), P('GND', 'G1', 0, 3), P('GND', 'G2', 10, 3)],
        [W(0, -3, 0, -7), W(0, -7, 10, -7)],
      ),
      analyses: [{ kind: 'op' }],
      specs: [{ id: 'i', label: L('電源電流', 'Source current'), measure: { kind: 'op_i', part: 'V1' }, min: 0.98e-3, max: 1.02e-3, unit: 'A' }],
      stars: [[{ id: 'i2', label: L('誤差小於 0.1%', 'Within 0.1%'), measure: { kind: 'op_i', part: 'V1' }, min: 0.999e-3, max: 1.001e-3, unit: 'A' }]],
      solutions: [
        { stars: 2, circuit: C(X('V', 'V1', { dc: '9' }, { p: 'a', n: '0' }), X('R', 'R1', { value: '9k' }, { p: 'a', n: '0' })) },
      ],
    },
    {
      id: '0-2', chapter: 0,
      title: L('點亮第一顆 LED', 'Light your first LED'),
      story: L('停電了。手邊有一顆 LED。上一個人直接把它接到 5 V，很亮，亮了 0.1 秒。', 'Power cut. We have one LED. The last person wired it straight to 5 V. Very bright. For 0.1 seconds.'),
      objective: L(
        '在 5 V 電源和 LED 之間放一顆電阻，讓 LED 電流落在 5–15 mA。已知 LED 導通壓降 V_LED ≈ 1.8 V。',
        'Place a resistor between the 5 V source and the LED so the LED current is 5–15 mA. Given: LED forward drop V_LED ≈ 1.8 V.',
      ),
      concept: {
        title: L('限流電阻', 'Current-limiting resistor'),
        body: L('LED 自己固定拿走約 1.8 V，剩下的全丟給電阻：I = (5 − 1.8) ÷ R。', 'The LED always takes about 1.8 V. The resistor gets the rest: I = (5 − 1.8) ÷ R.'),
      },
      hints: [
        L('電阻上的電壓 = 5 − 1.8 = 3.2 V。再用歐姆定律 R = 3.2 V ÷ 10 mA。', 'The resistor sees 5 − 1.8 = 3.2 V. Then Ohm\'s law: R = 3.2 V ÷ 10 mA.'),
        L('電阻要串在左邊電源線頭和右邊 LED 線頭之間：按 W 從線頭拉到電阻腳位。', 'The resistor goes in series between the source stub on the left and the LED stub on the right: press W and wire from each stub to a resistor pin.'),
        L('雙擊電阻（或選取後按 Q）可以改電阻值。', 'Double-click the resistor (or select it and press Q) to edit its value.'),
      ],
      palette: [{ kind: 'R', max: 1 }],
      start: sch(
        [P('V', 'V1', 0, 0, { dc: '5' }), P('GND', 'G1', 0, 3), P('LED', 'LED1', 14, 0), P('GND', 'G2', 14, 3)],
        [W(0, -3, 0, -7), W(14, -3, 14, -7)],
      ),
      analyses: [{ kind: 'op' }],
      specs: [{ id: 'iled', label: L('LED 電流', 'LED current'), measure: { kind: 'op_i', part: 'LED1' }, min: 5e-3, max: 15e-3, unit: 'A' }],
      stars: [[{ id: 'iled10', label: L('LED 電流精準到 10 mA ± 5%', 'LED current within 10 mA ± 5%'), measure: { kind: 'op_i', part: 'LED1' }, min: 9.5e-3, max: 10.5e-3, unit: 'A' }]],
      solutions: [
        { stars: 1, circuit: C(X('V', 'V1', { dc: '5' }, { p: 'a', n: '0' }), X('R', 'R1', { value: '220' }, { p: 'a', n: 'b' }), X('LED', 'LED1', {}, { a: 'b', k: '0' })) },
        { stars: 2, circuit: C(X('V', 'V1', { dc: '5' }, { p: 'a', n: '0' }), X('R', 'R1', { value: '316' }, { p: 'a', n: 'b' }), X('LED', 'LED1', {}, { a: 'b', k: '0' })) },
      ],
    },
    {
      id: '0-3', chapter: 0, skipTest: true,
      title: L('串聯與並聯', 'Series and parallel'),
      story: L('倉庫只剩 1 kΩ 的電阻。我確認過了，真的只有 1 kΩ，總共四百顆。', 'The stockroom is down to 1 kΩ resistors. I double-checked. Only 1 kΩ. Four hundred of them.'),
      objective: L('只用 1 kΩ 電阻，讓 1 V 電源輸出 1.5 mA（±1%）。', 'Using only 1 kΩ resistors, make the 1 V source deliver 1.5 mA (±1%).'),
      concept: {
        title: L('等效電阻', 'Equivalent resistance'),
        body: L('頭尾接，電阻變大。並排接，多一條路，電阻變小。', 'End to end, resistance goes up. Side by side there is an extra path, so it goes down.'),
      },
      hints: [
        L('先算需要多大的總電阻：R = V / I。', 'First work out the total resistance you need: R = V / I.'),
        L('1 V / 1.5 mA = 667 Ω，比 1 kΩ 小，所以一定要用到並聯（並聯會讓電阻變小）。', '1 V / 1.5 mA = 667 Ω, less than 1 kΩ, so you need resistors in parallel (parallel makes resistance smaller).'),
        L('兩顆 1 kΩ 串聯是 2 kΩ，再和第三顆 1 kΩ 並聯：2k × 1k / (2k + 1k) = 667 Ω。', 'Two 1 kΩ in series make 2 kΩ; put that in parallel with a third 1 kΩ: 2k × 1k / (2k + 1k) = 667 Ω.'),
      ],
      palette: [{ kind: 'R', max: 4, params: { value: '1k' }, lockedParams: ['value'] }],
      start: sch(
        [P('V', 'V1', 0, 0, { dc: '1' }), P('GND', 'G1', 0, 3)],
        [W(0, -3, 0, -7)],
        [Lb('top', 0, -7)],
      ),
      analyses: [{ kind: 'op' }],
      specs: [{ id: 'i', label: L('電源電流', 'Source current'), measure: { kind: 'op_i', part: 'V1' }, min: 1.485e-3, max: 1.515e-3, unit: 'A' }],
      stars: [[{ id: 'n', label: L('最多只用 3 顆電阻', 'Use at most 3 resistors'), measure: { kind: 'part_count', partKind: 'R' }, max: 3 }]],
      solutions: [
        { stars: 2, circuit: C(
          X('V', 'V1', { dc: '1' }, { p: 'top', n: '0' }),
          X('R', 'R1', { value: '1k' }, { p: 'top', n: '0' }),
          X('R', 'R2', { value: '1k' }, { p: 'top', n: 'm' }),
          X('R', 'R3', { value: '1k' }, { p: 'm', n: '0' })) },
      ],
    },
  ],
};

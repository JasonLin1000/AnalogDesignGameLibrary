// "Bet with Ohm": after a pass, Ohm says something about the circuit and the player calls it right or wrong.
// One bet per level; `right` is whether Ohm's claim is true. A first call that's correct earns XP (game/xp.ts).
import type { Localized } from '../i18n';
import { L } from './build';

export interface Bet { say: Localized; right: boolean; why: Localized }
const b = (say: string, sayEn: string, right: boolean, why: string, whyEn: string): Bet => ({ say: L(say, sayEn), right, why: L(why, whyEn) });

export const BETS: Record<string, Bet> = {
  '0-0': b('兩條線交叉，就算接在一起了。', 'If two wires cross, they\'re connected.', false, '交叉只是路過。線頭要停在另一條線上才算。', 'Crossing is just passing by. A wire has to end on the other one.'),
  '0-1': b('想讓電流變小，電阻也要換小一點。', 'To get less current, use a smaller resistor.', false, '反了。電阻越大越難過，電流才會變小。', 'Backwards. More resistance is harder to get through, so less current.'),
  '0-2': b('LED 拿走 1.8 V，電阻就分到 3.2 V。', 'The LED takes 1.8 V, so the resistor gets 3.2 V.', true, '5 − 1.8 = 3.2 V。想要 10 mA，就用 320 Ω。', '5 − 1.8 = 3.2 V. For 10 mA, that\'s 320 Ω.'),
  '0-3': b('兩顆 1 kΩ 並排接，變成 2 kΩ。', 'Two 1 kΩ side by side make 2 kΩ.', false, '頭尾接才是 2 kΩ。並排多一條路，剩 500 Ω。', 'End to end makes 2 kΩ. Side by side adds a path: 500 Ω.'),
  '1-1': b('兩顆電阻都換成十倍大，out 也會變十倍。', 'Make both resistors ten times bigger and out goes up ten times.', false, '比例沒變，out 就沒變。只有電流剩十分之一。', 'Same ratio, same out. Only the current drops to a tenth.'),
  '1-2': b('電阻加倍，充電時間也加倍。', 'Double the resistor, double the charging time.', true, '時間就是 R × C，加倍哪一個都一樣。', 'The time is R × C. Doubling either one does it.'),
  '1-3': b('電阻加倍，分界頻率會剩一半。', 'Double the resistor and the border frequency halves.', true, '裝得更慢，就更早跟不上。', 'It fills more slowly, so it loses track sooner.'),
  '1-4': b('電容擋在路中間，先被擋掉的是低音。', 'Put a capacitor in the way and it\'s the lows that get stuck.', true, '變得慢的過不去，變得快的才過得去。', 'Slow signals can\'t get through. Fast ones can.'),
  '2-1': b('二極體多 60 mV，電流大概多 10%。', 'Give a diode 60 mV more and the current grows about 10 %.', false, '差不多變成 10 倍。所以旁邊一定要有電阻拉住它。', 'More like ten times. That\'s why a resistor has to hold its leash.'),
  '2-2': b('電晶體越寬，自己吃掉的電壓越少。', 'The wider the transistor, the less voltage it eats.', true, '門越寬越好過，門口就不塞了。', 'A wider door means no queue at the door.'),
  '2-3': b('閘極超過門檻的部分加倍，電流也加倍。', 'Push the gate twice as far past Vth and the current doubles.', false, '會變四倍。它是平方。', 'It goes up four times. It\'s a square law.'),
  '2-4': b('模擬跟公式對不上，代表模擬器壞了。', 'If the simulator disagrees with the formula, the simulator is broken.', false, '真電晶體比一條公式麻煩多了。手算抓大概，模擬收尾。', 'Real transistors are messier than one formula. Estimate by hand, finish with the simulator.'),
  '3-1': b('想印三倍電流，右邊那顆做三倍寬就好。', 'For three times the current, make the right one three times wider.', true, '長度一樣的話，寬度比就是電流比。', 'With equal lengths, the width ratio is the current ratio.'),
  '3-2': b('輸入往上，輸出也會跟著往上。', 'When the input goes up, the output goes up too.', false, '電流變大，電阻吃掉更多電壓，輸出反而往下。', 'More current, more voltage lost in the resistor, so the output goes down.'),
  '3-3': b('源極隨耦器可以把聲音放大兩倍。', 'A source follower can make the sound twice as big.', false, '頂多 1 倍。請它來是為了力氣。', 'It tops out at 1×. We hired it for its muscles.'),
  '4-1': b('兩個輸入一起升高 10 mV，輸出差也會變大。', 'Raise both inputs by 10 mV and the output difference grows.', false, '一起動它不理。它只看誰比較高。', 'It ignores moves they make together. It only cares who is higher.'),
  '4-2': b('負載電容加大，頻寬會變小。', 'A bigger load capacitor means less bandwidth.', true, '同樣的電流要裝更大的桶子，當然慢。', 'Same current, bigger bucket. Of course it\'s slower.'),
  '4-3': b('面積加倍，隨機誤差就剩一半。', 'Double the area and the random error halves.', false, '要 4 倍面積才剩一半。這個價錢很貴。', 'It takes four times the area. Expensive.'),
  '5-1a': b('把 CL 加大，低頻增益會變高。', 'A bigger CL gives more low-frequency gain.', false, 'CL 只會拖慢它。想要增益，把通道拉長。', 'CL only slows it down. For gain, make the channels longer.'),
  '5-1b': b('Cc 加大，會更穩，也會更快。', 'A bigger Cc makes it steadier and faster.', false, '更穩沒錯，但是更慢。沒有兩個都拿的。', 'Steadier, yes. Also slower. You don\'t get both.'),
  '5-1': b('第二級會上下顛倒，所以 + 端要換邊接。', 'Stage two flips the signal, so the + input swaps sides.', true, '多翻一次，+ 端就跑到 M2 那邊了。', 'One extra flip, and + ends up on M2.'),
  '5-2': b('輸入電晶體做大，低頻的嘶嘶聲會變小。', 'Bigger input transistors mean less low-frequency hiss.', true, '面積大，電子的小動作就互相平均掉了。', 'With more area, the electrons\' fidgeting averages out.'),
  '6-1a': b('電流變 10 倍，VEB 也變 10 倍。', 'Ten times the current gives ten times the VEB.', false, '只多大約 60 mV。它懶得動。', 'It moves about 60 mV. It can\'t be bothered.'),
  '6-1b': b('天氣越熱，兩顆的電壓差越大。', 'The hotter it gets, the bigger the gap between the two.', true, 'ΔVEB = VT·ln 8，VT 跟著溫度往上走。', 'ΔVEB = VT·ln 8, and VT climbs with temperature.'),
  '6-1': b('Vref 越熱越高，代表 R2 太大。', 'If Vref rises with heat, R2 is too big.', true, '往上那一份加太多了，把 R2 調小。', 'You added too much of the rising part. Turn R2 down.'),
  '6-2a': b('天氣越冷，這道閥門越有力。', 'The colder it is, the stronger this valve gets.', false, '低溫時門檻變高，閘極推不太開它。', 'Cold raises the threshold, so the gate can\'t push it open as far.'),
  '6-2b': b('PMOS 會反著動，所以運放的 + 端要接 fb。', 'A PMOS works backwards, so fb goes to the amplifier\'s + input.', true, '輸出太高時，閘極往上，PMOS 才會關小。', 'When the output is too high the gate goes up, and that closes the PMOS a little.'),
  '6-2': b('輸出電容越大，那一瞬間掉得越少。', 'The bigger the output capacitor, the smaller the first dip.', true, '存貨多，撐得久。只是之後要補貨也比較慢。', 'More in stock, so it holds longer. Restocking takes longer too.'),
  '7-0': b('按「檢查」，會拿我的圖跟電路圖比對。', 'Check compares my drawing with the schematic.', true, '這一步叫 LVS。另一步叫 DRC，看尺寸合不合規矩。', 'That step is LVS. The other one, DRC, checks the sizes against the rules.'),
  '7-1': b('紅色那條畫寬一點，L 就變長。', 'Draw the red strip wider and L gets longer.', true, '電流要從紅色底下穿過去，紅色多寬就走多遠。', 'Current passes under the red, so its width is the distance to walk.'),
  '7-2': b('diff 可以直接接 met1，省兩層。', 'diff can go straight to met1. Saves two layers.', false, '中間隔著 li1。跳樓層，電過不去。', 'li1 is in between. Skip a floor and nothing gets through.'),
  '7-3': b('PMOS 的井忘了接 vdd，也能出貨。', 'You can ship it with the PMOS well not tied to vdd.', false, 'LVS 會先攔下你。真的出貨，它可能一路燒到底。', 'LVS will stop you first. Ship it anyway and it may latch up and burn.'),
  '8-1': b('A A B B 也行，反正數量一樣。', 'A A B B is fine too. Same number of each.', false, 'A 全在左，B 全在右，兩邊剛好差最多。', 'All A on the left, all B on the right: the worst of both sides.'),
  '8-2': b('井畫大一點，電晶體會比較準。', 'A bigger well makes the transistors more accurate.', true, '離牆遠了就正常。代價是佔地方。', 'Away from the wall they behave. You pay in area.'),
  '9-1': b('長途走 li1 或 met1，速度差不多。', 'For a long run, li1 and met1 are about as fast.', false, 'li1 的電阻大約是 100 倍。走到天黑。', 'li1 has about 100 times the resistance. It\'ll be dark before it arrives.'),
  '9-2': b('4 mA 流過 10 Ω 的地線，會墊高 40 mV。', '4 mA through a 10 Ω ground wire lifts it by 40 mV.', true, '0.004 × 10 = 0.04 V。閘極就少了 40 mV 的力氣。', '0.004 × 10 = 0.04 V. That\'s 40 mV less push on the gate.'),
  '10-1': b('排成對稱，連運氣不好的誤差也會消失。', 'A symmetric layout even removes bad luck.', false, '對稱只能抵消左右的差別。運氣要靠面積。', 'Symmetry only cancels left against right. Luck takes area.'),
};

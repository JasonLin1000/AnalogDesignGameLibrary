// The boot camp: short hands-on lessons for players who have never studied circuits.
// Optional and ungated. Every lesson is something to play with and one question (a right first answer earns XP).
import type { Localized } from '../i18n';
import { L } from './build';
import type { Slide, WidgetName } from './intros';

export interface Lesson { id: string; icon: string; title: Localized; blurb: Localized; minutes: number; slides: Slide[] }

const play = (tzh: string, ten: string, bzh: string, ben: string, widget: WidgetName): Slide => ({ title: L(tzh, ten), body: L(bzh, ben), fig: { widget } });
const ask = (zh: string, en: string, options: [string, string][], answer: number, ezh: string, een: string): Slide =>
  ({ title: L(zh, en), quiz: { options: options.map(([a, b]) => L(a, b)), answer, explain: L(ezh, een) } });
const same = (...v: string[]): [string, string][] => v.map((x) => [x, x]);

export const LESSONS: Lesson[] = [
  {
    id: 'b-1', icon: 'bolt', minutes: 2, title: L('電是什麼', 'What electricity does'),
    blurb: L('把水車轉起來就懂了。', 'Spin a water wheel and you\'ve got it.'),
    slides: [
      play('讓水車轉起來', 'Spin the wheel', '水塔越高，推得越用力，這是電壓。水管越細，越難過，這是電阻。流過去的水是電流。', 'A higher tower pushes harder: voltage. A thinner pipe is harder to get through: resistance. The water going by is current.', 'game-plumber'),
      ask('同一顆電阻，5 V 換成 10 V，電流會？', 'Same resistor, 5 V becomes 10 V. The current…', [['變兩倍', 'doubles'], ['變一半', 'halves'], ['不變', 'stays put'], ['變四倍', 'goes up four times']], 0, 'I = V ÷ R。推力加倍，水流加倍。', 'I = V ÷ R. Twice the push, twice the flow.'),
    ],
  },
  {
    id: 'b-2', icon: 'chip', minutes: 2, title: L('k、m、µ 是什麼', 'What k, m and µ mean'),
    blurb: L('工程師懶得數零。', 'Engineers hate counting zeros.'),
    slides: [
      play('哪個是同一個數？', 'Which one is the same number?', '每一格差 1000 倍。答對 5 題就可以去跟人炫耀。', 'Each step is 1000 times. Get five right and you may show off.', 'prefix'),
      ask('在這個遊戲裡，1 百萬歐姆要打成？', 'In this game, how do you type a million ohms?', same('1M', '1meg', '1m', '1k'), 1, '模擬器不分大小寫，M 會被當成千分之一。老毛病了。', 'The simulator ignores capitals, so M means a thousandth. An old habit of its.'),
    ],
  },
  {
    id: 'b-3', icon: 'flame', minutes: 1, title: L('東西為什麼會冒煙', 'Why things smoke'),
    blurb: L('去把一顆電阻弄燒掉。', 'Go and burn a resistor.'),
    slides: [
      play('把它弄冒煙', 'Make it smoke', '電壓拉高、電阻調小。這顆只撐得住 0.25 W。', 'Raise the voltage, shrink the resistor. This one can take 0.25 W.', 'power'),
      ask('5 V 接 100 Ω，每秒產生多少熱？', '5 V across 100 Ω. How much heat?', same('0.05 W', '0.25 W', '2.5 W', '500 W'), 1, '5 V × 50 mA = 0.25 W。剛好在冒煙邊緣。', '5 V × 50 mA = 0.25 W. Right on the edge of smoking.'),
    ],
  },
  {
    id: 'b-4', icon: 'flow', minutes: 2, title: L('會搖的電壓', 'Voltage that wiggles'),
    blurb: L('聲音就是搖來搖去的電壓。', 'Sound is a voltage that wiggles.'),
    slides: [
      play('搖大一點、搖快一點', 'Bigger, then faster', '搖多大叫振幅，一秒搖幾次叫頻率（Hz）。虛線不會動，拿來比較。', 'How big is the amplitude. How often per second is the frequency (Hz). The dashed line stays still for comparison.', 'sine'),
      ask('一秒搖 1000 次，搖一次要多久？', '1000 wiggles per second. How long is one?', [['1 秒', '1 s'], ['1 ms', '1 ms'], ['1 µs', '1 µs'], ['1000 秒', '1000 s']], 1, '1 ÷ 1000 = 0.001 秒，就是 1 ms。', '1 ÷ 1000 = 0.001 s, which is 1 ms.'),
    ],
  },
  {
    id: 'b-5', icon: 'ruler', minutes: 2, title: L('dB 沒那麼可怕', 'dB is not that scary'),
    blurb: L('每大 10 倍，加 20。', 'Ten times bigger, add 20.'),
    slides: [
      play('拉到 10 倍、100 倍看看', 'Try 10 times, then 100', '倍數用乘的，dB 用加的。10 倍是 20，再 10 倍是 40。', 'Times multiply, dB adds. Ten times is 20, ten times again is 40.', 'db'),
      ask('放大 100 倍是幾 dB？', '100 times is how many dB?', same('20 dB', '40 dB', '100 dB', '200 dB'), 1, '兩次 10 倍，20 + 20 = 40。', 'Ten times, twice: 20 + 20 = 40.'),
    ],
  },
  {
    id: 'b-6', icon: 'cap', minutes: 3, title: L('要等一下的零件', 'The part that makes you wait'),
    blurb: L('電容要時間裝滿。', 'Capacitors take time to fill.'),
    slides: [
      play('鈴響時剛好裝到 63%', '63 % when the bell rings', '水龍頭是電阻，水塔是電容。R × C 就是要等的時間。', 'The tap is the resistor, the tank is the capacitor. R × C is how long you wait.', 'game-tower'),
      play('從頭看它裝一次', 'Watch it fill once', '一開始衝很快，快滿的時候慢吞吞。', 'It rushes at first and dawdles near the top.', 'rc-step'),
      ask('1 kΩ 配 1 µF，裝到 63% 要多久？', '1 kΩ and 1 µF. How long to 63 %?', same('1 µs', '1 ms', '1 s', '63 ms'), 1, '1000 × 0.000001 = 0.001 秒 = 1 ms。', '1000 × 0.000001 = 0.001 s = 1 ms.'),
    ],
  },
];

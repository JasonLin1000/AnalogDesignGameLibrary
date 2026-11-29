// The boot camp: short interactive lessons for players who have never studied circuits.
// Optional and ungated; each lesson is a few slides with a widget and a quiz (quiz answers earn XP).
import type { Localized } from '../i18n';
import { L } from './build';
import type { Slide } from './intros';

export interface Lesson { id: string; icon: string; title: Localized; blurb: Localized; minutes: number; slides: Slide[] }

export const LESSONS: Lesson[] = [
  {
    id: 'b-1', icon: 'bolt', minutes: 3,
    title: L('電壓與電流：水管的比喻', 'Voltage and current: the water analogy'),
    blurb: L('電壓像水位、電流像水流、電阻像水管粗細。', 'Voltage is water level, current is flow, resistance is pipe width.'),
    slides: [
      {
        title: L('先看：推力、阻力和流量', 'Watch first: push, obstacle and flow'),
        body: L('藍色是電壓（推力），綠色是電阻（阻力），橘色小球是電流。先看、再猜，最後才給公式。', 'Blue is voltage (the push), green is resistance (the obstacle), the orange balls are current. Watch, guess, and only then the formula.'),
        fig: { widget: 'concept-ohm' },
      },
      {
        title: L('電路就像水管', 'A circuit is like plumbing'),
        body: L(
          '電池像一座水塔：水位越高（電壓越大），水越用力往下流。\n導線是水管，電流就是每秒流過的水量。電阻像水管變細的地方：越細，水越難流過。\n拖動下面的滑桿，看看水位和水管粗細怎麼影響水流。',
          'A battery is like a water tower: the higher the level (the voltage), the harder the water pushes.\nWires are pipes and current is how much water flows per second. A resistor is a narrow section: the narrower, the harder to get through.\nDrag the sliders to see how level and pipe width change the flow.',
        ),
        fig: { widget: 'water' },
      },
      {
        title: L('歐姆定律：I = V ÷ R', 'Ohm\'s law: I = V ÷ R'),
        body: L(
          '剛剛的實驗可以寫成一條公式：電流 = 電壓 ÷ 電阻。\n• 電壓（V，伏特）：推力\n• 電流（I，安培）：流量\n• 電阻（R，歐姆 Ω）：阻力\n電壓加倍，電流加倍；電阻加倍，電流減半。',
          'The experiment is one formula: current = voltage ÷ resistance.\n• Voltage (V, volts): the push\n• Current (I, amperes): the flow\n• Resistance (R, ohms Ω): the obstacle\nDouble the voltage, double the current; double the resistance, half the current.',
        ),
        fig: { widget: 'game-plumber' },
        caption: L('小遊戲：用歐姆定律讓水車轉到剛好的速度。', 'Mini-game: use Ohm\'s law to turn the wheel at just the right speed.'),
      },
      {
        title: L('小測驗', 'Quick check'),
        body: L('一顆 1 kΩ 電阻接在 5 V 上。如果改接 10 V，電流會怎樣？', 'A 1 kΩ resistor sits across 5 V. What happens to the current at 10 V?'),
        quiz: {
          options: [L('變成兩倍', 'It doubles'), L('變成一半', 'It halves'), L('不變', 'No change'), L('變成四倍', 'It quadruples')],
          answer: 0,
          explain: L('I = V ÷ R：電阻不變、電壓加倍，電流也加倍（5 mA → 10 mA）。', 'I = V ÷ R: same resistance, twice the voltage, twice the current (5 mA → 10 mA).'),
        },
      },
    ],
  },
  {
    id: 'b-2', icon: 'chip', minutes: 3,
    title: L('單位字首：k、m、µ 是什麼', 'Unit prefixes: k, m, µ'),
    blurb: L('0.0047 A 寫成 4.7 mA，比較好讀。', '0.0047 A reads better as 4.7 mA.'),
    slides: [
      {
        title: L('為什麼要字首', 'Why prefixes'),
        body: L(
          '電路裡的數字常常很大或很小：電容可能是 0.0000001 F，電阻可能是 1000000 Ω。數零太累了，所以用字首：\n• k（千）= 1000　• m（毫）= 0.001　• µ（微，SPICE 寫 u）= 0.000001　• n（奈）= 10⁻⁹\n例如 4700 Ω = 4.7 kΩ，0.0047 A = 4.7 mA。\n在模擬器裡，「百萬」要寫 meg：大寫 M 和小寫 m 都會被當成「毫」！',
          'Circuit numbers are often huge or tiny: a capacitor may be 0.0000001 F, a resistor 1000000 Ω. Counting zeros is tiring, so we use prefixes:\n• k (kilo) = 1000  • m (milli) = 0.001  • µ (micro, u in SPICE) = 0.000001  • n (nano) = 10⁻⁹\nSo 4700 Ω = 4.7 kΩ and 0.0047 A = 4.7 mA.\nIn the simulator, a million is meg: both M and m mean milli!',
        ),
      },
      {
        title: L('小遊戲：換成字首', 'Mini game: pick the prefix'),
        body: L('每一題選出和上面數值相同的寫法。答對 5 題以上就很熟了！', 'Pick the way of writing that equals the value shown. Five or more right and you\'ve got it!'),
        fig: { widget: 'prefix' },
      },
      {
        title: L('小測驗', 'Quick check'),
        body: L('在模擬器裡要設定 1 百萬歐姆（1 MΩ）的電阻，數值該怎麼寫？', 'In the simulator, how do you write a 1 megohm (1 MΩ) resistor?'),
        quiz: {
          options: [L('1M', '1M'), L('1meg', '1meg'), L('1m', '1m'), L('1k', '1k')],
          answer: 1,
          explain: L('SPICE 不分大小寫，M 和 m 都是「毫」（0.001），所以百萬要寫 meg。', 'SPICE ignores case, so M and m both mean milli (0.001); a million is meg.'),
        },
      },
    ],
  },
  {
    id: 'b-3', icon: 'flame', minutes: 2,
    title: L('功率：元件為什麼會燒掉', 'Power: why parts burn'),
    blurb: L('P = V × I，超過額定就冒煙。', 'P = V × I; past the rating, smoke.'),
    slides: [
      {
        title: L('功率就是發熱', 'Power is heat'),
        body: L(
          '電流流過電阻時，能量會變成熱。每秒變成多少熱就是功率：P = V × I，單位瓦特（W）。\n每顆元件都有「額定功率」，一般小電阻是 0.25 W。超過它就會越來越燙，最後冒煙。\n試試看：電壓調高、電阻調小，看什麼時候開始冒煙。',
          'When current flows through a resistor, energy turns into heat. Heat per second is power: P = V × I, in watts (W).\nEvery part has a power rating; a small resistor is typically 0.25 W. Past it, the part gets hotter and hotter until it smokes.\nTry it: raise the voltage, lower the resistance, and watch for smoke.',
        ),
        fig: { widget: 'power' },
      },
      {
        title: L('小測驗', 'Quick check'),
        body: L('5 V 接在 100 Ω 電阻上，功率是多少？', 'What power does a 100 Ω resistor take across 5 V?'),
        quiz: {
          options: [L('0.05 W', '0.05 W'), L('0.25 W', '0.25 W'), L('2.5 W', '2.5 W'), L('500 W', '500 W')],
          answer: 1,
          explain: L('I = 5 ÷ 100 = 50 mA，P = 5 × 0.05 = 0.25 W：剛好到 0.25 W 電阻的極限。', 'I = 5 ÷ 100 = 50 mA, P = 5 × 0.05 = 0.25 W: right at a 0.25 W resistor\'s limit.'),
        },
      },
    ],
  },
  {
    id: 'b-4', icon: 'flow', minutes: 3,
    title: L('交流電與正弦波', 'AC and the sine wave'),
    blurb: L('振幅、頻率、週期、相位。', 'Amplitude, frequency, period, phase.'),
    slides: [
      {
        title: L('會擺動的電壓', 'A voltage that swings'),
        body: L(
          '電池的電壓固定不變，叫「直流」（DC）。聲音、無線電這些訊號則是一直上下擺動，叫「交流」（AC），最基本的形狀是正弦波。\n描述正弦波要三個數字：\n• 振幅：擺多大\n• 頻率：一秒擺幾次（Hz），週期 T = 1 ÷ f 是擺一次的時間\n• 相位：和另一個波比起來，往前或往後錯開多少（度）',
          'A battery\'s voltage stays put: direct current (DC). Sound and radio signals keep swinging: alternating current (AC), and the basic shape is a sine wave.\nThree numbers describe it:\n• Amplitude: how big the swing is\n• Frequency: swings per second (Hz); the period T = 1 ÷ f is the time for one swing\n• Phase: how far it is shifted compared with another wave (degrees)',
        ),
      },
      {
        title: L('動手玩：正弦波', 'Try it: the sine wave'),
        body: L('虛線是參考波（1 V、1 Hz）。拖動滑桿改變藍色的波，觀察三個數字各改變了什麼。', 'The dashed line is a reference (1 V, 1 Hz). Drag the sliders to change the blue wave and see what each number does.'),
        fig: { widget: 'sine' },
      },
      {
        title: L('小測驗', 'Quick check'),
        body: L('1 kHz 的正弦波，擺一次（一個週期）要多久？', 'How long is one period of a 1 kHz sine wave?'),
        quiz: {
          options: [L('1 秒', '1 s'), L('1 ms（千分之一秒）', '1 ms'), L('1 µs', '1 µs'), L('1000 秒', '1000 s')],
          answer: 1,
          explain: L('T = 1 ÷ f = 1 ÷ 1000 = 0.001 秒 = 1 ms。', 'T = 1 ÷ f = 1 ÷ 1000 = 0.001 s = 1 ms.'),
        },
      },
    ],
  },
  {
    id: 'b-5', icon: 'ruler', minutes: 3,
    title: L('對數與 dB', 'Logs and dB'),
    blurb: L('×10 = 20 dB；−3 dB 是截止頻率。', '× 10 = 20 dB; −3 dB marks the cutoff.'),
    slides: [
      {
        title: L('用加法表示倍數', 'Ratios as additions'),
        body: L(
          '放大器可能放大 1000 倍，濾波器可能縮小到千分之一。這麼大的範圍，工程師改用 dB：\ndB = 20 × log₁₀(倍數)\n不用怕 log，只要記住：每乘 10 倍就加 20 dB，每除以 10 倍就減 20 dB。\n• ×1 = 0 dB　• ×10 = 20 dB　• ×100 = 40 dB　• ×0.1 = −20 dB\n• ×0.707 ≈ −3 dB（訊號剩下約七成）',
          'An amplifier may multiply by 1000; a filter may shrink a signal to a thousandth. For such ranges engineers use dB:\ndB = 20 × log₁₀(ratio)\nNo need to fear logs: every × 10 adds 20 dB, every ÷ 10 subtracts 20 dB.\n• × 1 = 0 dB  • × 10 = 20 dB  • × 100 = 40 dB  • × 0.1 = −20 dB\n• × 0.707 ≈ −3 dB (about 70 % left)',
        ),
      },
      {
        title: L('動手玩：dB 尺', 'Try it: the dB ruler'),
        body: L('拖動倍數，看箭頭在 dB 尺上的位置。注意：倍數是乘法，dB 是加法。', 'Drag the ratio and watch the arrow on the dB ruler: ratios multiply, dB add.'),
        fig: { widget: 'db' },
      },
      {
        title: L('小測驗', 'Quick check'),
        body: L('一個放大器把訊號放大 100 倍，增益是多少 dB？', 'An amplifier multiplies a signal by 100. What is its gain in dB?'),
        quiz: {
          options: [L('20 dB', '20 dB'), L('40 dB', '40 dB'), L('100 dB', '100 dB'), L('200 dB', '200 dB')],
          answer: 1,
          explain: L('100 = 10 × 10，兩次 ×10，所以是 20 + 20 = 40 dB。', '100 = 10 × 10: two × 10s, so 20 + 20 = 40 dB.'),
        },
      },
    ],
  },
  {
    id: 'b-6', icon: 'cap', minutes: 3,
    title: L('電容：會慢慢裝滿的水桶', 'Capacitors: a bucket that fills slowly'),
    blurb: L('τ = RC，1τ 充到 63%。', 'τ = RC; 63 % after 1τ.'),
    slides: [
      {
        title: L('先看：裝水塔要多久', 'Watch first: how long the tank takes'),
        body: L('電阻是水龍頭、電容是水塔。看水位怎麼一開始很快、越滿越慢。', 'The resistor is the tap and the capacitor the tank. Watch the level rise fast at first, then slower and slower.'),
        fig: { widget: 'concept-rc' },
      },
      {
        title: L('電容像水桶', 'A capacitor is a bucket'),
        body: L(
          '電容能存電荷。透過電阻充電時，像用細水管裝水桶：一開始很快，越滿越慢。\n充電速度由時間常數決定：τ = R × C。\n• 過 1τ：充到 63%\n• 過 5τ：幾乎充滿（99%）\nR 或 C 越大，充得越慢。',
          'A capacitor stores charge. Charging it through a resistor is like filling a bucket through a thin pipe: fast at first, slower as it fills.\nThe speed is set by the time constant τ = R × C.\n• After 1τ: 63 % full\n• After 5τ: almost full (99 %)\nBigger R or C means slower charging.',
        ),
        fig: { widget: 'rc-step' },
      },
      {
        title: L('小遊戲：裝水塔', 'Mini-game: fill the tower'),
        body: L('換你動手：調整水龍頭（R）和水塔（C），讓鈴響時剛好裝到 63%。', 'Your turn: tune the tap (R) and the tank (C) so it is 63 % full when the bell rings.'),
        fig: { widget: 'game-tower' },
      },
      {
        title: L('小測驗', 'Quick check'),
        body: L('R = 1 kΩ、C = 1 µF，充電到 63% 大約需要多久？', 'With R = 1 kΩ and C = 1 µF, how long to charge to 63 %?'),
        quiz: {
          options: [L('1 µs', '1 µs'), L('1 ms', '1 ms'), L('1 s', '1 s'), L('63 ms', '63 ms')],
          answer: 1,
          explain: L('τ = 1000 × 0.000001 = 0.001 秒 = 1 ms，過 1τ 就是 63%。', 'τ = 1000 × 0.000001 = 0.001 s = 1 ms; after 1τ it is at 63 %.'),
        },
      },
    ],
  },
];

// pictures for the lessons' text-only cards
for (const [id, title, widget] of [['b-2', '為什麼要字首', 'pic-prefix'], ['b-4', '會擺動的電壓', 'pic-dcac'], ['b-5', '用加法表示倍數', 'pic-db']] as const) {
  const s = LESSONS.find((l) => l.id === id)?.slides.find((x) => x.title['zh-TW'] === title);
  if (s && !s.fig) s.fig = { widget };
}

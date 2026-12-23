// Plain-language glossary. Terms found in tutorial cards and level briefs get a dotted underline;
// hovering or focusing one shows its explanation. Matching is longest-first, case-insensitive in English.
import type { Localized } from '../i18n';
import { L } from '../levels/build';

export interface Term { id: string; zh: string[]; en: string[]; def: Localized; lesson?: string }

const T = (id: string, zh: string[], en: string[], dz: string, de: string, lesson?: string): Term => ({ id, zh, en, def: L(dz, de), lesson });

export const GLOSSARY: Term[] = [
  T('voltage', ['電壓'], ['voltage'], '把電往前推的力氣，單位是伏特（V）。', 'How hard electricity is pushed, in volts (V).', 'b-1'),
  T('current', ['電流'], ['current'], '每秒流過多少電，單位是安培（A）。', 'How much electricity flows per second, in amperes (A).', 'b-1'),
  T('resistance', ['電阻值', '電阻'], ['resistance', 'resistor'], '有多難通過，單位是歐姆（Ω）。越大越難。', 'How hard it is to get through, in ohms (Ω).', 'b-1'),
  T('power', ['功率'], ['power'], '每秒變成多少熱，P = V × I（W）。太大就冒煙。', 'Heat per second, P = V × I (W). Too much and it smokes.', 'b-3'),
  T('ground', ['接地', '地線'], ['ground'], '0 V 的地方。別的電壓都從這裡量起。', 'The 0 V spot. Every other voltage is measured from here.'),
  T('node', ['節點', '網路'], ['node', 'net'], '用線連在一起的點，電壓都一樣。', 'Points joined by wire. They share one voltage.'),
  T('frequency', ['頻率'], ['frequency'], '一秒搖幾次，單位是赫茲（Hz）。', 'Wiggles per second, in hertz (Hz).', 'b-4'),
  T('period', ['週期'], ['period'], '搖一次要多久，T = 1 ÷ f。', 'How long one wiggle takes, T = 1 ÷ f.', 'b-4'),
  T('amplitude', ['振幅'], ['amplitude'], '搖多大，從中間量到最高點。', 'How big the wiggle is, from the middle to the top.', 'b-4'),
  T('phase', ['相位'], ['phase'], '比別的波晚多少，用角度算。一整圈 360°。', 'How far it lags another wave, as an angle. A full turn is 360°.', 'b-4'),
  T('db', ['dB', '分貝'], ['dB', 'decibel'], '倍數的加法版。10 倍是 20 dB，剩七成是 −3 dB。', 'Times, but added. Ten times is 20 dB; 70 % left is −3 dB.', 'b-5'),
  T('gain', ['增益'], ['gain'], '出來的是進去的幾倍。', 'How many times bigger the output is than the input.', 'b-5'),
  T('cutoff', ['截止頻率'], ['cutoff frequency', 'cutoff'], '濾波器開始擋的地方，訊號剩七成（−3 dB）。', 'Where a filter starts to block: 70 % left (−3 dB).', 'b-5'),
  T('bode', ['波德圖', 'Bode 圖'], ['Bode plot'], '每個頻率放大多少、慢多少，畫成一張圖。', 'One chart of how much each frequency is amplified and delayed.'),
  T('tau', ['時間常數'], ['time constant'], 'R × C。裝到 63% 要花的時間。', 'R × C. The time it takes to reach 63 %.', 'b-6'),
  T('capacitor', ['電容'], ['capacitor'], '存電的零件。電壓不會瞬間變，要慢慢裝。', 'It stores charge. Its voltage can\'t jump, it has to fill.', 'b-6'),
  T('bias', ['偏壓'], ['bias'], '先給電晶體一個站的位置，訊號再來搖它。', 'Where a transistor stands before the signal starts shaking it.'),
  T('vth', ['臨界電壓', 'Vth'], ['threshold voltage', 'Vth'], '閘極至少要推到這裡，電晶體才理你。', 'The gate must reach this before the transistor takes notice.'),
  T('sat', ['飽和區'], ['saturation'], '電流只聽閘極的，不太理汲極。放大器用這一段。', 'Current obeys the gate and mostly ignores the drain. Amplifiers live here.'),
  T('triode', ['三極區'], ['triode'], '像一顆閘極控制的電阻。開關用這一段。', 'Acts like a resistor set by the gate. Switches live here.'),
  T('gm', ['轉導', 'gm'], ['transconductance', 'gm'], '閘極動一點，電流跟著動多少（A/V）。', 'How much the current moves when the gate moves (A/V).'),
  T('mirror', ['電流鏡'], ['current mirror'], '把一道電流照抄到另一邊，可以照比例放大。', 'Copies a current to another branch, scaled if you like.'),
  T('diff', ['差動'], ['differential'], '只看兩邊差多少。一起動的不算。', 'Only the difference counts. Moving together doesn\'t.'),
  T('cm', ['共模'], ['common mode', 'common-mode'], '兩個輸入一起動的那一份。', 'The part where both inputs move together.'),
  T('feedback', ['負回授', '回授'], ['feedback'], '拿輸出回來比，歪了就修。', 'Bring the output back, compare, correct.'),
  T('pm', ['相位邊限'], ['phase margin'], '離尖叫還有幾度。至少 45°。', 'How many degrees from screaming. 45° at least.'),
  T('bandwidth', ['頻寬', '單位增益頻寬'], ['bandwidth', 'unity-gain bandwidth'], '跟得上的最高頻率。放大倍數剩 1 倍的那一點叫 UGB。', 'The fastest it can keep up with. Where gain falls to 1× is the UGB.'),
  T('noise', ['雜訊'], ['noise'], '零件自己發出的沙沙聲。', 'The hiss that parts make by themselves.'),
  T('spec', ['規格'], ['spec'], '過關條件。', 'What it takes to pass.'),
  T('parasitic', ['寄生'], ['parasitic'], '沒人請，卻自己跑來的電阻和電容。', 'Resistance and capacitance that nobody invited.'),
  T('mc', ['Monte Carlo'], ['Monte Carlo'], '做很多顆運氣不同的晶片，看幾顆合格。', 'Make many chips, each with its own luck, and count how many pass.'),
];

/** Terms for a language, longest first, so "截止頻率" wins over "頻率". */
export function termIndex(lang: 'zh-TW' | 'en'): { word: string; term: Term }[] {
  return GLOSSARY.flatMap((term) => (lang === 'en' ? term.en : term.zh).map((word) => ({ word, term })))
    .sort((a, b) => b.word.length - a.word.length);
}

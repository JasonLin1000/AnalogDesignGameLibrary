// Plain-language glossary. Terms found in tutorial cards and level briefs get a dotted underline;
// hovering or focusing one shows its explanation. Matching is longest-first, case-insensitive in English.
import type { Localized } from '../i18n';
import { L } from '../levels/build';

export interface Term { id: string; zh: string[]; en: string[]; def: Localized; lesson?: string }

const T = (id: string, zh: string[], en: string[], dz: string, de: string, lesson?: string): Term => ({ id, zh, en, def: L(dz, de), lesson });

export const GLOSSARY: Term[] = [
  T('voltage', ['電壓'], ['voltage'], '推動電荷的「壓力」，單位伏特（V）。像水塔的水位：越高，水越用力往下流。', 'The "pressure" that pushes charge, in volts (V). Like the water level in a tank: higher means a stronger push.', 'b-1'),
  T('current', ['電流'], ['current'], '每秒流過的電荷量，單位安培（A）。像水管裡的水流量。', 'How much charge flows per second, in amperes (A). Like the flow of water in a pipe.', 'b-1'),
  T('resistance', ['電阻值', '電阻'], ['resistance', 'resistor'], '阻礙電流的程度，單位歐姆（Ω）。像水管的粗細：越細，水越難流。', 'How much something resists current, in ohms (Ω). Like a pipe\'s width: narrower means harder to flow.', 'b-1'),
  T('power', ['功率'], ['power'], '每秒消耗的能量，P = V × I，單位瓦特（W）。功率太大，元件會發熱冒煙。', 'Energy used per second, P = V × I, in watts (W). Too much and a part heats up and smokes.', 'b-3'),
  T('ground', ['接地', '地線'], ['ground'], '電路的 0 V 參考點。所有電壓都是「和地比起來」高多少。', 'The 0 V reference. Every voltage is measured relative to it.'),
  T('node', ['節點', '網路'], ['node', 'net'], '用導線連在一起的所有點，它們的電壓都一樣。', 'All the points joined by wires; they share one voltage.'),
  T('frequency', ['頻率'], ['frequency'], '交流訊號一秒擺動幾次，單位赫茲（Hz）。頻率越高擺得越快。', 'How many times per second an AC signal swings, in hertz (Hz).', 'b-4'),
  T('period', ['週期'], ['period'], '擺動一次需要的時間，T = 1 ÷ f。', 'The time for one swing, T = 1 ÷ f.', 'b-4'),
  T('amplitude', ['振幅'], ['amplitude'], '正弦波擺動的大小（從中間到最高點）。', 'How big a sine wave swings, from the middle to the peak.', 'b-4'),
  T('phase', ['相位'], ['phase'], '波形往前或往後錯開多少，用角度表示；一整個週期是 360°。', 'How far a wave is shifted in time, as an angle; one full period is 360°.', 'b-4'),
  T('db', ['dB', '分貝'], ['dB', 'decibel'], '用「加法」表示倍數：20 × log₁₀(倍數)。×10 = 20 dB，×0.707 ≈ −3 dB。', 'Ratios as additions: 20 × log₁₀(ratio). × 10 = 20 dB, × 0.707 ≈ −3 dB.', 'b-5'),
  T('gain', ['增益'], ['gain'], '輸出比輸入大幾倍。放大器的增益大於 1；常用 dB 表示。', 'How many times bigger the output is than the input; often given in dB.', 'b-5'),
  T('cutoff', ['截止頻率'], ['cutoff frequency', 'cutoff'], '濾波器開始擋訊號的頻率：增益掉到 0.707 倍（−3 dB）的地方。', 'Where a filter starts to block: the gain has fallen to × 0.707 (−3 dB).', 'b-5'),
  T('bode', ['波德圖', 'Bode 圖'], ['Bode plot'], '橫軸是頻率（對數刻度），縱軸是增益（dB）和相位的圖，看電路對每個頻率的反應。', 'A plot of gain (dB) and phase against log frequency: how a circuit treats each frequency.'),
  T('tau', ['時間常數'], ['time constant'], 'τ = R × C。電容充電到 63% 需要的時間；約 5τ 就幾乎充滿。', 'τ = R × C: the time to charge to 63 %; about 5τ to be nearly full.', 'b-6'),
  T('capacitor', ['電容'], ['capacitor'], '能存電荷的元件，像水桶：電壓不能瞬間改變，要慢慢充、慢慢放。', 'A part that stores charge, like a bucket: its voltage changes gradually, never instantly.', 'b-6'),
  T('bias', ['偏壓'], ['bias'], '讓電晶體在正確狀態工作的直流電壓或電流，像先把鞦韆拉到起點。', 'The DC voltage or current that sets a transistor in the right state.'),
  T('vth', ['臨界電壓', 'Vth'], ['threshold voltage', 'Vth'], 'MOS 開始導通需要的閘極電壓。低於它幾乎沒有電流。', 'The gate voltage at which a MOS starts to conduct; below it almost no current flows.'),
  T('sat', ['飽和區'], ['saturation'], 'MOS 的一種工作狀態：電流主要由閘極電壓決定，幾乎不受汲極電壓影響。放大器用這一區。', 'A MOS state where current is set by the gate voltage and barely by the drain. Amplifiers use it.'),
  T('triode', ['三極區'], ['triode'], 'MOS 的另一種工作狀態：像一顆可變電阻，閘極電壓越高電阻越小。開關用這一區。', 'A MOS state where it acts like a variable resistor. Switches use it.'),
  T('gm', ['轉導', 'gm'], ['transconductance', 'gm'], '閘極電壓變一點點，電流跟著變多少（A/V）。gm 越大，放大能力越強。', 'How much the current changes per volt of gate voltage (A/V). Bigger gm, more amplification.'),
  T('mirror', ['電流鏡'], ['current mirror'], '用兩顆電晶體把一個電流「複製」到另一條路上，可以照比例放大或縮小。', 'Two transistors that copy a current to another branch, possibly scaled.'),
  T('diff', ['差動'], ['differential'], '看兩個訊號的「差」。兩邊一起動（共模）會被抵消，只有差會被放大。', 'Looking at the difference of two signals; what both share (common mode) cancels.'),
  T('cm', ['共模'], ['common mode', 'common-mode'], '兩個輸入一起上下動的部分。好的差動電路會把它擋掉。', 'The part both inputs share; a good differential circuit rejects it.'),
  T('feedback', ['負回授', '回授'], ['feedback'], '把輸出拿回來和目標比較、自動修正，像開車時一直看路調方向盤。', 'Feeding the output back to compare with the target and correct itself, like steering while watching the road.'),
  T('pm', ['相位邊限'], ['phase margin'], '回授電路離「開始振盪」還有多安全，至少 45° 才穩定。', 'How safely a feedback loop stays away from oscillating; ≥ 45° is stable.'),
  T('bandwidth', ['頻寬', '單位增益頻寬'], ['bandwidth', 'unity-gain bandwidth'], '電路能好好處理的頻率範圍。單位增益頻寬 = 增益掉到 1 倍的頻率。', 'The range of frequencies a circuit handles well; unity-gain bandwidth is where gain falls to × 1.'),
  T('noise', ['雜訊'], ['noise'], '元件自己產生的隨機小訊號，像收音機的嘶嘶聲。', 'Tiny random signals the parts make themselves, like radio hiss.'),
  T('spec', ['規格'], ['spec'], '過關條件：每一項都打勾才算完成。', 'The pass conditions: tick every one to pass.'),
  T('parasitic', ['寄生'], ['parasitic'], '畫 layout 時不小心多出來的電阻和電容，會讓電路變慢。', 'Unwanted resistance and capacitance that layout adds, slowing the circuit.'),
  T('mc', ['Monte Carlo'], ['Monte Carlo'], '模擬很多顆「每顆都有點不一樣」的晶片，看有多少會合格。', 'Simulating many slightly different chips to see how many pass.'),
];

/** Terms for a language, longest first, so "截止頻率" wins over "頻率". */
export function termIndex(lang: 'zh-TW' | 'en'): { word: string; term: Term }[] {
  return GLOSSARY.flatMap((term) => (lang === 'en' ? term.en : term.zh).map((word) => ({ word, term })))
    .sort((a, b) => b.word.length - a.word.length);
}

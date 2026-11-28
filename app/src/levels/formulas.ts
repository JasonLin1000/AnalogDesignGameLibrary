// The formula cheat sheet shown in every level's brief: the formulas the level needs, each with a
// plain-language line, so players don't have to reopen the tutorial cards to look them up.
import type { Localized } from '../i18n';
import { L } from './build';

export interface Formula { f: string; what: Localized }
const F = (f: string, zh: string, en: string): Formula => ({ f, what: L(zh, en) });

const ohm = F('V = I × R', '電壓 = 電流 × 電阻。反過來 I = V ÷ R、R = V ÷ I。', 'Voltage = current × resistance; so I = V ÷ R and R = V ÷ I.');
const power = F('P = V × I = I² × R', '功率（瓦特）。超過元件的額定功率就會冒煙。', 'Power in watts. Past a part\'s rating it smokes.');
const prefix = F('k = 10³, m = 10⁻³, u = 10⁻⁶, n = 10⁻⁹, p = 10⁻¹²', '單位字首。百萬要寫 meg，M 和 m 都是「毫」。', 'Unit prefixes. A million is meg; M and m both mean milli.');
const series = F('R串 = R₁ + R₂', '串聯：電阻相加，變大。', 'Series: resistances add up.');
const parallel = F('R並 = R₁R₂ ÷ (R₁ + R₂)', '並聯：比最小的那顆還小。兩顆一樣時剛好一半。', 'Parallel: smaller than the smallest; two equal ones give half.');
const divider = F('Vout = Vin × R₂ ÷ (R₁ + R₂)', '分壓：R₂ 是接地那一顆。', 'Divider: R₂ is the one to ground.');
const tau = F('τ = R × C', '時間常數（秒）。過了 1τ 充到 63%，5τ 幾乎充滿。', 'Time constant in seconds: 63 % after 1τ, nearly full after 5τ.');
const fc = F('fc = 1 ÷ (2π × R × C)', '截止頻率：增益掉了 3 dB（約 0.707 倍）的頻率。', 'Cutoff: where the gain has dropped 3 dB (× 0.707).');
const db = F('dB = 20 × log₁₀(Vout ÷ Vin)', '每 10 倍 = 20 dB；0 dB = 1 倍；−3 dB ≈ 0.707 倍。', 'Each × 10 is 20 dB; 0 dB = × 1; −3 dB ≈ × 0.707.');
const slope = F('−20 dB / 十倍頻', '過了截止頻率，每個 RC 讓頻率每高 10 倍、增益再掉 20 dB。', 'Past cutoff each RC loses 20 dB for every × 10 in frequency.');
const led = F('R = (Vs − V_LED) ÷ I', '限流電阻：電阻要吃掉 LED 以外的電壓。', 'Current limiting: the resistor drops what the LED does not.');
const diode = F('I ≈ Is × e^(V ÷ VT)', '二極體：電壓每多約 60 mV，電流變 10 倍。VT ≈ 26 mV。', 'Diode: every ~60 mV more gives × 10 current. VT ≈ 26 mV.');
const triode = F('Ron ≈ 1 ÷ [k × (VGS − Vth)]', '三極區：MOS 像一顆可變電阻，閘極電壓越高越小。', 'Triode: the MOS is a variable resistor, smaller at higher gate voltage.');
const square = F('ID = ½ k (VGS − Vth)²', '飽和區平方律：VGS − Vth 叫「過驅動電壓」Vov。', 'Saturation square law: VGS − Vth is the overdrive Vov.');
const satCond = F('VDS ≥ VGS − Vth', '飽和的條件：汲極電壓要夠高。', 'Saturation needs VDS at least the overdrive.');
const kp = F('k = µCox × W ÷ L', 'W 越寬、L 越短，同樣電壓下電流越大。', 'Wider W or shorter L gives more current.');
const mirror = F('Iout = Iin × (W/L)₂ ÷ (W/L)₁', '電流鏡：電流照寬長比放大或縮小。', 'Mirror: current scales with the W/L ratio.');
const gm = F('gm = 2 × ID ÷ Vov', '轉導：VGS 動一點點，ID 跟著動多少（A/V）。', 'Transconductance: how much ID moves per volt of VGS.');
const csGain = F('Av = −gm × RD', '共源放大：增益大小 = gm × 負載電阻，負號代表反相。', 'Common source: gain = gm × load, inverted.');
const follower = F('Av ≈ gm ÷ (gm + gmb) < 1', '源極隨耦器：輸出跟著輸入，增益略小於 1，用來推負載。', 'Follower: output tracks input with gain just under 1.');
const diffGain = F('Ad = gm × RD', '差動增益：兩邊的差被放大。', 'Differential gain: the difference is amplified.');
const cmrr = F('CMRR = Ad ÷ Acm', '共模拒斥比：兩邊同時動的訊號被抵消得多好。', 'Common-mode rejection: how well a shared signal cancels.');
const otaGain = F('A0 = gm × (ro₂ ∥ ro₄)', 'OTA 直流增益：gm 乘上輸出端看到的電阻。', 'OTA DC gain: gm times the output resistance.');
const ugb = F('UGB ≈ gm ÷ (2π × CL)', '單位增益頻寬：增益掉到 1 倍（0 dB）的頻率。', 'Unity-gain bandwidth: where the gain falls to × 1 (0 dB).');
const pelgrom = F('σ(ΔVth) = AVT ÷ √(W × L)', 'Pelgrom：電晶體面積越大，兩顆之間的差異越小。', 'Pelgrom: bigger devices match better.');
const sigma = F('|μ| + 3σ', '幾乎所有晶片（99.7%）都會落在這個範圍內。', 'Nearly every chip (99.7 %) lands inside this.');
const intrinsic = F('gm × ro', '本質增益：一顆電晶體最多能放大多少倍。', 'Intrinsic gain: the most one transistor can amplify.');
const twoStage = F('A0 = A₁ × A₂', '兩級串接：增益相乘（dB 相加）。', 'Two stages: gains multiply (dB add).');
const miller = F('UGB ≈ gm₁ ÷ (2π × Cc)', 'Miller 補償：Cc 越大越穩定，但頻寬越小。', 'Miller: larger Cc is more stable but slower.');
const pm = F('PM = 180° + 相位(UGB)', '相位邊限：在 0 dB 那點，離 −180° 還有幾度。≥ 45° 才不會振盪。', 'Phase margin: how far from −180° the phase is at 0 dB. ≥ 45° avoids ringing.');
const noise = F('v²n = 4kTR', '熱雜訊：電阻越大、溫度越高，嘶嘶聲越大。', 'Thermal noise: grows with resistance and temperature.');
const ctat = F('dVEB/dT ≈ −2 mV/°C', 'CTAT：BJT 的 VEB 每升高 1 °C 約下降 2 mV。', 'CTAT: VEB falls about 2 mV per °C.');
const ptat = F('ΔVEB = VT × ln(N)', 'PTAT：兩顆電流密度差 N 倍的 BJT，VEB 的差會隨溫度上升。', 'PTAT: two BJTs at N× current density differ by this, rising with T.');
const vt = F('VT = kT ÷ q ≈ 26 mV（27 °C）', '熱電壓，和絕對溫度成正比。', 'Thermal voltage, proportional to absolute temperature.');
const bandgap = F('VREF = VEB + K × ΔVEB ≈ 1.2 V', '能隙：把下降的 CTAT 和上升的 PTAT 加起來，溫度係數變零。', 'Bandgap: add falling CTAT and rising PTAT for zero tempco.');
const dropout = F('Vdrop = Vin − Vout', '壓降：傳輸管兩端最少需要的電壓。', 'Dropout: the least voltage across the pass device.');
const ldoOut = F('Vout = VREF × (1 + R₁ ÷ R₂)', '回授分壓決定輸出電壓。', 'The feedback divider sets the output.');
const loop = F('誤差 ≈ 1 ÷ (1 + A × β)', '負回授：迴路增益 Aβ 越大，輸出越準。', 'Negative feedback: higher loop gain Aβ, smaller error.');
const wireR = F('R = Rs × L ÷ W', '走線電阻：片電阻 × 長 ÷ 寬。', 'Wire resistance: sheet resistance × length ÷ width.');
const rcDelay = F('t ≈ 0.69 × R × C', '寄生 RC 延遲：走線越長越慢。', 'Parasitic RC delay: longer wires are slower.');
const irdrop = F('ΔV = I × R走線', 'IR drop：大電流流過細線，電壓就掉下來。', 'IR drop: big current through a thin wire loses voltage.');
const centroid = F('ΔV ∝ 兩顆的重心距離', '共質心：兩顆的重心重合，線性梯度就會抵消。', 'Common centroid: matching centres cancel a linear gradient.');
const wpe = F('離井邊越近 → |Vth| 越偏', '井鄰近效應：電晶體離 N 井邊緣太近，Vth 會被推高，要留足距離。', 'Well proximity: devices near the well edge shift Vth; keep a margin.');
const yieldF = F('良率 = 合格晶片 ÷ 全部晶片', '系統性誤差和隨機誤差都會讓良率下降。', 'Systematic and random errors both cost yield.');

export const FORMULAS: Record<string, Formula[]> = {
  '0-0': [ohm],
  '0-1': [ohm, prefix],
  '0-2': [led, ohm, power],
  '0-3': [series, parallel, ohm],
  '1-1': [divider, series],
  '1-2': [tau, prefix],
  '1-3': [fc, db, slope],
  '1-4': [fc, db, slope],
  '2-1': [diode, vt],
  '2-2': [triode, ohm],
  '2-3': [square, satCond, kp],
  '2-4': [square, satCond],
  '3-1': [mirror, square],
  '3-2': [csGain, gm, satCond, db],
  '3-3': [follower, square],
  '4-1': [diffGain, cmrr, gm],
  '4-2': [otaGain, ugb, mirror],
  '4-3': [pelgrom, sigma],
  '5-1a': [intrinsic, csGain, gm],
  '5-1b': [miller, pm, ugb],
  '5-1': [twoStage, miller, pm],
  '5-2': [noise],
  '6-1a': [ctat, vt],
  '6-1b': [ptat, vt],
  '6-1': [bandgap, ctat, ptat],
  '6-2a': [dropout, square],
  '6-2b': [ldoOut, loop],
  '6-2': [ldoOut, dropout, loop],
  '7-1': [kp],
  '7-2': [wireR],
  '7-3': [kp],
  '8-1': [centroid, pelgrom],
  '8-2': [wpe, pelgrom],
  '9-1': [wireR, rcDelay],
  '9-2': [irdrop, wireR],
  '10-1': [yieldF, sigma],
};

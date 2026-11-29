// Concept stories, batch 2: dB, the voltage divider, the current mirror, the differential pair,
// phase margin and the bandgap. Same rules as Concepts.tsx: big, coloured, moving, one idea per frame.
import { ConceptStory, Stack, type Concept } from './Concepts';
import type { Localized } from '../i18n';

const L = (zh: string, en: string): Localized => ({ 'zh-TW': zh, en });

// ---------------------------------------------------------------- dB: multiplying becomes adding


const db: Concept = {
  steps: 4,
  scene: (k) => {
    const up = k === 5 ? [1, 1, -1] : Array.from({ length: k - 1 }, () => 1);
    let lvl = 0;
    const stairs = up.map((d, i) => { const from = lvl; lvl += d; return { i, from, to: lvl, d }; });
    const times = k === 5 ? 10 : 10 ** (k - 1);
    const Y = (n: number) => 150 - n * 36;
    return (
      <svg viewBox="0 0 400 190" className="cs-svg" role="img">
        <text x={90} y={100} textAnchor="middle" className="cs-big hue-b" style={{ fontSize: 22 + Math.log10(times) * 10 }}>× {times}</text>
        <line x1={190} x2={390} y1={150} y2={150} className="cs-wire" />
        {stairs.map((s) => (
          <g key={`${k}-${s.i}`}>
            <rect x={200 + s.i * 60} y={Y(Math.max(s.from, s.to))} width={54} height={36 * Math.abs(s.d)} rx={4}
              className={`cs-block hue-${s.d > 0 ? 'a' : 'c'}`} style={{ animationDelay: `${s.i * 0.15}s` }} />
            <text x={227 + s.i * 60} y={Y(Math.max(s.from, s.to)) - 6} textAnchor="middle" className={`cs-label hue-${s.d > 0 ? 'a' : 'c'}`}>{s.d > 0 ? '+20' : '−20'}</text>
          </g>
        ))}
        <text x={300} y={182} textAnchor="middle" className="cs-label hue-a">{lvl * 20} dB</text>
      </svg>
    );
  },
  caption: (k) => (k === 5
    ? L('先 × 100（+40 dB），再縮小 10 倍（−20 dB）：一共 +20 dB = × 10', '× 100 (+40 dB), then shrink 10× (−20 dB): +20 dB in all = × 10')
    : k === 1 ? L('× 1 = 0 dB：不變', '× 1 = 0 dB: unchanged') : L(`每乘一次 10，就往上加一階 20 dB：× ${10 ** (k - 1)} = ${(k - 1) * 20} dB`, `Each × 10 adds one 20 dB step: × ${10 ** (k - 1)} = ${(k - 1) * 20} dB`)),
  legend: [{ hue: 'b', label: L('倍數（乘法）', 'Times (multiplying)') }, { hue: 'a', label: L('dB（加法）', 'dB (adding)') }, { hue: 'c', label: L('縮小（減法）', 'Shrinking (subtracting)') }],
  predict: {
    q: L('先放大 100 倍，再縮小 10 倍。一共是幾 dB？', 'Amplify 100×, then shrink 10×. How many dB in total?'),
    options: [L('20 dB', '20 dB'), L('30 dB', '30 dB'), L('90 dB', '90 dB')], answer: 0, k: 5,
    explain: L('乘法變成加法：+40 dB − 20 dB = +20 dB，也就是 × 10。這就是工程師愛用 dB 的原因：一整串放大和衰減，用加減就算完。', 'Multiplying becomes adding: +40 dB − 20 dB = +20 dB, which is × 10. That is why engineers love dB: a whole chain of gains and losses is just addition.'),
  },
  formula: {
    parts: [['dB', 'a'], [' = 20 × log₁₀('], ['A', 'b'], [')']],
    what: L('A 是倍數。每 × 10 是 +20 dB；× 0.1 是 −20 dB；−3 dB 大約是 0.7 倍。', 'A is the gain in times. Every × 10 is +20 dB; × 0.1 is −20 dB; −3 dB is about × 0.7.'),
  },
};

// ---------------------------------------------------------------- the voltage divider: only the ratio matters

const DIV_STEPS: [number, number][] = [[1, 1], [2, 1], [1, 2], [4, 4]];
function divScene(r1: number, r2: number) {
  const H = 140, top = 20;
  const cut = top + H * (r1 / (r1 + r2));
  const out = r2 / (r1 + r2);
  return (
    <svg viewBox="0 0 400 190" className="cs-svg" role="img">
      <rect x={40} y={top} width={46} height={H} rx={4} className="cs-block hue-a" />
      <text x={63} y={top + H + 18} textAnchor="middle" className="cs-label hue-a">3 V</text>
      <rect x={150} y={top} width={70} height={cut - top - 3} rx={6} className="cs-res hue-c" />
      <rect x={150} y={cut + 3} width={70} height={top + H - cut - 3} rx={6} className="cs-res hue-c" />
      <text x={185} y={(top + cut) / 2 + 5} textAnchor="middle" className="cs-label hue-c">R₁ = {r1}</text>
      <text x={185} y={(cut + top + H) / 2 + 5} textAnchor="middle" className="cs-label hue-c">R₂ = {r2}</text>
      <line x1={130} x2={300} y1={cut} y2={cut} className="cs-knife" />
      <rect x={300} y={cut} width={46} height={top + H - cut} rx={4} className="cs-block hue-a" />
      <text x={323} y={top + H + 18} textAnchor="middle" className="cs-label hue-a">out = {Number((3 * out).toFixed(2))} V</text>
    </svg>
  );
}
const divider: Concept = {
  steps: DIV_STEPS.length,
  scene: (k) => (k === 5 ? divScene(3, 1) : divScene(...DIV_STEPS[k - 1])),
  caption: (k) => (k === 5 ? L('R₁ : R₂ = 3 : 1，刀子落在 1/4 的地方：out = 0.75 V', 'R₁ : R₂ = 3 : 1 puts the knife at 1/4: out = 0.75 V')
    : [L('兩顆一樣大：剛好切一半', 'Equal resistors: cut exactly in half'), L('上面比較大：out 往下掉', 'A bigger top resistor: out drops'), L('下面比較大：out 往上升', 'A bigger bottom resistor: out rises'), L('兩顆都變 4 倍：比例沒變，out 也沒變！', 'Both 4× bigger: same ratio, same out!')][k - 1]),
  legend: [{ hue: 'a', label: L('電壓', 'Voltage') }, { hue: 'c', label: L('電阻 R₁（上）、R₂（下）', 'Resistors R₁ (top), R₂ (bottom)') }],
  predict: {
    q: L('R₁ = 3k、R₂ = 1k，從 3 V 切下來 out 是多少？', 'R₁ = 3k and R₂ = 1k on 3 V. What is out?'),
    options: [L('2.25 V', '2.25 V'), L('0.75 V', '0.75 V'), L('1 V', '1 V')], answer: 1, k: 5,
    explain: L('R₂ 佔全部的 1 / (3 + 1) = 1/4，所以 out = 3 V × 1/4 = 0.75 V。', 'R₂ is 1 / (3 + 1) = 1/4 of the total, so out = 3 V × 1/4 = 0.75 V.'),
  },
  formula: {
    parts: [['Vout', 'a'], [' = '], ['Vin', 'a'], [' × '], ['R₂', 'c'], [' ÷ ('], ['R₁', 'c'], [' + '], ['R₂', 'c'], [')']],
    what: L('out 只看「下面那顆占多少比例」。兩顆一起放大，比例不變，但流過的電流變小、比較省電。', 'out only depends on the bottom resistor\'s share. Scale both up and the ratio holds, but less current flows, which saves power.'),
  },
};

// ---------------------------------------------------------------- the current mirror: width ratio = current ratio

const mirror: Concept = {
  steps: 4,
  scene: (k) => {
    const w2 = k === 5 ? 6 : k;
    return (
      <svg viewBox="0 0 400 190" className="cs-svg" role="img">
        <rect x={40} y={28} width={2 * 16} height={26} rx={4} className="cs-res hue-c" />
        <text x={56} y={22} textAnchor="middle" className="cs-label hue-c">W₁ = 2</text>
        <rect x={220} y={28} width={w2 * 16} height={26} rx={4} className="cs-res hue-c" />
        <text x={220 + w2 * 8} y={22} textAnchor="middle" className="cs-label hue-c">W₂ = {w2}</text>
        <Stack x={34} n={2} max={8} hue="b" label="Iin = 2" />
        <Stack x={224} n={w2} max={8} hue="b" label={`Iout = ${w2}`} />
        <text x={150} y={110} className="cs-arrow">→</text>
      </svg>
    );
  },
  caption: (k) => (k === 5 ? L('W₂ 是 W₁ 的 3 倍 → 電流也是 3 倍', 'W₂ is 3× W₁ → the current is 3× too')
    : L(`右邊寬 ${k}、左邊寬 2：印出 ${k} ÷ 2 = ${k / 2} 倍的電流`, `Right width ${k}, left width 2: it prints ${k} ÷ 2 = ${k / 2}× the current`)),
  legend: [{ hue: 'c', label: L('電晶體寬度 W', 'Transistor width W') }, { hue: 'b', label: L('電流 I', 'Current I') }],
  predict: {
    q: L('左邊寬 2、右邊寬 6，輸出電流是輸入的幾倍？', 'Left width 2, right width 6. How many times the input current comes out?'),
    options: [L('2 倍', '2×'), L('3 倍', '3×'), L('6 倍', '6×')], answer: 1, k: 5,
    explain: L('兩顆電晶體看到同一個閘極電壓，每單位寬度流一樣多的電流：6 ÷ 2 = 3 倍。', 'Both transistors see the same gate voltage, so each unit of width carries the same current: 6 ÷ 2 = 3×.'),
  },
  formula: {
    parts: [['Iout', 'b'], [' = '], ['Iin', 'b'], [' × '], ['(W/L)₂', 'c'], [' ÷ '], ['(W/L)₁', 'c']],
    what: L('寬度比例就是電流比例。L 也要一樣（或一起算進比例），兩顆才會配得準。', 'The width ratio is the current ratio. Keep L equal too (or include it in the ratio) for a good match.'),
  },
};

// ---------------------------------------------------------------- the differential pair: only the difference counts

const DP: { d: number; cm: number }[] = [{ d: 0, cm: 0 }, { d: 1, cm: 0 }, { d: 2, cm: 0 }, { d: 0, cm: 1 }];
function dpScene(d: number, cm: number) {
  const left = Math.max(0, Math.min(4, 2 + d)), right = 4 - left;
  return (
    <svg viewBox="0 0 400 190" className="cs-svg" role="img">
      <rect x={60} y={150 - (60 + (cm + d / 2) * 25)} width={40} height={60 + (cm + d / 2) * 25} rx={4} className="cs-block hue-a" />
      <text x={80} y={178} textAnchor="middle" className="cs-label hue-a">v+</text>
      <rect x={300} y={150 - (60 + (cm - d / 2) * 25)} width={40} height={60 + (cm - d / 2) * 25} rx={4} className="cs-block hue-a" />
      <text x={320} y={178} textAnchor="middle" className="cs-label hue-a">v−</text>
      {Array.from({ length: 4 }, (_, i) => (
        <rect key={`${d}${cm}${i}`} x={i < left ? 130 + i * 30 : 250 - (i - left) * 30} y={i < left ? 90 : 120} width={24} height={24} rx={4}
          className="cs-cell hue-b" style={{ animationDelay: `${i * 0.08}s` }} />
      ))}
      <text x={200} y={30} textAnchor="middle" className="cs-label hue-b">{left} : {right}</text>
      <text x={200} y={176} textAnchor="middle" className="cs-small">tail = 4</text>
    </svg>
  );
}
const diffpair: Concept = {
  steps: DP.length,
  scene: (k) => (k === 5 ? dpScene(0, 1.4) : dpScene(DP[k - 1].d, DP[k - 1].cm)),
  caption: (k) => (k === 5 ? L('兩邊一起往上推：差還是 0，電流照樣 2 : 2', 'Both pushed up together: the difference is still 0, so it stays 2 : 2')
    : [L('兩邊一樣：尾電流平分 2 : 2', 'Equal inputs: the tail current splits 2 : 2'), L('v+ 高一點：電流往左倒 3 : 1', 'v+ a little higher: current tips left 3 : 1'), L('差再大一點：全部倒向一邊 4 : 0', 'A bigger difference: all of it goes one way 4 : 0'), L('兩邊一起變高：比例不變！', 'Both higher together: the split does not change!')][k - 1]),
  legend: [{ hue: 'a', label: L('兩個輸入 v+、v−', 'The inputs v+ and v−') }, { hue: 'b', label: L('尾電流怎麼分', 'How the tail current splits') }],
  predict: {
    q: L('雜訊讓 v+ 和 v− 同時都高了 0.2 V，電流會怎麼分？', 'Noise raises both v+ and v− by 0.2 V. How does the current split?'),
    options: [L('往左倒', 'Tips left'), L('往右倒', 'Tips right'), L('不變，還是 2 : 2', 'No change: still 2 : 2')], answer: 2, k: 5,
    explain: L('差動對只看「差」，兩邊一起變的部分（共模）被抵消。所以它能擋掉兩條線上共同的雜訊。', 'A differential pair only sees the difference; what both inputs share (common mode) cancels. That is how it rejects noise picked up by both wires.'),
  },
  formula: {
    parts: [['ΔVout', 'b'], [' = gm · RD · ('], ['v+', 'a'], [' − '], ['v−', 'a'], [')']],
    what: L('只有 v+ − v− 會被放大；兩邊共同的部分（共模）理想上被完全擋掉。', 'Only v+ − v− is amplified; ideally the shared part (common mode) is rejected completely.'),
  },
};

// ---------------------------------------------------------------- phase margin: enough calm to settle

const PMS = [15, 35, 60, 80];
function stepPts(pm: number) {
  const z = Math.min(0.98, pm / 100);
  const wd = Math.sqrt(1 - z * z);
  return Array.from({ length: 121 }, (_, i) => {
    const t = i / 8;
    const y = 1 - Math.exp(-z * t) * (Math.cos(wd * t) + (z / wd) * Math.sin(wd * t));
    return `${20 + i * 3},${150 - Math.max(-0.2, Math.min(1.9, y)) * 70}`;
  }).join(' ');
}
const pm: Concept = {
  steps: PMS.length,
  scene: (k) => {
    const p = k === 5 ? 30 : PMS[k - 1];
    return (
      <svg viewBox="0 0 400 190" className="cs-svg" role="img">
        <line x1={20} x2={380} y1={80} y2={80} className="cs-mark" />
        <polyline key={p} points={stepPts(p)} className="cs-curve hue-b" />
        <text x={380} y={74} textAnchor="end" className="cs-small">target</text>
        <text x={360} y={170} textAnchor="end" className="cs-big hue-a">PM {p}°</text>
      </svg>
    );
  },
  caption: (k) => (k === 5 ? L('30°：還是晃好幾下才停', '30°: it still wobbles several times before settling')
    : [L('15°：晃個不停，幾乎要振盪了', '15°: wobbling on and on, close to oscillating'), L('35°：衝過頭再晃回來', '35°: overshoots and rings back'), L('60°：衝一點點就穩住，剛剛好', '60°: a small overshoot, then steady: just right'), L('80°：很穩，但爬得比較慢', '80°: very steady, but slower to rise')][k - 1]),
  legend: [{ hue: 'a', label: L('相位邊限 PM', 'Phase margin PM') }, { hue: 'b', label: L('輸出的反應', 'The output response') }],
  predict: {
    q: L('相位邊限 30° 和 70°，哪一個會晃比較多？', '30° or 70° of phase margin: which wobbles more?'),
    options: [L('30°', '30°'), L('70°', '70°'), L('一樣', 'The same')], answer: 0, k: 5,
    explain: L('相位邊限是「冷靜度」：越小越容易衝過頭、來回晃。一般設計要 45°～60° 以上。', 'Phase margin is calmness: the smaller it is, the more the output overshoots and rings. Designs usually want 45°–60° or more.'),
  },
  formula: {
    parts: [['PM', 'a'], [' = 180° + ∠A(f'], ['UGB', 'b'], [')']],
    what: L('在增益掉到 1 倍（UGB）的頻率，看相位離 −180° 還差多少。差越多越穩；補償電容 Cc 可以把它拉大。', 'At the frequency where the gain falls to 1 (UGB), see how far the phase is from −180°. More margin is steadier; the compensation capacitor Cc increases it.'),
  },
};

// ---------------------------------------------------------------- bandgap: falling + rising = flat

const KS = [0, 5, 10.6, 16];
function bgScene(K: number) {
  const X = (t: number) => 40 + ((t + 40) / 165) * 320;
  const Y = (v: number) => 160 - (v - 0.3) * 120;
  const veb = (t: number) => 0.65 - 0.0019 * (t - 27);
  const ptat = (t: number) => K * 0.000179 * (t + 273.15);
  const line = (f: (t: number) => number) => [-40, 125].map((t) => `${X(t)},${Y(f(t))}`).join(' ');
  return (
    <svg viewBox="0 0 400 190" className="cs-svg" role="img">
      <polyline points={line(veb)} className="cs-curve hue-a" />
      {K > 0 && <polyline points={line(ptat)} className="cs-curve hue-b" />}
      <polyline key={K} points={line((t) => veb(t) + ptat(t))} className="cs-curve hue-c thick" />
      <text x={44} y={180} className="cs-small">−40 °C</text><text x={360} y={180} textAnchor="end" className="cs-small">125 °C</text>
      <text x={370} y={30} textAnchor="end" className="cs-big hue-c">K = {K}</text>
    </svg>
  );
}
const bandgap: Concept = {
  steps: KS.length,
  scene: (k) => bgScene(k === 5 ? 16 : KS[k - 1]),
  caption: (k) => (k === 5 ? L('K 太大：總和反而越熱越高', 'K too big: the sum now rises with heat')
    : [L('只有 VEB（藍）：越熱越低', 'VEB alone (blue): falls with heat'), L('加一點越熱越高的（橘）：總和（綠）沒那麼斜了', 'Add some of the rising one (orange): the sum (green) slopes less'), L('加得剛剛好：綠線變平，不怕冷熱！', 'Just the right amount: the green line goes flat!'), L('加太多：又斜回另一邊', 'Too much: it tilts the other way')][k - 1]),
  legend: [{ hue: 'a', label: L('VEB：越熱越低', 'VEB: falls with heat') }, { hue: 'b', label: L('K × ΔVEB：越熱越高', 'K × ΔVEB: rises with heat') }, { hue: 'c', label: L('相加 = Vref', 'Sum = Vref') }],
  predict: {
    q: L('綠線還是越熱越高，K 要調大還是調小？', 'The green line still rises with heat. Should K go up or down?'),
    options: [L('調大', 'Up'), L('調小', 'Down'), L('不用動', 'Leave it')], answer: 1, k: 5,
    explain: L('上升的那條（橘）太強了，K 要小一點，讓它剛好抵消藍線的下降。', 'The rising line (orange) is too strong, so K must come down until it exactly cancels the falling blue line.'),
  },
  formula: {
    parts: [['Vref', 'c'], [' = '], ['VEB', 'a'], [' + (R₂ ÷ R₁) × '], ['ΔVEB', 'b']],
    what: L('電路裡的 K 就是 R₂ ÷ R₁。調到剛好時 Vref ≈ 1.2 V，溫度變了它也幾乎不動。', 'In the circuit K is R₂ ÷ R₁. Tuned right, Vref ≈ 1.2 V and barely moves with temperature.'),
  },
};

export const DbConcept = () => <ConceptStory c={db} />;
export const DividerConcept = () => <ConceptStory c={divider} />;
export const MirrorConcept = () => <ConceptStory c={mirror} />;
export const DiffPairConcept = () => <ConceptStory c={diffpair} />;
export const PmConcept = () => <ConceptStory c={pm} />;
export const BandgapConcept = () => <ConceptStory c={bandgap} />;

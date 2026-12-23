// Concept stories, batch 3: the layout chapters. A transistor from two crossing layers, contacts that
// connect layers, common centroid, the well edge, wire delay (length squared) and yield (Pelgrom).
import { ConceptStory, type Concept } from './Concepts';
import type { Localized } from '../i18n';

const L = (zh: string, en: string): Localized => ({ 'zh-TW': zh, en });
// layer colours, matching the layout editor's palette
const DIFF = '#3f9f5a', POLY = '#d64545', LI1 = '#8e5bd1', MET1 = '#3474d6', CUT = '#222';

// ---------------------------------------------------------------- a transistor is two crossing rectangles

const layers: Concept = {
  steps: 4,
  scene: (k) => {
    const wideL = k === 5;
    const pl = wideL ? 64 : 32;
    return (
      <svg viewBox="0 0 400 190" className="cs-svg" role="img">
        {k >= 1 && <rect x={80} y={60} width={240} height={70} rx={3} fill={DIFF} fillOpacity={0.55} stroke={DIFF} strokeWidth={2.5} className="cs-cell" />}
        {k >= 2 && <rect x={200 - pl / 2} y={25} width={pl} height={140} fill={POLY} fillOpacity={0.6} stroke={POLY} strokeWidth={2.5} className="cs-cell" />}
        {k >= 3 && <rect x={200 - pl / 2} y={60} width={pl} height={70} fill="none" stroke="var(--heat)" strokeWidth={4} strokeDasharray="6 4" className="cs-cell" />}
        {k >= 3 && <text x={200} y={20} textAnchor="middle" className="cs-label hue-b">{wideL ? 'L × 2' : 'L'}</text>}
        {k >= 3 && <text x={338} y={100} className="cs-label hue-c">W</text>}
        {k >= 4 && (['s', 'g', 'd'] as const).map((n, i) => (
          <g key={n}>
            {n !== 'g' && <rect x={i === 0 ? 120 : 256} y={84} width={22} height={22} fill={CUT} className="cs-cell" />}
            <text x={i === 0 ? 131 : i === 1 ? 200 : 267} y={i === 1 ? 182 : 150} textAnchor="middle" className="cs-label hue-a">{n}</text>
          </g>
        ))}
      </svg>
    );
  },
  caption: (k) => (k === 5 ? L('多晶矽畫寬一倍：通道變長，電流只剩一半', 'Draw the poly twice as wide: the channel is longer and the current halves')
    : [L('先畫一塊綠色的擴散區（diff）', 'First a green rectangle of diffusion (diff)'), L('再讓紅色的多晶矽（poly）橫跨過去', 'Then a red strip of polysilicon (poly) across it'), L('交叉的地方就是電晶體的通道：寬 W、長 L', 'Where they cross is the channel: width W, length L'), L('兩邊開接觸窗，就是源極 s 和汲極 d；poly 是閘極 g', 'Contacts on both sides make the source s and drain d; the poly is the gate g')][k - 1]),
  legend: [{ hue: 'c', label: L('W：擴散區的寬', 'W: the diffusion width') }, { hue: 'b', label: L('L：多晶矽的寬', 'L: the poly width') }, { hue: 'a', label: L('三個接腳', 'The three terminals') }],
  predict: {
    q: L('把多晶矽畫寬一倍（L × 2），電流會變怎樣？', 'Draw the poly twice as wide (L × 2). What happens to the current?'),
    options: [L('變 2 倍', '× 2'), L('剩一半', 'Halves'), L('不變', 'No change')], answer: 1, k: 5,
    explain: L('L 是電子要走的距離：路變長一倍，電流就少一半。所以 W 越寬越好推、L 越短越快。', 'L is the distance the electrons travel: twice as far, half the current. Wider W pushes more; shorter L is faster.'),
  },
  formula: {
    parts: [['I', 'b'], [' ∝ '], ['W', 'c'], [' ÷ '], ['L', 'b']],
    what: L('電流和 W/L 成正比。SKY130 最短的 L 是 0.15 µm。', 'Current is proportional to W/L. SKY130\'s shortest L is 0.15 µm.'),
  },
};

// ---------------------------------------------------------------- contacts: an elevator between layers

const STACK: [string, string, number][] = [['diff', DIFF, 150], ['licon', CUT, 128], ['li1', LI1, 106], ['mcon', CUT, 84], ['met1', MET1, 62]];
const contacts: Concept = {
  steps: 5,
  scene: (k) => {
    const broken = k === 6;
    const shown = broken ? 5 : k;
    return (
      <svg viewBox="0 0 400 190" className="cs-svg" role="img">
        {STACK.slice(0, shown).map(([name, col, y], i) => {
          const cut = name.endsWith('con');
          if (broken && name === 'mcon') return <text key={name} x={200} y={y + 12} textAnchor="middle" className="cs-big hue-b" style={{ fill: 'var(--bad)' }}>✗</text>;
          return (
            <g key={name} className="cs-cell" style={{ animationDelay: `${i * 0.05}s` }}>
              <rect x={cut ? 186 : 90} y={y - (cut ? 8 : 10)} width={cut ? 28 : 220} height={cut ? 16 : 20} rx={2} fill={col} fillOpacity={cut ? 0.9 : 0.6} stroke={col} strokeWidth={2} />
              <text x={cut ? 230 : 320} y={y + 5} className="cs-label" style={{ fill: cut ? 'var(--ink)' : col }}>{name}</text>
            </g>
          );
        })}
        {!broken && <circle r={8} className="cs-electron hue-b"><animateMotion dur="2.4s" repeatCount="indefinite" path={`M200 150 V${STACK[shown - 1][2]}`} /></circle>}
        <text x={40} y={182} className="cs-small">{broken ? '' : '↑'}</text>
      </svg>
    );
  },
  caption: (k) => (k === 6 ? L('少了 mcon：li1 和 met1 疊在一起也不會通！', 'No mcon: li1 and met1 overlap but do not connect!')
    : [L('訊號從電晶體的擴散區出發', 'The signal starts in the transistor\'s diffusion'), L('licon：一個小洞，往上接到 li1', 'licon: a small hole up to li1'), L('li1：第一層導線（電阻比較大）', 'li1: the first wiring layer (fairly resistive)'), L('mcon：再一個洞，往上接到金屬', 'mcon: another hole, up to metal'), L('met1：真正的金屬導線，可以走很遠', 'met1: real metal wiring that can run far')][k - 1]),
  legend: [{ hue: 'b', label: L('訊號', 'The signal') }],
  predict: {
    q: L('如果 li1 和 met1 重疊，但中間沒有放 mcon，會怎樣？', 'li1 and met1 overlap but there is no mcon between them. What happens?'),
    options: [L('會接通', 'They connect'), L('斷線，不會通', 'Open: no connection')], answer: 1, k: 6,
    explain: L('不同層之間隔著絕緣層，只有「接觸窗」這種小洞能讓它們相連。疊在一起不代表接上。', 'Insulating layers sit between them; only contact holes connect one layer to the next. Overlapping is not connecting.'),
  },
  formula: {
    parts: [['diff', 'c'], [' → licon → '], ['li1', 'a'], [' → mcon → '], ['met1', 'a']],
    what: L('每換一層都要一個接觸窗（cut）。這就是 7-2 要你做的事。', 'Every change of layer needs a contact (cut). That is what level 7-2 asks for.'),
  },
};

// ---------------------------------------------------------------- common centroid

const ARR = ['AABB', 'ABAB', 'ABBA'];
const centroidOff = (a: string) => {
  const pos = (c: string) => [...a].map((x, i) => (x === c ? i : -1)).filter((i) => i >= 0);
  const m = (p: number[]) => p.reduce((s, v) => s + v, 0) / p.length;
  return m(pos('A')) - m(pos('B'));
};
const centroid: Concept = {
  steps: 3,
  scene: (k) => {
    const a = k === 4 ? 'BAAB' : ARR[k - 1];
    const off = centroidOff(a);
    return (
      <svg viewBox="0 0 400 190" className="cs-svg" role="img">
        <defs><linearGradient id="ccg" x1="0" x2="1"><stop offset="0%" stopColor="var(--v-neg)" stopOpacity=".2" /><stop offset="100%" stopColor="var(--v-pos)" stopOpacity=".3" /></linearGradient></defs>
        <rect x={40} y={30} width={320} height={70} rx={6} fill="url(#ccg)" />
        {[...a].map((c, i) => (
          <g key={`${a}${i}`} className="cs-cell" style={{ animationDelay: `${i * 0.08}s` }}>
            <rect x={50 + i * 78} y={40} width={66} height={50} rx={6} className={`cs-res hue-${c === 'A' ? 'c' : 'b'}`} />
            <text x={83 + i * 78} y={74} textAnchor="middle" className={`cs-big hue-${c === 'A' ? 'c' : 'b'}`}>{c}</text>
          </g>
        ))}
        <text x={360} y={120} textAnchor="end" className="cs-small">→</text>
        <rect x={200} y={135} width={Math.max(3, Math.abs(off) * 60)} height={22} transform={off < 0 ? `translate(${-Math.abs(off) * 60} 0)` : undefined} rx={4} className={`cs-block hue-${off === 0 ? 'c' : 'b'}`} />
        <line x1={200} x2={200} y1={130} y2={162} className="cs-mark" />
        <text x={200} y={182} textAnchor="middle" className="cs-label hue-b">ΔVth ∝ {Math.abs(off).toFixed(1)}</text>
      </svg>
    );
  },
  caption: (k) => (k === 4 ? L('B A A B：一樣對稱，重心也重疊，差 0！', 'B A A B: also symmetric, centres coincide, zero difference!')
    : [L('A A B B：A 都在左邊，B 都在右邊，差很多', 'A A B B: all A on the left, all B on the right: a big difference'), L('A B A B：交錯了，但 A 還是偏左一點', 'A B A B: interleaved, but A still leans left'), L('A B B A：A 和 B 的重心重疊，梯度完全抵消！', 'A B B A: A and B share a centre, so the gradient cancels!')][k - 1]),
  legend: [{ hue: 'c', label: L('電晶體 A', 'Transistor A') }, { hue: 'b', label: L('電晶體 B / 兩者的差', 'Transistor B / the difference') }],
  predict: {
    q: L('排成 B A A B，兩顆會差多少？', 'Arranged B A A B, how different are they?'),
    options: [L('差很多', 'A lot'), L('差一點', 'A little'), L('完全一樣', 'Not at all')], answer: 2, k: 4,
    explain: L('只要兩者的「平均位置」相同，線性梯度就會互相抵消，不管誰在外面。', 'As long as their average positions match, a linear gradient cancels, whichever is on the outside.'),
  },
  formula: {
    parts: [['ΔVth', 'b'], [' = g × ('], ['x̄A', 'c'], [' − '], ['x̄B', 'b'], [')']],
    what: L('g 是梯度，x̄A、x̄B 是 A 和 B 的重心（平均位置）。讓兩個重心重疊（共質心），差就是 0。', 'g is the gradient and x̄A, x̄B are the centres (average positions) of A and B. Make them coincide (common centroid) and the difference is zero.'),
  },
};

// ---------------------------------------------------------------- the well edge

const DIST = [0.4, 0.8, 1.6, 3];
const wpe: Concept = {
  steps: 4,
  scene: (k) => {
    const d = k === 5 ? 2 : DIST[k - 1];
    const dv = Math.min(12, 2.4 / (d * d));
    const x = 60 + d * 60;
    return (
      <svg viewBox="0 0 400 190" className="cs-svg" role="img">
        <rect x={60} y={20} width={330} height={110} rx={4} fill="var(--v-neg)" fillOpacity={0.1} stroke="var(--v-neg)" strokeWidth={2} strokeDasharray="6 4" />
        <text x={66} y={36} className="cs-small">N-well</text>
        <rect x={x} y={55} width={50} height={40} rx={4} className="cs-res hue-c" />
        <line x1={60} x2={x} y1={110} y2={110} className="cs-knife" />
        <text x={(60 + x) / 2} y={124} textAnchor="middle" className="cs-label hue-a">d = {d} µm</text>
        <rect x={60} y={150} width={Math.max(4, Math.min(200, dv * 17))} height={22} rx={4} className={`cs-block hue-${dv > 2 ? 'b' : 'c'}`} />
        <text x={390} y={166} textAnchor="end" className="cs-label hue-b">ΔVth ≈ {dv.toFixed(1)} mV</text>
      </svg>
    );
  },
  caption: (k) => (k === 5 ? L('從 1 µm 移到 2 µm：距離 2 倍，影響剩 1/4', 'From 1 µm to 2 µm: twice the distance, a quarter of the effect')
    : [L('緊貼井的邊緣：Vth 被推高很多', 'Right at the well edge: Vth is pushed up a lot'), L('離遠一點，影響小很多', 'A bit further away: much less effect'), L('1.6 µm 以上：幾乎沒影響', '1.6 µm or more: almost no effect'), L('再遠就是浪費面積了', 'Any further just wastes area')][k - 1]),
  legend: [{ hue: 'a', label: L('離井邊的距離 d', 'Distance d from the well edge') }, { hue: 'b', label: L('Vth 被推高多少', 'How far Vth is pushed') }],
  predict: {
    q: L('電晶體離井邊從 1 µm 移到 2 µm，影響會變怎樣？', 'Move a transistor from 1 µm to 2 µm from the well edge. How does the effect change?'),
    options: [L('變一半', 'Half'), L('剩 1/4 左右', 'About a quarter'), L('不變', 'No change')], answer: 1, k: 5,
    explain: L('井鄰近效應大約隨距離的平方變小：距離 2 倍，影響約剩 1/4。所以井要畫得比電晶體大一圈。', 'The well-proximity effect falls roughly with distance squared: twice as far, about a quarter. So draw the well a ring larger than the transistors.'),
  },
  formula: {
    parts: [['ΔVth', 'b'], [' ≈ k ÷ '], ['d', 'a'], ['²', 'a']],
    what: L('離井邊越遠越好；8-2 要求四周至少留 1.6 µm。', 'The further from the well edge the better; level 8-2 asks for at least 1.6 µm all round.'),
  },
};

// ---------------------------------------------------------------- wire delay grows with length squared

const wire: Concept = {
  steps: 3,
  scene: (k) => {
    const S = 30;
    const x0 = 250 - (k * S) / 2 + 20, y0 = 165 - k * S;
    return (
      <svg viewBox="0 0 400 190" className="cs-svg" role="img">
        <rect x={20} y={40} width={k * 40} height={10} rx={3} fill={MET1} fillOpacity={0.7} className="cs-cell" />
        <text x={20} y={30} className="cs-label hue-a">{`L × ${k}`}</text>
        <text x={20} y={76} className="cs-small">R ∝ L, C ∝ L</text>
        {Array.from({ length: k * k }, (_, i) => (
          <rect key={`${k}-${i}`} x={x0 + (i % k) * S} y={y0 + Math.floor(i / k) * S} width={S - 4} height={S - 4} rx={4}
            className="cs-cell hue-b" style={{ animationDelay: `${i * 0.05}s` }} />
        ))}
        <text x={x0 + (k * S) / 2} y={184} textAnchor="middle" className="cs-label hue-b">{`delay × ${k * k}`}</text>
      </svg>
    );
  },
  caption: (k) => (k === 1 ? L('一段導線：一點點電阻、一點點電容', 'One length of wire: a little R and a little C')
    : L(`長度 × ${k}：電阻 × ${k}、電容也 × ${k}，延遲 × ${k * k}！`, `Length × ${k}: R × ${k} and C × ${k}, so the delay is × ${k * k}!`)),
  legend: [{ hue: 'a', label: L('導線長度', 'Wire length') }, { hue: 'b', label: L('延遲', 'Delay') }],
  predict: {
    q: L('導線拉長成 4 倍，延遲大約變幾倍？', 'Make the wire 4 times longer. Roughly how many times the delay?'),
    options: [L('4 倍', '4×'), L('8 倍', '8×'), L('16 倍', '16×')], answer: 2, k: 4,
    explain: L('電阻和電容都跟長度成正比，延遲 ≈ R × C，所以是長度的平方：4 × 4 = 16。長線要盡量短，或中間加緩衝器切成幾段。', 'R and C both grow with length and the delay ≈ R × C, so it goes with length squared: 4 × 4 = 16. Keep long wires short, or break them up with buffers.'),
  },
  formula: {
    parts: [['delay', 'b'], [' ≈ ½ · r · c · '], ['L', 'a'], ['²', 'a']],
    what: L('r、c 是每單位長度的電阻和電容。和 MOS 平方律一樣，又是一個「正方形」。', 'r and c are the resistance and capacitance per unit length. Like the MOS square law, it is another square.'),
  },
};

// ---------------------------------------------------------------- yield and area (Pelgrom)

const AREAS = [1, 4, 9, 16];
function bell(sigma: number) {
  return Array.from({ length: 81 }, (_, i) => {
    const x = (i - 40) / 10;
    return `${200 + x * 40},${150 - 110 * Math.exp(-(x * x) / (2 * sigma * sigma)) * Math.min(1, 0.6 / sigma)}`;
  }).join(' ');
}
const erf = (x: number) => { const t = 1 / (1 + 0.3275911 * Math.abs(x)); const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x); return x >= 0 ? y : -y; };
const yieldOf = (sigma: number) => erf(1 / (sigma * Math.SQRT2)); // pass window ±1 unit
const yieldC: Concept = {
  steps: 4,
  scene: (k) => {
    const area = AREAS[(k === 5 ? 2 : k) - 1];
    const sigma = 1.6 / Math.sqrt(area);
    return (
      <svg viewBox="0 0 400 190" className="cs-svg" role="img">
        <rect x={160} y={30} width={80} height={120} className="cs-band" />
        <text x={200} y={24} textAnchor="middle" className="cs-small">pass</text>
        <polyline key={area} points={bell(sigma)} className="cs-curve hue-b" />
        <line x1={20} x2={380} y1={150} y2={150} className="cs-wire" />
        {Array.from({ length: area }, (_, i) => <rect key={i} x={20 + (i % 4) * 14} y={40 + Math.floor(i / 4) * 14} width={12} height={12} rx={2} className="cs-cell hue-c" />)}
        <text x={20} y={110} className="cs-label hue-c">W·L × {area}</text>
        <text x={380} y={60} textAnchor="end" className="cs-big hue-b">{Math.round(yieldOf(sigma) * 100)}%</text>
        <text x={380} y={80} textAnchor="end" className="cs-small">yield</text>
      </svg>
    );
  },
  caption: (k) => (k === 5 ? L('面積 × 9：分佈窄成 1/3', 'Area × 9: the spread narrows to 1/3')
    : [L('小電晶體：每顆差很多，很多掉出合格範圍', 'Small transistors: they vary a lot, many fall outside'), L('面積 × 4：分佈窄成一半', 'Area × 4: the spread halves'), L('面積 × 9：窄成 1/3，幾乎都合格', 'Area × 9: a third as wide, nearly all pass'), L('面積 × 16：更穩，但晶片也更貴', 'Area × 16: steadier still, but the chip costs more')][k - 1]),
  legend: [{ hue: 'c', label: L('電晶體面積 W·L', 'Transistor area W·L') }, { hue: 'b', label: L('一大批晶片的分佈', 'The spread over many chips') }],
  predict: {
    q: L('想讓隨機誤差（分佈寬度）變成一半，面積要變幾倍？', 'To halve the random spread, how many times the area?'),
    options: [L('2 倍', '2×'), L('4 倍', '4×'), L('8 倍', '8×')], answer: 1, k: 2,
    explain: L('誤差和「面積的平方根」成反比：要一半就要 4 倍面積。所以匹配很貴，類比電路常常比數位電路大。', 'The spread goes with one over the square root of the area: half needs four times the area. Matching is expensive, which is why analog blocks are often large.'),
  },
  formula: {
    parts: [['σ', 'b'], ['(ΔVth) = A_VT ÷ √('], ['W·L', 'c'], [')']],
    what: L('Pelgrom 定律：面積 × 4，隨機誤差減半。系統性誤差（梯度）則要靠共質心擺法。', 'Pelgrom\'s law: four times the area halves the random error. Systematic error (gradients) needs common-centroid placement instead.'),
  },
};

export const LayersConcept = () => <ConceptStory c={layers} />;
export const ContactsConcept = () => <ConceptStory c={contacts} />;
export const CentroidConcept = () => <ConceptStory c={centroid} />;
export const WpeConcept = () => <ConceptStory c={wpe} />;
export const WireConcept = () => <ConceptStory c={wire} />;
export const YieldConcept = () => <ConceptStory c={yieldC} />;

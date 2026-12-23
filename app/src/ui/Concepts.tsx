// Concept stories: teach a relationship by eye before any formula. Three steps, one card:
//   1. watch: a big, coloured animation steps through the idea on its own (loops; can be paused)
//   2. predict: a question about the next step; answering plays that step
//   3. formula: the formula appears with each symbol in the colour of the thing it stood for in the animation
// The design follows where the eye goes first: large, distinct colours, motion, one idea per frame.
import { useEffect, useState, type ReactNode } from 'react';
import { sfx } from '../game/sfx';
import { useT, type Localized } from '../i18n';
import { Icon } from './Icon';

const L = (zh: string, en: string): Localized => ({ 'zh-TW': zh, en });
export type Hue = 'a' | 'b' | 'c';

export interface Concept {
  /** Frames the watch step cycles through (scene k = 1 … steps). */
  steps: number;
  scene: (k: number) => ReactNode;
  caption: (k: number) => Localized;
  legend: { hue: Hue; label: Localized }[];
  predict: { q: Localized; options: Localized[]; answer: number; k: number; explain: Localized };
  formula: { parts: [string, Hue?][]; what: Localized };
}

const reduced = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };

export function ConceptStory({ c }: { c: Concept }) {
  const { L: tr } = useT();
  const [phase, setPhase] = useState<'watch' | 'predict' | 'formula'>('watch');
  const [k, setK] = useState(1);
  const [playing, setPlaying] = useState(() => !reduced());
  const [pick, setPick] = useState<number | null>(null);
  useEffect(() => {
    if (phase !== 'watch' || !playing) return;
    const id = setInterval(() => setK((x) => (x >= c.steps ? 1 : x + 1)), 1900);
    return () => clearInterval(id);
  }, [phase, playing, c.steps]);
  const toPredict = () => { setPhase('predict'); setK(1); setPick(null); };
  const choose = (i: number) => {
    if (pick !== null) return;
    setPick(i);
    if (i === c.predict.answer) sfx.ding(1); else sfx.fail();
    setTimeout(() => setK(c.predict.k), 250);
  };
  const shownK = phase === 'formula' ? c.predict.k : k;
  return (
    <div className="concept explainer">
      <ol className="cs-steps" aria-label={tr(L('三個步驟', 'Three steps'))}>
        {([['watch', L('看', 'Watch')], ['predict', L('猜', 'Predict')], ['formula', L('公式', 'Formula')]] as const).map(([p, label], i) => (
          <li key={p} className={phase === p ? 'now' : (['watch', 'predict', 'formula'].indexOf(phase) > i ? 'done' : '')}>{i + 1}. {tr(label)}</li>
        ))}
      </ol>
      <div className="cs-stage" aria-live="polite">
        {c.scene(shownK)}
        <p className="cs-caption" key={`${phase}${shownK}`}>{tr(c.caption(shownK))}</p>
      </div>
      <div className="cs-legend">{c.legend.map((l) => <span key={l.hue} className={`cs-chip hue-${l.hue}`}>{tr(l.label)}</span>)}</div>

      {phase === 'watch' && (
        <div className="cs-controls">
          <button onClick={() => setPlaying(!playing)} aria-label={tr(playing ? L('暫停', 'Pause') : L('播放', 'Play'))}>{playing ? '❚❚' : '▶'}</button>
          {Array.from({ length: c.steps }, (_, i) => (
            <button key={i} className={`cs-dot${k === i + 1 ? ' on' : ''}`} onClick={() => { setPlaying(false); setK(i + 1); }} aria-label={`${i + 1}`}>{i + 1}</button>
          ))}
          <span className="spacer" />
          <button className="primary" onClick={toPredict}>{tr(L('我看懂了，猜猜看', 'Got it: let me guess'))} <Icon name="arrowRight" size={14} /></button>
        </div>
      )}

      {phase === 'predict' && (
        <div className="cs-predict">
          <p className="cs-q">{tr(c.predict.q)}</p>
          <div className="cs-options">
            {c.predict.options.map((o, i) => (
              <button key={i} className={`cs-option${pick === null ? '' : i === c.predict.answer ? ' right' : i === pick ? ' wrong' : ' dim'}`} onClick={() => choose(i)}>{tr(o)}</button>
            ))}
          </div>
          {pick !== null && (
            <div className="cs-explain">
              <p><b>{pick === c.predict.answer ? tr(L('答對了！', 'Right!')) : tr(L('再看一次：', 'Look again:'))}</b> {tr(c.predict.explain)}</p>
              <button className="primary" onClick={() => setPhase('formula')}>{tr(L('看公式', 'Show the formula'))} <Icon name="arrowRight" size={14} /></button>
            </div>
          )}
        </div>
      )}

      {phase === 'formula' && (
        <div className="cs-formula">
          <p className="cs-eq">{c.formula.parts.map(([t, h], i) => <span key={i} className={h ? `hue-${h}` : undefined}>{t}</span>)}</p>
          <p>{tr(c.formula.what)}</p>
          <p className="cs-note"><Icon name="book" size={14} /> {tr(L('這條公式會一直顯示在工作台畫布的上方，不用再打開小卡。', 'This formula stays pinned above the workbench canvas, so there is no need to reopen the cards.'))}</p>
          <button onClick={() => { setPhase('watch'); setK(1); setPlaying(!reduced()); }}>{tr(L('再看一次動畫', 'Watch again'))}</button>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- shared drawing helpers

/** A vertical stack of `n` unit blocks: linear growth you can count. */
export function Stack({ x, n, max, hue, label }: { x: number; n: number; max: number; hue: Hue; label: string }) {
  const U = Math.min(26, 130 / max);
  return (
    <g>
      {Array.from({ length: n }, (_, i) => <rect key={i} x={x} y={160 - (i + 1) * U} width={44} height={U - 3} rx={3} className={`cs-block hue-${hue}`} style={{ animationDelay: `${i * 0.08}s` }} />)}
      <text x={x + 22} y={182} textAnchor="middle" className={`cs-label hue-${hue}`}>{label}</text>
    </g>
  );
}

// ---------------------------------------------------------------- the MOS square law

const square: Concept = {
  steps: 3,
  scene: (k) => {
    const S = 34;
    const x0 = 220 - (k * S) / 2 + 40, y0 = 160 - k * S;
    return (
      <svg viewBox="0 0 400 190" className="cs-svg" role="img">
        <Stack x={40} n={k} max={4} hue="a" label={`Vov × ${k}`} />
        <text x={130} y={110} className="cs-arrow">→</text>
        {Array.from({ length: k * k }, (_, i) => (
          <rect key={`${k}-${i}`} x={x0 + (i % k) * S} y={y0 + Math.floor(i / k) * S} width={S - 4} height={S - 4} rx={4}
            className="cs-cell hue-b" style={{ animationDelay: `${i * 0.07}s` }} />
        ))}
        <text x={260} y={182} textAnchor="middle" className="cs-label hue-b">{`I × ${k * k}`}</text>
      </svg>
    );
  },
  caption: (k) => k === 1
    ? L('閘極多推一格（Vov × 1），電流是 1 格。', 'Push the gate one step (Vov × 1): one square of current.')
    : L(`Vov 變 ${k} 倍，電流變 ${k} × ${k} = ${k * k} 倍！`, `Vov × ${k}, current × ${k} × ${k} = ${k * k}!`),
  legend: [{ hue: 'a', label: L('Vov = VGS − Vth（閘極多推多少）', 'Vov = VGS − Vth (how hard the gate pushes)') }, { hue: 'b', label: L('電流 I', 'Current I') }],
  predict: {
    q: L('Vov 變成 4 倍，電流會變成幾倍？', 'If Vov becomes 4 times bigger, how many times bigger is the current?'),
    options: [L('4 倍', '4×'), L('8 倍', '8×'), L('16 倍', '16×')], answer: 2, k: 4,
    explain: L('電流是 Vov 排成的「正方形面積」：4 × 4 = 16 格。', 'The current is the area of a square with side Vov: 4 × 4 = 16 squares.'),
  },
  formula: {
    parts: [['I', 'b'], [' = ½ · k′ · (W/L) · '], ['Vov', 'a'], ['²', 'a']],
    what: L('電流和 Vov 的「平方」成正比。½·k′·(W/L) 是電晶體的大小和製程決定的常數：W 越寬，整個正方形一起變大。', 'Current grows with the square of Vov. ½·k′·(W/L) is a constant set by the transistor size and process: a wider W scales the whole square up.'),
  },
};

// ---------------------------------------------------------------- Ohm's law

const OHM_STEPS: [number, number][] = [[1, 1], [2, 1], [3, 1], [3, 3]];
function ohmScene(v: number, r: number) {
  const i = v / r;
  const dur = 2.6 / i;
  return (
    <svg viewBox="0 0 400 190" className="cs-svg" role="img">
      <Stack x={20} n={v} max={4} hue="a" label={`V = ${v}`} />
      <path d="M90 60 H330 V150 H90" className="cs-wire" />
      <rect x={180} y={44} width={30 + r * 14} height={32} rx={6} className="cs-res hue-c" />
      <text x={195 + r * 7} y={100} textAnchor="middle" className="cs-label hue-c">R = {r}</text>
      {Array.from({ length: 6 }, (_, n) => (
        <circle key={`${v}${r}${n}`} r={7} className="cs-electron hue-b">
          <animateMotion dur={`${dur}s`} repeatCount="indefinite" begin={`${(-n * dur) / 6}s`} path="M90 60 H330 V150 H90" />
        </circle>
      ))}
      <text x={360} y={110} textAnchor="middle" className="cs-label hue-b">I = {Number(i.toFixed(2))}</text>
    </svg>
  );
}
const ohm: Concept = {
  steps: OHM_STEPS.length,
  scene: (k) => (k === 5 ? ohmScene(2, 2) : ohmScene(...OHM_STEPS[k - 1])),
  caption: (k) => (k === 5
    ? L('電壓 × 2、電阻也 × 2：推力和阻力一起變大，電流不變。', 'Voltage × 2 and resistance × 2: push and obstacle grow together, so the current stays the same.')
    : k <= 3 ? L(`電壓（推力）× ${k} → 電流跑得快 ${k} 倍`, `Voltage (the push) × ${k} → current flows ${k}× faster`)
      : L('電阻（阻力）變 3 倍 → 電流慢成 1/3', 'Resistance (the obstacle) × 3 → current slows to 1/3')),
  legend: [{ hue: 'a', label: L('電壓 V：推力', 'Voltage V: the push') }, { hue: 'c', label: L('電阻 R：阻力', 'Resistance R: the obstacle') }, { hue: 'b', label: L('電流 I：流量', 'Current I: the flow') }],
  predict: {
    q: L('電壓變 2 倍，電阻也變 2 倍，電流會怎樣？', 'Voltage doubles and resistance doubles too. What happens to the current?'),
    options: [L('變 4 倍', '× 4'), L('不變', 'The same'), L('變一半', 'Halves')], answer: 1, k: 5,
    explain: L('推力加倍、阻力也加倍，剛好抵消：電流 = 電壓 ÷ 電阻。', 'Twice the push against twice the obstacle cancels out: current = voltage ÷ resistance.'),
  },
  formula: {
    parts: [['I', 'b'], [' = '], ['V', 'a'], [' ÷ '], ['R', 'c']],
    what: L('電流 = 推力 ÷ 阻力。反過來也常用：V = I × R、R = V ÷ I。', 'Current = push ÷ obstacle. Turned around: V = I × R and R = V ÷ I.'),
  },
};

// ---------------------------------------------------------------- RC charging

const RC_FILL = [0.632, 0.865, 0.95, 0.982];
const rc: Concept = {
  steps: 4,
  scene: (k) => {
    const doubleR = k === 6;
    const f = doubleR ? RC_FILL[0] : RC_FILL[Math.min(4, k) - 1];
    const t = doubleR ? 2 : k;
    return (
      <svg viewBox="0 0 400 190" className="cs-svg" role="img">
        <rect x={40} y={20} width={60} height={14} rx={3} className="cs-res hue-c" />
        <text x={70} y={14} textAnchor="middle" className="cs-label hue-c">R{doubleR ? ' × 2' : ''}</text>
        <rect x={120} y={30} width={120} height={140} rx={6} className="cs-tank" />
        <rect x={122} y={168 - 136 * f} width={116} height={136 * f} className="cs-water hue-a" />
        <line x1={115} x2={245} y1={168 - 136 * 0.632} y2={168 - 136 * 0.632} className="cs-mark" />
        <text x={250} y={172 - 136 * 0.632} className="cs-small">63%</text>
        <text x={180} y={182} textAnchor="middle" className="cs-label hue-a">C</text>
        <text x={330} y={80} textAnchor="middle" className="cs-big hue-b">{t} τ</text>
        <text x={330} y={120} textAnchor="middle" className="cs-big hue-a">{Math.round(f * 100)}%</text>
      </svg>
    );
  },
  caption: (k) => (k === 6
    ? L('水龍頭關小一半（R × 2）：要 2 倍時間才裝到 63%。', 'Close the tap halfway (R × 2): it takes twice as long to reach 63 %.')
    : [L('過了 1 個 τ：裝到 63%', 'After 1 τ: 63 % full'), L('2 個 τ：86%，越來越慢', '2 τ: 86 %, slowing down'), L('3 個 τ：95%', '3 τ: 95 %'), L('4–5 個 τ：幾乎滿了', '4–5 τ: nearly full')][Math.min(4, k) - 1]),
  legend: [{ hue: 'c', label: L('電阻 R：水龍頭', 'Resistor R: the tap') }, { hue: 'a', label: L('電容 C：水塔', 'Capacitor C: the tank') }, { hue: 'b', label: L('時間 τ', 'Time τ') }],
  predict: {
    q: L('水龍頭關小一半（電阻變 2 倍），裝到 63% 要多久？', 'Close the tap halfway (resistance × 2). How long to reach 63 %?'),
    options: [L('一樣 1 τ', 'Still 1 τ'), L('2 倍時間', 'Twice as long'), L('一半時間', 'Half the time')], answer: 1, k: 6,
    explain: L('τ = R × C：R 變 2 倍，τ 也變 2 倍。水塔（C）變大也一樣會變慢。', 'τ = R × C: double R and τ doubles. A bigger tank (C) slows it the same way.'),
  },
  formula: {
    parts: [['τ', 'b'], [' = '], ['R', 'c'], [' × '], ['C', 'a']],
    what: L('時間常數 τ（秒）：過 1 τ 充到 63%，5 τ 幾乎充滿。', 'The time constant τ (seconds): 63 % after 1 τ, nearly full after 5 τ.'),
  },
};

// ---------------------------------------------------------------- the diode's exponential

const diode: Concept = {
  steps: 4,
  scene: (k) => {
    const n = 10 ** (k - 1); // 1, 10, 100, 1000 units of current
    const shown = Math.min(n, 100);
    const C = 11;
    return (
      <svg viewBox="0 0 400 190" className="cs-svg" role="img">
        <rect x={30} y={40} width={40} height={130} rx={4} className="cs-tank" />
        <rect x={32} y={168 - (0.6 + (k - 1) * 0.06) * 150} width={36} height={(0.6 + (k - 1) * 0.06) * 150} className="cs-water hue-a" />
        <text x={50} y={186} textAnchor="middle" className="cs-label hue-a">{(600 + (k - 1) * 60)} mV</text>
        <text x={100} y={110} className="cs-arrow">→</text>
        {Array.from({ length: shown }, (_, i) => (
          <rect key={`${k}-${i}`} x={150 + (i % 10) * C} y={160 - Math.floor(i / 10) * C} width={C - 2} height={C - 2} rx={2}
            className="cs-cell hue-b" style={{ animationDelay: `${(i % 30) * 0.015}s` }} />
        ))}
        {n > 100 && <text x={205} y={70} textAnchor="middle" className="cs-big hue-b cs-burst">× {n}!</text>}
        <text x={330} y={110} textAnchor="middle" className="cs-big hue-b">I × {n}</text>
      </svg>
    );
  },
  caption: (k) => (k === 1
    ? L('推過門檻（約 0.6 V），開始有一點電流。', 'Past the threshold (about 0.6 V), a little current flows.')
    : L(`電壓只多了 ${(k - 1) * 60} mV（藍色幾乎沒變），電流卻變 ${10 ** (k - 1)} 倍！`, `Only ${(k - 1) * 60} mV more (the blue barely moves), yet the current is ${10 ** (k - 1)}× bigger!`)),
  legend: [{ hue: 'a', label: L('電壓 V', 'Voltage V') }, { hue: 'b', label: L('電流 I', 'Current I') }],
  predict: {
    q: L('從門檻再多推 120 mV，電流變幾倍？', 'Push 120 mV past the threshold. How many times more current?'),
    options: [L('2 倍', '2×'), L('20 倍', '20×'), L('100 倍', '100×')], answer: 2, k: 3,
    explain: L('每多約 60 mV 就 × 10：60 mV 兩次是 10 × 10 = 100 倍。這叫「指數成長」，所以二極體一定要串電阻限流。', 'Every ~60 mV multiplies by 10: twice is 10 × 10 = 100×. That is exponential growth, which is why a diode always needs a resistor to limit its current.'),
  },
  formula: {
    parts: [['I', 'b'], [' ≈ Is · e^('], ['V', 'a'], [' ÷ VT)']],
    what: L('VT ≈ 26 mV。指數讓電壓幾乎固定在 0.6–0.7 V，電流卻非常敏感。', 'VT ≈ 26 mV. The exponential pins the voltage near 0.6–0.7 V while the current is extremely sensitive.'),
  },
};

export const SquareConcept = () => <ConceptStory c={square} />;
export const OhmConcept = () => <ConceptStory c={ohm} />;
export const RcConcept = () => <ConceptStory c={rc} />;
export const DiodeConcept = () => <ConceptStory c={diode} />;

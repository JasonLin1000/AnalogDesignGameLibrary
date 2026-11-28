// Interactive explainers for the layout chapters (7–10): the layer stack, a transistor from above,
// common-centroid matching, wire RC, IR drop and yield. Numbers are SKY130-flavoured approximations.
import { useState, type ReactNode } from 'react';
import { useT, type Localized } from '../i18n';
import { formatEng } from '../schematic/units';

const tx = (zh: string, en: string): Localized => ({ 'zh-TW': zh, en });

function Slider({ label, v, set, lo, hi, shown, step = 0.01 }: { label: string; v: number; set: (n: number) => void; lo: number; hi: number; shown: string; step?: number }) {
  return (
    <label className="bx-slider">
      <span>{label}</span>
      <input type="range" min={lo} max={hi} step={step} value={v} onChange={(e) => set(Number(e.target.value))} aria-valuetext={shown} />
      <b>{shown}</b>
    </label>
  );
}
function Panel({ children, readout, controls }: { children: ReactNode; readout: ReactNode; controls: ReactNode }) {
  return (
    <div className="bode-x explainer">
      {children}
      <div className="bx-readout" aria-live="polite">{readout}</div>
      <div className="bx-controls">{controls}</div>
    </div>
  );
}
function Choice<T extends string>({ options, v, set }: { options: [T, string][]; v: T; set: (x: T) => void }) {
  return (
    <div className="ex-choice" role="radiogroup">
      {options.map(([k, label]) => <button key={k} role="radio" aria-checked={v === k} className={v === k ? 'on' : ''} onClick={() => set(k)}>{label}</button>)}
    </div>
  );
}

// ---------------- the layer stack in cross-section ----------------
type LayerKey = 'sub' | 'diff' | 'poly' | 'licon' | 'li1' | 'mcon' | 'met1';
const STACK: { k: LayerKey; name: string; d: Localized }[] = [
  { k: 'met1', name: 'met1', d: tx('第一層金屬：真正的「導線」，電阻很小，用來長距離連線。接腳標籤放在這裡。', 'Metal 1: the real wires, low resistance, for longer routes. Pin labels go here.') },
  { k: 'mcon', name: 'mcon', d: tx('li1 和 met1 之間的小柱子（接觸窗）。', 'The little pillar (contact) between li1 and met1.') },
  { k: 'li1', name: 'li1', d: tx('局部互連：很薄的一層導體，電阻比金屬大，適合短距離。', 'Local interconnect: a thin conductor, more resistive than metal; good for short hops.') },
  { k: 'licon', name: 'licon', d: tx('把 diff 或 poly 接到 li1 的接觸窗。', 'The contact from diff or poly up to li1.') },
  { k: 'poly', name: 'poly', d: tx('多晶矽：電晶體的閘極。它的寬度就是通道長度 L。', 'Polysilicon: the transistor gate. Its width is the channel length L.') },
  { k: 'diff', name: 'diff', d: tx('擴散區：電晶體的源極和汲極，電流在 poly 下方的通道流過。', 'Diffusion: the source and drain; current flows through the channel under the poly.') },
  { k: 'sub', name: 'substrate', d: tx('矽基板：所有東西都長在它上面。NMOS 的基板要用 ptap 接地。', 'The silicon substrate everything is built on; tie it to ground with a ptap for NMOS.') },
];
export function StackExplorer() {
  const { L } = useT();
  const [sel, setSel] = useState<LayerKey>('poly');
  const cur = STACK.find((s) => s.k === sel)!;
  const hl = (k: LayerKey) => `ex-layer l-${k}${sel === k ? ' sel' : ''}`;
  const click = (k: LayerKey) => ({ onClick: () => setSel(k), style: { cursor: 'pointer' } });
  return (
    <Panel readout={<span><b>{cur.name}</b> · {L(cur.d)}</span>}
      controls={<div className="ex-choice">{STACK.map((s) => <button key={s.k} className={sel === s.k ? 'on' : ''} onClick={() => setSel(s.k)}>{s.name}</button>)}</div>}>
      <svg viewBox="0 0 320 150" className="ex-svg" role="img" aria-label={L(tx('電晶體的剖面圖：各層由下往上堆疊', 'Transistor cross-section: the layers stacked bottom to top'))}>
        <rect x={10} y={110} width={300} height={34} className={hl('sub')} {...click('sub')} />
        <rect x={40} y={102} width={80} height={10} className={hl('diff')} {...click('diff')} />
        <rect x={200} y={102} width={80} height={10} className={hl('diff')} {...click('diff')} />
        <rect x={140} y={92} width={40} height={10} className={hl('poly')} {...click('poly')} />
        {[70, 240].map((x) => <rect key={x} x={x} y={72} width={14} height={30} className={hl('licon')} {...click('licon')} />)}
        <rect x={153} y={72} width={14} height={20} className={hl('licon')} {...click('licon')} />
        {[50, 220, 140].map((x) => <rect key={x} x={x} y={62} width={x === 140 ? 40 : 54} height={10} className={hl('li1')} {...click('li1')} />)}
        {[70, 240, 153].map((x) => <rect key={x} x={x} y={38} width={14} height={24} className={hl('mcon')} {...click('mcon')} />)}
        {[44, 214, 134].map((x) => <rect key={x} x={x} y={26} width={x === 134 ? 52 : 66} height={12} className={hl('met1')} {...click('met1')} />)}
        <text x={77} y={20} className="bx-tick" textAnchor="middle">S</text>
        <text x={160} y={20} className="bx-tick" textAnchor="middle">G</text>
        <text x={247} y={20} className="bx-tick" textAnchor="middle">D</text>
      </svg>
    </Panel>
  );
}

// ---------------- a transistor seen from above ----------------
export function MosTopExplorer() {
  const { L } = useT();
  const [w, setW] = useState(1);
  const [l, setL] = useState(0.15);
  const S = 46; // px per µm
  const cx = 160, cy = 78, dw = w * S, pl = l * S, ext = 0.25 * S, pe = 0.13 * S;
  const ratio = (w / l) / (1 / 0.15);
  return (
    <Panel
      readout={<><span>W/L = <b>{(w / l).toFixed(2)}</b></span><span>{L(tx('電流約為 W=1、L=0.15 的', 'Current vs W=1, L=0.15:'))} <b>{ratio.toFixed(2)} ×</b></span>
        <span className="bx-zone">{L(l > 0.5 ? tx('L 長：匹配好、ro 大，但比較慢、面積大', 'Long L: better matching and ro, but slower and bigger') : tx('L 短：速度快、面積小', 'Short L: fast and compact'))}</span></>}
      controls={<>
        <Slider label="W" v={w} set={setW} lo={0.42} hi={2.4} step={0.02} shown={`${w.toFixed(2)} µm`} />
        <Slider label="L" v={l} set={setL} lo={0.15} hi={1} step={0.01} shown={`${l.toFixed(2)} µm`} />
      </>}>
      <svg viewBox="0 0 320 160" className="ex-svg" role="img" aria-label={L(tx('從上面看的電晶體：diff 和橫跨的 poly', 'A transistor from above: diff with poly across it'))}>
        <rect x={cx - pl / 2 - ext - 34} y={cy - dw / 2} width={pl + 2 * ext + 68} height={dw} className="ex-layer l-diff" />
        <rect x={cx - pl / 2} y={cy - dw / 2 - pe - 6} width={pl} height={dw + 2 * pe + 12} className="ex-layer l-poly" />
        <text x={cx - pl / 2 - ext - 10} y={cy + 4} className="bx-tick" textAnchor="middle">S</text>
        <text x={cx + pl / 2 + ext + 10} y={cy + 4} className="bx-tick" textAnchor="middle">D</text>
        <text x={cx} y={cy - dw / 2 - pe - 10} className="bx-tick" textAnchor="middle">G (poly)</text>
        {/* dimensions */}
        <line x1={cx - pl / 2} x2={cx + pl / 2} y1={cy + dw / 2 + pe + 16} y2={cy + dw / 2 + pe + 16} className="bx-fc" />
        <text x={cx} y={cy + dw / 2 + pe + 28} className="bx-fc-label" textAnchor="middle">L</text>
        <line x1={cx + pl / 2 + ext + 40} x2={cx + pl / 2 + ext + 40} y1={cy - dw / 2} y2={cy + dw / 2} className="bx-fc" />
        <text x={cx + pl / 2 + ext + 46} y={cy + 4} className="bx-fc-label">W</text>
      </svg>
    </Panel>
  );
}

// ---------------- common centroid ----------------
type Pattern = 'AABB' | 'ABAB' | 'ABBA';
export function CentroidExplorer() {
  const { L } = useT();
  const [pat, setPat] = useState<Pattern>('AABB');
  const [g, setG] = useState(2); // mV per finger pitch
  const xs = [0, 1, 2, 3].map((i) => i - 1.5);
  const shift = (x: number) => g * x; // linear gradient in Vth (mV)
  const who = pat.split('') as ('A' | 'B')[];
  const avg = (k: 'A' | 'B') => { const v = xs.filter((_, i) => who[i] === k).map(shift); return v.reduce((a, b) => a + b, 0) / v.length; };
  const mis = avg('A') - avg('B');
  const W = 300, H = 140, base = 80, k = 9;
  return (
    <Panel
      readout={<><span>ΔVth(A) = <b>{avg('A').toFixed(1)} mV</b></span><span>ΔVth(B) = <b>{avg('B').toFixed(1)} mV</b></span>
        <span className={Math.abs(mis) < 0.05 ? 'bx-zone' : 'bx-zone bad'}>{L(tx('A 和 B 的差', 'A − B'))} {mis.toFixed(1)} mV {Math.abs(mis) < 0.05 ? L(tx('：完全抵消！', ': cancelled!')) : ''}</span></>}
      controls={<>
        <Choice options={[['AABB', 'A A B B'], ['ABAB', 'A B A B'], ['ABBA', 'A B B A']]} v={pat} set={setPat} />
        <Slider label={L(tx('梯度', 'Gradient'))} v={g} set={setG} lo={0} hi={4} step={0.1} shown={`${g.toFixed(1)} mV/finger`} />
      </>}>
      <svg viewBox={`0 0 ${W} ${H}`} className="ex-svg" role="img" aria-label={L(tx('四個 finger 的排列與製程梯度', 'Four fingers and a process gradient'))}>
        <defs><linearGradient id="grad-wafer" x1="0" x2="1"><stop offset="0" stopColor="var(--v-neg)" stopOpacity=".25" /><stop offset="1" stopColor="var(--v-pos)" stopOpacity=".25" /></linearGradient></defs>
        <rect x={10} y={10} width={W - 20} height={40} fill="url(#grad-wafer)" rx={6} />
        <text x={16} y={24} className="bx-tick">{L(tx('製程梯度 →', 'process gradient →'))}</text>
        <line x1={10} x2={W - 10} y1={base} y2={base} className="bx-axis" />
        {xs.map((x, i) => {
          const cxp = 60 + i * 60, v = shift(x);
          return (
            <g key={i}>
              <rect x={cxp - 16} y={30} width={32} height={18} rx={3} className={`ex-finger ${who[i]}`} />
              <text x={cxp} y={43} className="bx-tick ex-finger-t" textAnchor="middle">{who[i]}</text>
              <rect x={cxp - 8} y={v >= 0 ? base - v * k : base} width={16} height={Math.abs(v) * k} className={`ex-finger ${who[i]}`} />
            </g>
          );
        })}
        <text x={W - 12} y={H - 6} className="bx-tick" textAnchor="end">{L(tx('每個 finger 的 Vth 偏移', 'Vth shift of each finger'))}</text>
      </svg>
    </Panel>
  );
}

// ---------------- wire RC ----------------
const METALS: Record<string, { rs: number; c: number; name: string }> = {
  li1: { rs: 12.8, c: 0.06, name: 'li1' },   // Ω/□, fF/µm (area + fringe, rough)
  met1: { rs: 0.125, c: 0.045, name: 'met1' },
  met2: { rs: 0.125, c: 0.035, name: 'met2' },
};
export function WireRcExplorer() {
  const { L } = useT();
  const [lay, setLay] = useState<'li1' | 'met1' | 'met2'>('li1');
  const [len, setLen] = useState(300);
  const [w, setW] = useState(0.17);
  const m = METALS[lay];
  const R = m.rs * len / w, C = (m.c * len * (1 + 0.5 * w)) * 1e-15, CL = 20e-15, RDRV = 2000;
  const tauPre = RDRV * CL, tauPost = RDRV * (CL + C) + R * (CL + C / 2);
  const W = 300, H = 120, TM = 6 * Math.max(tauPost, tauPre), x = (t: number) => 10 + (t / TM) * (W - 20), y = (v: number) => H - 14 - v * (H - 28);
  const curve = (tau: number) => Array.from({ length: 121 }, (_, i) => { const t = (i / 120) * TM; return `${i ? 'L' : 'M'}${x(t).toFixed(1)},${y(1 - Math.exp(-t / tau)).toFixed(1)}`; }).join('');
  return (
    <Panel
      readout={<><span>R = <b>{formatEng(R, 'Ω', 3)}</b></span><span>C = <b>{formatEng(C, 'F', 3)}</b></span><span>{L(tx('延遲', 'Delay'))} pre <b>{formatEng(0.69 * tauPre, 's', 2)}</b> → post <b>{formatEng(0.69 * tauPost, 's', 2)}</b></span></>}
      controls={<>
        <Choice options={[['li1', 'li1'], ['met1', 'met1'], ['met2', 'met2']]} v={lay} set={setLay} />
        <Slider label={L(tx('長度', 'Length'))} v={len} set={setLen} lo={10} hi={1000} step={10} shown={`${len} µm`} />
        <Slider label={L(tx('寬度', 'Width'))} v={w} set={setW} lo={0.14} hi={2} step={0.01} shown={`${w.toFixed(2)} µm`} />
      </>}>
      <svg viewBox={`0 0 ${W} ${H}`} className="ex-svg" role="img" aria-label={L(tx('理想導線與真實導線的步階響應', 'Step response with an ideal and a real wire'))}>
        <line x1={10} x2={W - 10} y1={y(0)} y2={y(0)} className="bx-axis" />
        <path d={curve(tauPre)} className="bx-in" />
        <path d={curve(tauPost)} className="bx-out" />
        <text x={W - 10} y={y(1) - 4} className="bx-tick" textAnchor="end">{formatEng(TM, 's', 2)}</text>
      </svg>
      <p className="ex-legend"><span className="bx-key in" /> pre-sim {L(tx('（理想導線）', '(ideal wire)'))} <span className="bx-key out" /> post-sim {L(tx('（加上寄生 RC）', '(with parasitic RC)'))}</p>
    </Panel>
  );
}

// ---------------- IR drop ----------------
export function IrDropExplorer() {
  const { L } = useT();
  const [i, setI] = useState(2e-3);
  const [w, setW] = useState(0.5);
  const len = 200, rs = 0.125, R = rs * len / w, dv = i * R;
  const pct = Math.min(1, dv / 0.1);
  return (
    <Panel
      readout={<><span>R = <b>{formatEng(R, 'Ω', 3)}</b></span><span>ΔV = I × R = <b>{formatEng(dv, 'V', 3)}</b></span>
        <span className={dv > 0.02 ? 'bx-zone bad' : 'bx-zone'}>{L(dv > 0.02 ? tx('源極被抬高：電晶體電流會變小', 'The source is lifted: the transistor loses current') : tx('壓降很小，沒問題', 'Small drop, fine'))}</span></>}
      controls={<>
        <Slider label={L(tx('電流', 'Current'))} v={i} set={setI} lo={0} hi={5e-3} step={0.1e-3} shown={formatEng(i, 'A', 2)} />
        <Slider label={L(tx('線寬', 'Width'))} v={w} set={setW} lo={0.14} hi={6} step={0.02} shown={`${w.toFixed(2)} µm`} />
      </>}>
      <svg viewBox="0 0 300 110" className="ex-svg" role="img" aria-label={L(tx('一條地線上的電壓分布', 'Voltage along a ground line'))}>
        <defs><linearGradient id="ir-grad" x1="0" x2="1"><stop offset="0" stopColor="var(--v-neg)" stopOpacity=".15" /><stop offset="1" stopColor="var(--v-pos)" stopOpacity={0.15 + 0.85 * pct} /></linearGradient></defs>
        <rect x={20} y={55 - Math.max(3, w * 6)} width={240} height={Math.max(6, w * 12)} fill="url(#ir-grad)" stroke="var(--ink)" strokeWidth={1} />
        <text x={20} y={95} className="bx-tick">gnd pad 0 V</text>
        <text x={260} y={95} className="bx-tick" textAnchor="end">{L(tx('電晶體源極', 'transistor source'))} {formatEng(dv, 'V', 2)}</text>
        <text x={140} y={20} className="bx-tick" textAnchor="middle">{L(tx('met1，長 200 µm', 'met1, 200 µm long'))} · {L(tx('電流 →', 'current →'))}</text>
      </svg>
    </Panel>
  );
}

// ---------------- yield ----------------
const phi = (z: number) => 0.5 * (1 + Math.tanh(0.7978845608 * (z + 0.044715 * z * z * z))); // normal CDF approximation
export function YieldExplorer() {
  const { L } = useT();
  const [mu, setMu] = useState(1.5);    // systematic error, %
  const [sig, setSig] = useState(1.2);  // random sigma, %
  const lim = 3; // spec ±3 %
  const yld = phi((lim - mu) / sig) - phi((-lim - mu) / sig);
  const W = 300, H = 130, x = (e: number) => 20 + ((e + 6) / 12) * (W - 40), pdf = (e: number) => Math.exp(-0.5 * ((e - mu) / sig) ** 2);
  const pts = Array.from({ length: 121 }, (_, i) => -6 + i * 0.1);
  const area = (inside: boolean) => `M${x(inside ? -lim : -6)},${H - 20} ` + pts.filter((e) => inside ? Math.abs(e) <= lim : true).map((e) => `L${x(e).toFixed(1)},${(H - 20 - pdf(e) * 80).toFixed(1)}`).join(' ') + ` L${x(inside ? lim : 6)},${H - 20} Z`;
  return (
    <Panel
      readout={<><span>{L(tx('系統性誤差', 'Systematic'))} <b>{mu.toFixed(1)}%</b></span><span>{L(tx('隨機 σ', 'Random σ'))} <b>{sig.toFixed(1)}%</b></span>
        <span className={yld >= 0.9 ? 'bx-zone' : 'bx-zone bad'}>{L(tx('良率', 'Yield'))} {(yld * 100).toFixed(1)}%</span></>}
      controls={<>
        <Slider label={L(tx('系統性', 'Systematic'))} v={mu} set={setMu} lo={-3} hi={3} step={0.1} shown={`${mu.toFixed(1)}%`} />
        <Slider label={L(tx('隨機 σ', 'Random σ'))} v={sig} set={setSig} lo={0.2} hi={3} step={0.1} shown={`${sig.toFixed(1)}%`} />
      </>}>
      <svg viewBox={`0 0 ${W} ${H}`} className="ex-svg" role="img" aria-label={L(tx('晶片誤差的分布與規格範圍', 'Distribution of chip errors against the spec window'))}>
        <path d={area(false)} className="ex-dist out" />
        <path d={area(true)} className="ex-dist in" />
        {[-lim, lim].map((e) => <line key={e} x1={x(e)} x2={x(e)} y1={14} y2={H - 20} className="bx-fc" />)}
        <text x={x(0)} y={12} className="bx-fc-label" textAnchor="middle">{L(tx('規格 ±3%', 'spec ±3 %'))}</text>
        <line x1={20} x2={W - 20} y1={H - 20} y2={H - 20} className="bx-axis" />
        {[-6, -3, 0, 3, 6].map((e) => <text key={e} x={x(e)} y={H - 6} className="bx-tick" textAnchor="middle">{e}%</text>)}
      </svg>
    </Panel>
  );
}

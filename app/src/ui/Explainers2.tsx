// Interactive explainers for chapters 2–6: diode I–V, MOS I–V, the common-source amplifier,
// the differential pair, phase margin and the bandgap's temperature cancellation.
// Simple textbook models, tuned to look like the levels' real (SPICE) behaviour.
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
const path = (n: number, f: (i: number) => [number, number]) =>
  Array.from({ length: n + 1 }, (_, i) => { const [x, y] = f(i); return `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`; }).join('');

// ---------------- diode: exponential I–V ----------------
export function DiodeExplorer() {
  const { L } = useT();
  const [v, setV] = useState(0.6);
  const IS = 1e-12, VT = 0.026;
  const I = (x: number) => IS * (Math.exp(x / VT) - 1);
  const W = 300, H = 150, P = 30, IMAX = 10e-3;
  const x = (u: number) => P + (u / 0.8) * (W - P - 8), y = (i: number) => H - 20 - Math.min(1.05, i / IMAX) * (H - 30);
  const cur = I(v);
  return (
    <Panel
      readout={<><span>V = <b>{v.toFixed(3)} V</b></span><span>I = <b>{formatEng(cur, 'A', 3)}</b></span>
        <span className="bx-zone">{L(cur < 1e-5 ? tx('幾乎不導通', 'barely conducting') : cur < IMAX ? tx('開始導通：電流暴增', 'turning on: current shoots up') : tx('電流已經很大，要用電阻限流', 'large current: limit it with a resistor'))}</span></>}
      controls={<Slider label={L(tx('電壓', 'Voltage'))} v={v} set={setV} lo={0} hi={0.8} step={0.005} shown={`${v.toFixed(3)} V`} />}>
      <svg viewBox={`0 0 ${W} ${H}`} className="ex-svg" role="img" aria-label={L(tx('二極體電流對電壓的曲線', 'Diode current against voltage'))}>
        <line x1={P} x2={W - 8} y1={y(0)} y2={y(0)} className="bx-axis" />
        <line x1={P} x2={P} y1={y(0)} y2={8} className="bx-axis" />
        {[0.2, 0.4, 0.6, 0.8].map((u) => <text key={u} x={x(u)} y={H - 6} className="bx-tick" textAnchor="middle">{u} V</text>)}
        <text x={P - 3} y={y(IMAX) + 3} className="bx-tick" textAnchor="end">10m</text>
        <text x={P - 3} y={y(0) + 3} className="bx-tick" textAnchor="end">0</text>
        <path d={path(160, (i) => { const u = (i / 160) * 0.8; return [x(u), y(I(u))]; })} className="bx-curve" />
        <line x1={x(v)} x2={x(v)} y1={y(0)} y2={y(cur)} className="bx-now-line" />
        <circle cx={x(v)} cy={y(cur)} r={5} className="bx-dot" />
      </svg>
    </Panel>
  );
}

// ---------------- MOSFET: output characteristics and regions ----------------
const VTH = 0.45, K = 1e-3, LAMBDA = 0.08;
export function mosId(vgs: number, vds: number): number {
  const ov = vgs - VTH;
  if (ov <= 0) return 0;
  return vds < ov ? K * (ov * vds - vds * vds / 2) : (K / 2) * ov * ov * (1 + LAMBDA * (vds - ov));
}
export function MosExplorer() {
  const { L } = useT();
  const [vgs, setVgs] = useState(0.8);
  const [vds, setVds] = useState(1.2);
  const W = 300, H = 160, P = 34, IMAX = 0.6e-3;
  const x = (u: number) => P + (u / 1.8) * (W - P - 8), y = (i: number) => H - 20 - Math.min(1.05, i / IMAX) * (H - 30);
  const id = mosId(vgs, vds), ov = vgs - VTH;
  const region = ov <= 0 ? 'off' : vds < ov ? 'triode' : 'sat';
  const names: Record<string, Localized> = {
    off: tx('截止：閘極電壓不夠，水閘關著', 'Off: gate too low, the sluice is shut'),
    triode: tx('三極區：像一顆可變電阻（開關用）', 'Triode: a variable resistor (switches)'),
    sat: tx('飽和區：電流幾乎只看 VGS（放大器用）', 'Saturation: current set by VGS (amplifiers)'),
  };
  return (
    <Panel
      readout={<><span>V<sub>GS</sub> − V<sub>th</sub> = <b>{ov.toFixed(2)} V</b></span><span>I<sub>D</sub> = <b>{formatEng(id, 'A', 3)}</b></span><span className="bx-zone">{L(names[region])}</span></>}
      controls={<>
        <Slider label="VGS" v={vgs} set={setVgs} lo={0} hi={1.4} step={0.01} shown={`${vgs.toFixed(2)} V`} />
        <Slider label="VDS" v={vds} set={setVds} lo={0} hi={1.8} step={0.01} shown={`${vds.toFixed(2)} V`} />
      </>}>
      <svg viewBox={`0 0 ${W} ${H}`} className="ex-svg" role="img" aria-label={L(tx('MOS 電晶體的 ID 對 VDS 曲線', 'MOS drain current against VDS'))}>
        <line x1={P} x2={W - 8} y1={y(0)} y2={y(0)} className="bx-axis" />
        <line x1={P} x2={P} y1={y(0)} y2={8} className="bx-axis" />
        {[0.6, 1.2, 1.8].map((u) => <text key={u} x={x(u)} y={H - 6} className="bx-tick" textAnchor="middle">{u} V</text>)}
        <text x={W - 8} y={y(0) - 4} className="bx-tick" textAnchor="end">VDS</text>
        <text x={P - 3} y={y(0.5e-3) + 3} className="bx-tick" textAnchor="end">0.5mA</text>
        {/* the triode / saturation boundary VDS = VGS − Vth */}
        <path d={path(60, (i) => { const o = (i / 60) * 0.95; return [x(o), y((K / 2) * o * o)]; })} className="bx-fc" fill="none" />
        {[0.6, 0.8, 1.0, 1.2, 1.4].map((g) => (
          <path key={g} d={path(90, (i) => { const u = (i / 90) * 1.8; return [x(u), y(mosId(g, u))]; })} className="bx-grid" fill="none" />
        ))}
        <path d={path(90, (i) => { const u = (i / 90) * 1.8; return [x(u), y(mosId(vgs, u))]; })} className="bx-curve" />
        <circle cx={x(vds)} cy={y(id)} r={5} className="bx-dot" />
        <text x={x(0.25)} y={18} className="bx-fc-label">{L(tx('三極區 ← │ → 飽和區', 'triode ← │ → saturation'))}</text>
      </svg>
    </Panel>
  );
}

// ---------------- common-source amplifier: a small wiggle becomes a big (inverted) one ----------------
export function CsAmpExplorer() {
  const { L } = useT();
  const [vb, setVb] = useState(0.65);
  const [lr, setLr] = useState(Math.log10(40000));
  const [amp, setAmp] = useState(0.02);
  const VDD = 1.8, RD = 10 ** lr;
  // output for a given gate voltage, solved for the drain node by bisection (handles triode clipping)
  const vout = (vg: number) => {
    let lo = 0, hi = VDD;
    // more current through RD than the transistor sinks → the drain node sits higher
    for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if ((VDD - m) / RD > mosId(vg, m)) lo = m; else hi = m; }
    return (lo + hi) / 2;
  };
  const vo = vout(vb), ov = vb - VTH, gm = ov > 0 ? K * ov : 0, gain = gm * RD;
  const sat = vo > ov && ov > 0;
  const W = 300, H = 160, mid = (v: number) => H - 14 - (v / VDD) * (H - 24);
  const wave = (f: (u: number) => number) => path(120, (i) => { const u = i / 120; return [6 + u * (W - 12), mid(f(u))]; });
  const sin = (u: number) => Math.sin(2 * Math.PI * 2 * u);
  return (
    <Panel
      readout={<><span>{L(tx('輸出偏壓', 'Output bias'))} <b>{vo.toFixed(2)} V</b></span><span>{L(tx('增益', 'Gain'))} gm·RD ≈ <b>{gain.toFixed(1)} ×</b> = <b>{(20 * Math.log10(Math.max(gain, 1e-6))).toFixed(1)} dB</b></span>
        <span className={sat ? 'bx-zone' : 'bx-zone bad'}>{L(ov <= 0 ? tx('電晶體沒導通，沒有增益', 'Transistor off: no gain') : sat ? tx('飽和區：正常放大（反相）', 'Saturation: amplifying (inverted)') : tx('掉進三極區：波形被削平了', 'Fell into triode: the wave is clipped'))}</span></>}
      controls={<>
        <Slider label={L(tx('輸入偏壓', 'Input bias'))} v={vb} set={setVb} lo={0.4} hi={1.0} step={0.005} shown={`${vb.toFixed(3)} V`} />
        <Slider label="RD" v={lr} set={setLr} lo={3} hi={5} shown={formatEng(RD, 'Ω', 3)} />
        <Slider label={L(tx('輸入振幅', 'Input swing'))} v={amp} set={setAmp} lo={0} hi={0.06} step={0.002} shown={formatEng(amp, 'V', 2)} />
      </>}>
      <svg viewBox={`0 0 ${W} ${H}`} className="ex-svg" role="img" aria-label={L(tx('共源放大器的輸入與輸出波形', 'Common-source input and output waveforms'))}>
        {[0, 0.6, 1.2, 1.8].map((v) => <g key={v}><line x1={6} x2={W - 6} y1={mid(v)} y2={mid(v)} className="bx-grid" /><text x={W - 4} y={mid(v) - 2} className="bx-tick" textAnchor="end">{v} V</text></g>)}
        <path d={wave((u) => vb + amp * sin(u))} className="bx-in" />
        <path d={wave((u) => vout(vb + amp * sin(u)))} className="bx-out" />
      </svg>
      <p className="ex-legend"><span className="bx-key in" /> {L(tx('輸入（閘極）', 'Input (gate)'))} <span className="bx-key out" /> {L(tx('輸出（汲極）', 'Output (drain)'))}</p>
    </Panel>
  );
}

// ---------------- differential pair: a seesaw ----------------
export function DiffPairExplorer() {
  const { L } = useT();
  const [vd, setVd] = useState(0.02);  // differential input
  const [vc, setVc] = useState(0.9);   // common-mode input
  const IT = 200e-6, VDD = 1.8, R = 5000, VOV = 0.15;
  const share = (d: number) => Math.tanh(d / (2 * VOV) * 1.6);
  const i1 = (IT / 2) * (1 + share(vd)), i2 = IT - i1;
  const tailOk = vc - VTH - VOV > 0.15; // the tail transistor needs headroom
  const o1 = VDD - i1 * R, o2 = VDD - i2 * R;
  const tilt = -Math.max(-1, Math.min(1, share(vd))) * 14; // the side carrying more current goes down
  return (
    <Panel
      readout={<><span>I₁ = <b>{formatEng(i1, 'A', 3)}</b></span><span>I₂ = <b>{formatEng(i2, 'A', 3)}</b></span>
        <span>{L(tx('輸出差', 'Output difference'))} <b>{formatEng(o2 - o1, 'V', 3)}</b></span>
        <span className={tailOk ? 'bx-zone' : 'bx-zone bad'}>{L(tailOk ? tx('共模電壓改變，輸出差不變', 'Common mode moves, the difference does not') : tx('共模太低：尾電流源沒空間了', 'Common mode too low: the tail source runs out of room'))}</span></>}
      controls={<>
        <Slider label={L(tx('差動輸入', 'Difference'))} v={vd} set={setVd} lo={-0.2} hi={0.2} step={0.005} shown={formatEng(vd, 'V', 2)} />
        <Slider label={L(tx('共模輸入', 'Common mode'))} v={vc} set={setVc} lo={0.5} hi={1.4} step={0.01} shown={`${vc.toFixed(2)} V`} />
      </>}>
      <svg viewBox="0 0 300 130" className="ex-svg" role="img" aria-label={L(tx('差動對的蹺蹺板比喻', 'The differential pair as a seesaw'))}>
        <g transform={`rotate(${tilt} 150 70)`}>
          <rect x={40} y={66} width={220} height={8} rx={3} className="ex-beam" />
          <rect x={44} y={66 - 50 * i1 / IT} width={26} height={50 * i1 / IT} className="ex-bar out" />
          <rect x={230} y={66 - 50 * i2 / IT} width={26} height={50 * i2 / IT} className="ex-bar in" />
        </g>
        <path d="M150,74 l-14,28 h28 z" className="ex-pivot" />
        <text x={57} y={120} className="bx-tick" textAnchor="middle">I₁ (inp)</text>
        <text x={243} y={120} className="bx-tick" textAnchor="middle">I₂ (inn)</text>
        <text x={150} y={124} className="bx-tick" textAnchor="middle">{L(tx('尾電流 200 µA 固定', 'tail fixed at 200 µA'))}</text>
      </svg>
    </Panel>
  );
}

// ---------------- phase margin: step response ringing ----------------
export function RingingExplorer() {
  const { L } = useT();
  const [pm, setPm] = useState(30);
  // two-pole loop: PM = atan(2ζ / √(√(1 + 4ζ⁴) − 2ζ²)); invert it for the closed-loop damping ζ
  const pmOf = (z: number) => Math.atan(2 * z / Math.sqrt(Math.sqrt(1 + 4 * z ** 4) - 2 * z * z)) * 180 / Math.PI;
  let zl = 0.001, zh = 3;
  for (let i = 0; i < 50; i++) { const m = (zl + zh) / 2; if (pmOf(m) < pm) zl = m; else zh = m; }
  const zeta = (zl + zh) / 2;
  const wn = 1;
  const step = (t: number) => {
    if (zeta >= 1) return 1 - Math.exp(-wn * t) * (1 + wn * t);
    const wd = wn * Math.sqrt(1 - zeta * zeta);
    return 1 - Math.exp(-zeta * wn * t) * (Math.cos(wd * t) + (zeta / Math.sqrt(1 - zeta * zeta)) * Math.sin(wd * t));
  };
  const over = zeta < 1 ? Math.exp(-Math.PI * zeta / Math.sqrt(1 - zeta * zeta)) * 100 : 0;
  const W = 300, H = 150, TM = 20, x = (t: number) => 10 + (t / TM) * (W - 20), y = (v: number) => H - 16 - (v / 1.8) * (H - 26);
  return (
    <Panel
      readout={<><span>{L(tx('相位邊限', 'Phase margin'))} <b>{pm}°</b></span><span>{L(tx('過衝', 'Overshoot'))} <b>{over.toFixed(0)}%</b></span>
        <span className={pm < 45 ? 'bx-zone bad' : 'bx-zone'}>{L(pm < 30 ? tx('快要振盪了！', 'Close to oscillating!') : pm < 45 ? tx('會晃好幾下', 'Rings several times') : pm < 70 ? tx('穩定，反應也快', 'Stable and quick') : tx('很穩，但比較慢', 'Very stable, a bit slow'))}</span></>}
      controls={<Slider label={L(tx('相位邊限', 'Phase margin'))} v={pm} set={setPm} lo={5} hi={85} step={1} shown={`${pm}°`} />}>
      <svg viewBox={`0 0 ${W} ${H}`} className="ex-svg" role="img" aria-label={L(tx('閉迴路步階響應', 'Closed-loop step response'))}>
        <line x1={10} x2={W - 10} y1={y(1)} y2={y(1)} className="bx-fc" />
        <text x={W - 10} y={y(1) - 4} className="bx-fc-label" textAnchor="end">{L(tx('目標', 'target'))}</text>
        <line x1={10} x2={W - 10} y1={y(0)} y2={y(0)} className="bx-axis" />
        <path d={path(200, (i) => { const t = (i / 200) * TM; return [x(t), y(step(t))]; })} className="bx-curve" />
      </svg>
    </Panel>
  );
}

// ---------------- bandgap: CTAT + K·PTAT ----------------
export function TempcoExplorer() {
  const { L } = useT();
  const [k, setK] = useState(5);
  const T0 = 27, VEB0 = 0.72, SLOPE = -1.8e-3, PTAT0 = 0.0258 * Math.log(8); // ΔVEB at 27 °C for N = 8
  const veb = (t: number) => VEB0 + SLOPE * (t - T0);
  const ptat = (t: number) => k * PTAT0 * (t + 273.15) / (T0 + 273.15);
  const ref = (t: number) => veb(t) + ptat(t);
  const dRef = (ref(125) - ref(-40)) / 165 * 1000; // mV / °C
  const W = 300, H = 160, x = (t: number) => 30 + ((t + 40) / 165) * (W - 40), y = (v: number) => H - 18 - (v / 1.6) * (H - 28);
  const T = Array.from({ length: 34 }, (_, i) => -40 + i * 5);
  const line = (f: (t: number) => number) => path(T.length - 1, (i) => [x(T[i]), y(f(T[i]))]);
  return (
    <Panel
      readout={<><span>V<sub>REF</sub>(27 °C) = <b>{ref(27).toFixed(3)} V</b></span><span>{L(tx('斜率', 'Slope'))} <b>{dRef >= 0 ? '+' : ''}{dRef.toFixed(2)} mV/°C</b></span>
        <span className={Math.abs(dRef) < 0.15 ? 'bx-zone' : 'bx-zone bad'}>{L(Math.abs(dRef) < 0.15 ? tx('幾乎是平的：溫度抵消了！', 'Almost flat: temperature cancels!') : dRef > 0 ? tx('PTAT 太多，往上翹', 'Too much PTAT: tilts up') : tx('PTAT 不夠，往下掉', 'Not enough PTAT: tilts down'))}</span></>}
      controls={<Slider label={L(tx('PTAT 倍數 K', 'PTAT gain K'))} v={k} set={setK} lo={0} hi={14} step={0.1} shown={k.toFixed(1)} />}>
      <svg viewBox={`0 0 ${W} ${H}`} className="ex-svg" role="img" aria-label={L(tx('VEB、PTAT 與兩者相加對溫度的曲線', 'VEB, PTAT and their sum against temperature'))}>
        {[0, 0.4, 0.8, 1.2].map((v) => <g key={v}><line x1={30} x2={W - 10} y1={y(v)} y2={y(v)} className="bx-grid" /><text x={27} y={y(v) + 3} className="bx-tick" textAnchor="end">{v}</text></g>)}
        {[-40, 27, 125].map((t) => <text key={t} x={x(t)} y={H - 4} className="bx-tick" textAnchor="middle">{t} °C</text>)}
        <path d={line(veb)} className="ex-ctat" />
        <path d={line(ptat)} className="ex-ptat" />
        <path d={line(ref)} className="bx-curve" />
        <text x={x(110)} y={y(veb(110)) + 12} className="bx-tick ex-ctat-t">CTAT (VEB)</text>
        <text x={x(110)} y={y(ptat(110)) - 6} className="bx-tick ex-ptat-t">K·ΔVEB</text>
        <text x={x(-38)} y={y(ref(-40)) - 6} className="bx-tick">VREF</text>
      </svg>
    </Panel>
  );
}

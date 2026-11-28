// Interactive explainer for an RC low-pass: drag the frequency and see the output sine shrink and
// lag, while a dot walks along the Bode plot. R and C move the cutoff.
import { useId, useState } from 'react';
import { useT } from '../i18n';
import { formatEng } from '../schematic/units';

const F0 = 1, F1 = 6; // log10 Hz range of the plot: 10 Hz … 1 MHz
const DB0 = -60, DB1 = 5;

export function BodeExplorer() {
  const { t } = useT();
  const id = useId();
  const [lf, setLf] = useState(Math.log10(300));   // frequency
  const [lr, setLr] = useState(3);                  // R = 1 kΩ
  const [lc, setLc] = useState(-7);                 // C = 100 nF
  const f = 10 ** lf, R = 10 ** lr, C = 10 ** lc;
  const fc = 1 / (2 * Math.PI * R * C);
  const H = (x: number) => 1 / Math.sqrt(1 + (x / fc) ** 2);
  const ph = (x: number) => -Math.atan(x / fc) * 180 / Math.PI;
  const mag = H(f), db = 20 * Math.log10(mag), phase = ph(f);

  // ---- waveforms: two periods of input and output ----
  const WW = 260, WH = 150, mid = WH / 2, amp = 56;
  const wave = (a: number, phDeg: number) => Array.from({ length: 121 }, (_, i) => {
    const u = i / 120;
    return `${i ? 'L' : 'M'}${(u * WW).toFixed(1)},${(mid - a * amp * Math.sin(2 * Math.PI * 2 * u + phDeg * Math.PI / 180)).toFixed(1)}`;
  }).join('');

  // ---- Bode plot ----
  const BW = 300, MH = 120, PH = 70, GAP = 18, PAD = 30;
  const xOf = (lx: number) => PAD + (lx - F0) / (F1 - F0) * (BW - PAD - 6);
  const yDb = (d: number) => 6 + (DB1 - Math.max(DB0, Math.min(DB1, d))) / (DB1 - DB0) * (MH - 12);
  const yPh = (p: number) => MH + GAP + (-p / 90) * PH;
  const curve = (fn: (x: number) => number) => Array.from({ length: 151 }, (_, i) => {
    const lx = F0 + (F1 - F0) * i / 150;
    return `${i ? 'L' : 'M'}${xOf(lx).toFixed(1)},${fn(10 ** lx).toFixed(1)}`;
  }).join('');
  const lfc = Math.log10(fc);
  const fcIn = lfc >= F0 && lfc <= F1;

  const slider = (label: string, v: number, set: (n: number) => void, lo: number, hi: number, shown: string) => (
    <label className="bx-slider">
      <span>{label}</span>
      <input type="range" min={lo} max={hi} step={0.01} value={v} onChange={(e) => set(Number(e.target.value))} aria-valuetext={shown} />
      <b>{shown}</b>
    </label>
  );

  return (
    <div className="bode-x">
      <div className="bx-plots">
        <figure>
          <svg viewBox={`0 0 ${WW} ${WH}`} role="img" aria-label={t('bx.waveAria')}>
            <line x1={0} x2={WW} y1={mid} y2={mid} className="bx-axis" />
            <path d={wave(1, 0)} className="bx-in" />
            <path d={wave(mag, phase)} className="bx-out" />
          </svg>
          <figcaption><span className="bx-key in" /> {t('bx.in')} <span className="bx-key out" /> {t('bx.out')}</figcaption>
        </figure>
        <figure>
          <svg viewBox={`0 0 ${BW} ${MH + GAP + PH + 18}`} role="img" aria-label={t('bx.bodeAria')}>
            {[1, 2, 3, 4, 5, 6].map((k) => (
              <g key={k}>
                <line x1={xOf(k)} x2={xOf(k)} y1={4} y2={MH + GAP + PH} className="bx-grid" />
                <text x={xOf(k)} y={MH + GAP + PH + 13} className="bx-tick" textAnchor="middle">{formatEng(10 ** k, 'Hz', 1).replace(' ', '')}</text>
              </g>
            ))}
            {[0, -20, -40, -60].map((d) => (
              <g key={d}><line x1={PAD} x2={BW - 6} y1={yDb(d)} y2={yDb(d)} className="bx-grid" />
                <text x={PAD - 3} y={yDb(d) + 3} className="bx-tick" textAnchor="end">{d}</text></g>
            ))}
            <text x={PAD - 3} y={yPh(0) + 3} className="bx-tick" textAnchor="end">0°</text>
            <text x={PAD - 3} y={yPh(-90) + 3} className="bx-tick" textAnchor="end">−90°</text>
            <line x1={PAD} x2={BW - 6} y1={yPh(-45)} y2={yPh(-45)} className="bx-grid" />
            {fcIn && <><line x1={xOf(lfc)} x2={xOf(lfc)} y1={4} y2={MH + GAP + PH} className="bx-fc" />
              <text x={xOf(lfc) + 3} y={14} className="bx-fc-label">fc</text></>}
            <path d={curve((x) => yDb(20 * Math.log10(H(x))))} className="bx-curve" />
            <path d={curve((x) => yPh(ph(x)))} className="bx-curve" />
            <line x1={xOf(lf)} x2={xOf(lf)} y1={yDb(db)} y2={yPh(phase)} className="bx-now-line" />
            <circle cx={xOf(lf)} cy={yDb(db)} r={5} className="bx-dot" />
            <circle cx={xOf(lf)} cy={yPh(phase)} r={4} className="bx-dot" />
          </svg>
        </figure>
      </div>
      <div className="bx-readout" aria-live="polite">
        <span>{t('bx.gain')} <b>× {mag.toFixed(mag < 0.1 ? 3 : 2)}</b> = <b>{db.toFixed(1)} dB</b></span>
        <span>{t('bx.phase')} <b>{phase.toFixed(0)}°</b></span>
        <span>fc = <b>{formatEng(fc, 'Hz', 3)}</b></span>
        <span className="bx-zone">{f < fc / 3 ? t('bx.pass') : f > fc * 3 ? t('bx.stop') : t('bx.edge')}</span>
      </div>
      <div className="bx-controls" id={id}>
        {slider(t('bx.freq'), lf, setLf, F0, F1, formatEng(f, 'Hz', 3))}
        {slider('R', lr, setLr, 2, 5, formatEng(R, 'Ω', 3))}
        {slider('C', lc, setLc, -9, -6, formatEng(C, 'F', 3))}
      </div>
    </div>
  );
}

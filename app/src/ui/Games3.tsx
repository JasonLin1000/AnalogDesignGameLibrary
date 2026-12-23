// Mini-games, batch 3: the seesaw (common-source gain vs clipping), tug of war (differential pair) and the
// balance pole (phase margin).
import { useEffect, useState } from 'react';
import {
  CC_VALUES, CS_VDD, DIFF_CM_MIN, DIFF_MAX, DIFF_VOLTS, E_VALUES, POLE_ROUNDS, SEESAW_BIAS, SEESAW_ROUNDS, TUG_ROUNDS, TUG_TOL,
  csAmp, loop, stepAt, tug,
} from '../game/games';
import { useT, type Localized } from '../i18n';
import { formatEng } from '../schematic/units';
import { GameShell, Pick, useRounds } from './Games';

const L = (zh: string, en: string): Localized => ({ 'zh-TW': zh, en });
const fmt = (v: number, u: string) => formatEng(v, u, 3);
const volts = (v: number) => `${v.toFixed(2)} V`;

// ---------------------------------------------------------------- seesaw (common-source amplifier)
export function SeesawGame() {
  const { L: tr } = useT();
  const g = useRounds('seesaw', SEESAW_ROUNDS.length);
  const r = SEESAW_ROUNDS[g.round] ?? SEESAW_ROUNDS[0];
  const [bi, setBi] = useState(2);
  const [ri, setRi] = useState(10);
  const [shown, setShown] = useState(false);
  useEffect(() => { if (r.vgs !== undefined) setBi(SEESAW_BIAS.indexOf(r.vgs)); setShown(false); }, [g.round]); // eslint-disable-line react-hooks/exhaustive-deps
  const vgs = SEESAW_BIAS[bi], RD = E_VALUES[ri];
  const a = csAmp(vgs, RD, r.vin);
  const go = () => {
    setShown(true);
    if (a.clip) {
      g.result(false, a.clip === 'low'
        ? L(`波形底部被削平了！輸出中心掉到 ${volts(a.bias)}，往下擺時電晶體掉出飽和區。RD 小一點，或讓偏壓電流小一點。`, `The bottom of the wave is clipped! The output centre fell to ${volts(a.bias)}, so on the way down the transistor leaves saturation. Use a smaller RD or less bias current.`)
        : L(`波形頂部撞到電源 ${CS_VDD} V 被削平了。RD 大一點讓中心往下移。`, `The top of the wave hits the ${CS_VDD} V supply. A bigger RD moves the centre down.`));
      return;
    }
    const ok = a.gain >= r.gain;
    g.result(ok, ok
      ? L(`放大 ${a.gain.toFixed(1)} 倍，波形完整沒被削掉！`, `${a.gain.toFixed(1)}× gain and a clean, unclipped wave!`)
      : L(`只放大 ${a.gain.toFixed(1)} 倍，不夠。RD 加大（或偏壓加高）增益就會變大，但小心別削到波形。`, `Only ${a.gain.toFixed(1)}×: not enough. A bigger RD (or more bias) raises the gain, but watch out for clipping.`));
  };
  // waveforms: input (scaled ×10 for visibility) and output, with the clip limits
  const X = (k: number) => 20 + k * 3.2;
  const Y = (v: number) => 130 - (v / CS_VDD) * 115;
  const wave = (f: (s: number) => number) => Array.from({ length: 101 }, (_, k) => `${X(k)},${Y(f(Math.sin((k / 100) * 4 * Math.PI)))}`).join(' ');
  const out = (s: number) => Math.max(a.ov, Math.min(CS_VDD, a.bias - a.gain * r.vin * s));
  return (
    <GameShell id="seesaw" title={L('翹翹板放大器', 'The seesaw amplifier')} round={g.round} rounds={SEESAW_ROUNDS.length} feedback={g.feedback} won={g.won} onAgain={g.again} onNext={g.next}
      goal={L(`把 ${fmt(r.vin, 'V')} 的小訊號放大至少 ${r.gain} 倍，而且波形不能被削掉。像翹翹板：輸入往上一點，輸出就往下很多。${r.vgs === undefined ? '這回合偏壓也可以調。' : ''}`, `Amplify a ${fmt(r.vin, 'V')} signal at least ${r.gain}×, without clipping the wave. Like a seesaw: the input nudges up and the output swings down a lot.${r.vgs === undefined ? ' This round you can change the bias too.' : ''}`)}>
      <svg viewBox="0 0 360 140" className="ex-svg" role="img" aria-label={tr(L('輸入和輸出波形', 'Input and output waveforms'))}>
        <rect x={20} y={Y(a.ov)} width={320} height={130 - Y(a.ov)} className="mg-clipzone" />
        <line x1={20} x2={340} y1={Y(CS_VDD)} y2={Y(CS_VDD)} className="bx-axis" />
        <text x={340} y={Y(a.ov) + 12} className="bx-tick" textAnchor="end">{tr(L('掉出飽和區', 'out of saturation'))}</text>
        <polyline points={wave((s) => vgs + r.vin * s * 10)} className="mg-in" />
        {shown && <polyline points={wave(out)} className="mg-curve" />}
        {shown && <line x1={20} x2={340} y1={Y(a.bias)} y2={Y(a.bias)} className="mg-goal-line" />}
        <text x={22} y={Y(vgs) - 6} className="bx-tick">{tr(L('輸入（放大 10 倍畫）', 'input (drawn ×10)'))}</text>
      </svg>
      <div className="bx-readout"><span>{tr(L('增益', 'Gain'))} <b>{a.gain.toFixed(1)}×</b></span><span>{tr(L('輸出中心', 'Output centre'))} <b>{volts(a.bias)}</b></span></div>
      <div className="bx-controls">
        <Pick label={tr(L('負載電阻 RD', 'Load resistor RD'))} values={E_VALUES} i={ri} set={(i) => { setRi(i); setShown(false); g.clear(); }} unit="Ω" />
        <Pick label={tr(L('輸入偏壓 VGS', 'Input bias VGS'))} values={SEESAW_BIAS} i={bi} set={(i) => { setBi(i); setShown(false); g.clear(); }} unit="V" show={volts} locked={r.vgs !== undefined} />
      </div>
      {!g.feedback?.ok && <button className="primary mg-go" onClick={go}>{tr(L('送訊號！', 'Send the signal!'))}</button>}
    </GameShell>
  );
}

// ---------------------------------------------------------------- tug of war (differential pair)
export function TugGame() {
  const { L: tr } = useT();
  const g = useRounds('tug', TUG_ROUNDS.length);
  const r = TUG_ROUNDS[g.round] ?? TUG_ROUNDS[0];
  const idx = (v: number) => DIFF_VOLTS.findIndex((x) => Math.abs(x - v) < 1e-9);
  const [pi, setPi] = useState(idx(1));
  const [ni, setNi] = useState(idx(1));
  useEffect(() => {
    if (r.vp !== undefined) setPi(idx(r.vp));
    if (r.vn !== undefined) setNi(idx(r.vn));
  }, [g.round]); // eslint-disable-line react-hooks/exhaustive-deps
  const vp = DIFF_VOLTS[pi], vn = DIFF_VOLTS[ni];
  const tg = tug(vp, vn);
  const go = () => {
    if (tg.starved) { g.result(false, L(`兩隊都沒力了：平均電壓 ${volts(tg.cm)} 太低，尾電流源沒空間工作。兩邊一起拉高到平均 ${DIFF_CM_MIN} V 以上。`, `Both teams are exhausted: the average ${volts(tg.cm)} is too low for the tail current source. Raise both so the average is at least ${DIFF_CM_MIN} V.`)); return; }
    const ok = Math.abs(tg.out - r.flag) <= TUG_TOL;
    g.result(ok, ok
      ? L(`旗子停在 ${tg.out.toFixed(2)} V！只有兩邊的「差」（${(vp - vn).toFixed(2)} V × ${4}）會讓旗子移動。`, `The flag stops at ${tg.out.toFixed(2)} V! Only the difference (${(vp - vn).toFixed(2)} V × 4) moves the flag.`)
      : tg.out < r.flag
        ? L(`旗子太偏左（${tg.out.toFixed(2)} V）。右隊（v+）要比左隊（v−）拉得更用力。`, `The flag is too far left (${tg.out.toFixed(2)} V). The right team (v+) must pull harder than the left (v−).`)
        : L(`旗子太偏右（${tg.out.toFixed(2)} V）。左隊（v−）要拉得更用力。`, `The flag is too far right (${tg.out.toFixed(2)} V). The left team (v−) must pull harder.`));
  };
  const fx = (v: number) => 180 + (v / DIFF_MAX) * 140;
  return (
    <GameShell id="tug" title={L('拔河', 'Tug of war')} round={g.round} rounds={TUG_ROUNDS.length} feedback={g.feedback} won={g.won} onAgain={g.again} onNext={g.next}
      goal={L(`把旗子拉到 ${r.flag > 0 ? '+' : ''}${r.flag} V 的位置。差動對只看兩邊的「差」：兩隊一起加力，旗子不會動。但兩隊的平均（共模）不能低於 ${DIFF_CM_MIN} V。`, `Pull the flag to ${r.flag > 0 ? '+' : ''}${r.flag} V. A differential pair only sees the difference: if both teams pull harder together, the flag stays put. But their average (common mode) must stay at ${DIFF_CM_MIN} V or more.`)}>
      <svg viewBox="0 0 360 120" className="ex-svg" role="img" aria-label={tr(L('拔河的繩子和旗子', 'A tug-of-war rope and flag'))}>
        <line x1={20} x2={340} y1={60} y2={60} className={tg.starved ? 'mg-rope slack' : 'mg-rope'} />
        <rect x={fx(r.flag * (1 - 0.001)) - 4} y={30} width={8} height={60} className="mg-zone" />
        <g transform={`translate(${fx(tg.out)} 60)`}>
          <line y1={-30} y2={0} className="mg-knife" />
          <path d="M0 -30 L18 -24 L0 -18 Z" className="mg-flag" />
        </g>
        <text x={40} y={100} className="bx-tick" textAnchor="middle">v− {volts(vn)}</text>
        <text x={320} y={100} className="bx-tick" textAnchor="middle">v+ {volts(vp)}</text>
        <text x={40} y={50} fontSize={26} textAnchor="middle">🧒</text>
        <text x={320} y={50} fontSize={26} textAnchor="middle">🧒</text>
        <text x={180} y={115} className="bx-tick" textAnchor="middle">{tr(L('平均', 'average'))} {volts(tg.cm)}{tg.starved ? ` · ${tr(L('太低！', 'too low!'))}` : ''}</text>
      </svg>
      <div className="bx-controls">
        <Pick label={tr(L('右隊 v+', 'Right team v+'))} values={DIFF_VOLTS} i={pi} set={(i) => { setPi(i); g.clear(); }} unit="V" show={volts} locked={r.vp !== undefined} />
        <Pick label={tr(L('左隊 v−', 'Left team v−'))} values={DIFF_VOLTS} i={ni} set={(i) => { setNi(i); g.clear(); }} unit="V" show={volts} locked={r.vn !== undefined} />
      </div>
      {!g.feedback?.ok && <button className="primary mg-go" onClick={go}>{tr(L('開始拔！', 'Pull!'))}</button>}
    </GameShell>
  );
}

// ---------------------------------------------------------------- balance pole (phase margin)
export function PoleGame() {
  const { L: tr } = useT();
  const g = useRounds('pole', POLE_ROUNDS.length);
  const r = POLE_ROUNDS[g.round] ?? POLE_ROUNDS[0];
  const [ci, setCi] = useState(0);
  const [shown, setShown] = useState(false);
  useEffect(() => setShown(false), [g.round]);
  const cc = CC_VALUES[ci];
  const lp = loop(cc, r.p2);
  const go = () => {
    setShown(true);
    if (lp.pm < r.pm) { g.result(false, L(`晃個不停！相位邊限只有 ${lp.pm.toFixed(0)}°。補償電容 Cc 加大，讓它冷靜一點。`, `It keeps wobbling! Phase margin is only ${lp.pm.toFixed(0)}°. A bigger Cc calms it down.`)); return; }
    if (r.ugb !== undefined && lp.ugb < r.ugb) { g.result(false, L(`穩是穩了，但太慢（頻寬 ${fmt(lp.ugb, 'Hz')}）。Cc 小一點，反應會快一些。`, `Steady, but too slow (bandwidth ${fmt(lp.ugb, 'Hz')}). A smaller Cc reacts faster.`)); return; }
    g.result(true, L(`又快又穩：相位邊限 ${lp.pm.toFixed(0)}°、頻寬 ${fmt(lp.ugb, 'Hz')}。`, `Fast and steady: ${lp.pm.toFixed(0)}° of phase margin and ${fmt(lp.ugb, 'Hz')} of bandwidth.`));
  };
  const T = 6 / (2 * Math.PI * 10e6);
  const X = (k: number) => 20 + k * 3.2;
  const Y = (v: number) => 120 - v * 60;
  const pts = Array.from({ length: 101 }, (_, k) => `${X(k)},${Y(Math.max(-0.2, Math.min(1.9, stepAt((k / 100) * T, lp.pm, lp.ugb))))}`).join(' ');
  const tilt = shown ? Math.max(-30, Math.min(30, (60 - lp.pm) * 0.6)) : 0;
  return (
    <GameShell id="pole" title={L('平衡桿', 'The balance pole')} round={g.round} rounds={POLE_ROUNDS.length} feedback={g.feedback} won={g.won} onAgain={g.again} onNext={g.next}
      goal={r.ugb === undefined
        ? L(`放大器太「急」會一直晃，像頂在手上的長桿。選補償電容 Cc，讓相位邊限至少 ${r.pm}°。`, `A too-eager amplifier wobbles like a pole balanced on your hand. Choose the compensation capacitor Cc for at least ${r.pm}° of phase margin.`)
        : L(`又要穩（相位邊限 ≥ ${r.pm}°）又要快（頻寬 ≥ ${fmt(r.ugb, 'Hz')}）。${r.p2 < 50e6 ? '這回合負載變重了。' : ''}`, `Steady (phase margin ≥ ${r.pm}°) and fast (bandwidth ≥ ${fmt(r.ugb, 'Hz')}).${r.p2 < 50e6 ? ' The load is heavier this round.' : ''}`)}>
      <svg viewBox="0 0 360 140" className="ex-svg" role="img" aria-label={tr(L('步階響應', 'Step response'))}>
        <line x1={20} x2={340} y1={Y(1)} y2={Y(1)} className="mg-goal-line" />
        <line x1={20} x2={340} y1={Y(0)} y2={Y(0)} className="bx-axis" />
        {shown && <polyline points={pts} className="mg-curve" />}
        <g transform={`translate(330 ${Y(0)}) rotate(${tilt})`} className="mg-pole">
          <line y1={0} y2={-70} />
          <circle cy={-74} r={5} />
        </g>
        <text x={22} y={Y(1) - 6} className="bx-tick">{tr(L('目標', 'target'))}</text>
      </svg>
      <div className="bx-readout"><span>{tr(L('相位邊限', 'Phase margin'))} <b>{lp.pm.toFixed(0)}°</b></span><span>{tr(L('頻寬', 'Bandwidth'))} <b>{fmt(lp.ugb, 'Hz')}</b></span></div>
      <div className="bx-controls">
        <Pick label={tr(L('補償電容 Cc', 'Compensation Cc'))} values={CC_VALUES} i={ci} set={(i) => { setCi(i); setShown(false); g.clear(); }} unit="F" />
      </div>
      {!g.feedback?.ok && <button className="primary mg-go" onClick={go}>{tr(L('推一下！', 'Give it a push!'))}</button>}
    </GameShell>
  );
}

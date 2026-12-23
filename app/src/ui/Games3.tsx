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
import { Face } from './Toys';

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
  useEffect(() => { if (r.vgs !== undefined) setBi(SEESAW_BIAS.indexOf(r.vgs)); }, [g.round]); // eslint-disable-line react-hooks/exhaustive-deps
  const vgs = SEESAW_BIAS[bi], RD = E_VALUES[ri];
  const a = csAmp(vgs, RD, r.vin);
  const go = () => {
   
    if (a.clip) {
      g.result(false, a.clip === 'low'
        ? L('撞到地板，底部被切平了。RD 小一點。', 'It hit the floor and got flattened. Use a smaller RD.')
        : L('撞到天花板了。RD 大一點，把它放低。', 'It hit the ceiling. A bigger RD brings it down.'));
      return;
    }
    const ok = a.gain >= r.gain;
    g.result(ok, ok
      ? L(`${a.gain.toFixed(1)} 倍，沒撞到東西。`, `${a.gain.toFixed(1)}×, and it didn't hit anything.`)
      : L(`才 ${a.gain.toFixed(1)} 倍，隔壁聽不到。RD 加大。`, `Only ${a.gain.toFixed(1)}×. Nobody next door can hear that. Bigger RD.`));
  };
  // waveforms: input (scaled ×10 for visibility) and output, with the clip limits
  const X = (k: number) => 40 + k * 2.75;
  const Y = (v: number) => 130 - (v / CS_VDD) * 115;
  const wave = (f: (s: number) => number) => Array.from({ length: 101 }, (_, k) => `${X(k)},${Y(f(Math.sin((k / 100) * 4 * Math.PI)))}`).join(' ');
  const out = (s: number) => Math.max(a.ov, Math.min(CS_VDD, a.bias - a.gain * r.vin * s));
  return (
    <GameShell id="seesaw" title={L('翹翹板放大器', 'The seesaw amplifier')} round={g.round} rounds={SEESAW_ROUNDS.length} feedback={g.feedback} won={g.won} onAgain={g.again} onNext={g.next}
      goal={L(`放大 ${r.gain} 倍以上，波形不能被切平${r.vgs === undefined ? '。偏壓也能調' : ''}`, `At least ${r.gain}×, with no flat spots${r.vgs === undefined ? '. You can move the bias too' : ''}`)}>
      <svg viewBox="0 0 360 140" className="ex-svg" role="img" aria-label={tr(L('輸入和輸出波形', 'Input and output waveforms'))}>
        <rect x={0} y={Y(a.ov)} width={360} height={140 - Y(a.ov)} className="mg-bed" /><rect x={0} y={0} width={360} height={Y(CS_VDD)} className="mg-bed" />
        <text x={352} y={Math.min(136, Y(a.ov) + 13)} className="toy-axis" textAnchor="end">{tr(L('地板', 'floor'))}</text><text x={352} y={12} className="toy-axis" textAnchor="end">{tr(L('天花板', 'ceiling'))}</text>
        <polyline points={wave((s) => vgs + r.vin * s)} className="mg-in" />
        <polyline points={wave(out)} className={`mg-curve${a.clip ? ' hit' : ''}`} />
        <Face x={340} y={Math.max(24, Math.min(112, Y(out(0))))} s={0.9} mood={a.clip ? 'dead' : a.gain >= r.gain ? 'happy' : 'ok'} />
        <text x={8} y={Y(vgs) + 16} className="toy-axis">{tr(L('進去', 'in'))}</text><text x={8} y={Math.max(30, Y(a.bias) - 14)} className="toy-axis out">{tr(L('出來', 'out'))}</text>
      </svg>
      <div className="bx-readout"><span>{tr(L('增益', 'Gain'))} <b>{a.gain.toFixed(1)}×</b></span><span>{tr(L('停在', 'Rests at'))} <b>{volts(a.bias)}</b></span></div>
      <div className="bx-controls">
        <Pick label={tr(L('電阻 RD', 'Resistor RD'))} values={E_VALUES} i={ri} set={(i) => { setRi(i); g.clear(); }} unit="Ω" />
        <Pick label={tr(L('偏壓 VGS', 'Bias VGS'))} values={SEESAW_BIAS} i={bi} set={(i) => { setBi(i); g.clear(); }} unit="V" show={volts} locked={r.vgs !== undefined} />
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
    if (tg.starved) { g.result(false, L(`兩隊都沒力，繩子鬆了。平均要 ${DIFF_CM_MIN} V 以上。`, `Both teams are worn out and the rope went slack. The average must be ${DIFF_CM_MIN} V or more.`)); return; }
    const ok = Math.abs(tg.out - r.flag) <= TUG_TOL;
    g.result(ok, ok
      ? L(`停在 ${tg.out.toFixed(2)} V。差 ${(vp - vn).toFixed(2)} V，放大 4 倍。`, `It stopped at ${tg.out.toFixed(2)} V: a ${(vp - vn).toFixed(2)} V difference, times 4.`)
      : tg.out < r.flag
        ? L(`${tg.out.toFixed(2)} V，太左邊。右隊加油。`, `${tg.out.toFixed(2)} V, too far left. Come on, right team.`)
        : L(`${tg.out.toFixed(2)} V，太右邊。左隊加油。`, `${tg.out.toFixed(2)} V, too far right. Come on, left team.`));
  };
  const fx = (v: number) => 180 + (v / DIFF_MAX) * 140;
  return (
    <GameShell id="tug" title={L('拔河', 'Tug of war')} round={g.round} rounds={TUG_ROUNDS.length} feedback={g.feedback} won={g.won} onAgain={g.again} onNext={g.next}
      goal={L(`把旗子拉到 ${r.flag > 0 ? '+' : ''}${r.flag} V`, `Pull the flag to ${r.flag > 0 ? '+' : ''}${r.flag} V`)}>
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
    if (lp.pm < r.pm) { g.result(false, L(`還在晃，邊限只有 ${lp.pm.toFixed(0)}°。Cc 加大，叫它冷靜。`, `Still wobbling: ${lp.pm.toFixed(0)}° of margin. A bigger Cc will calm it down.`)); return; }
    if (r.ugb !== undefined && lp.ugb < r.ugb) { g.result(false, L(`穩了，也睡著了（${fmt(lp.ugb, 'Hz')}）。Cc 小一點。`, `Steady, and half asleep (${fmt(lp.ugb, 'Hz')}). Smaller Cc.`)); return; }
    g.result(true, L(`站穩了。${lp.pm.toFixed(0)}°，${fmt(lp.ugb, 'Hz')}。`, `Rock solid. ${lp.pm.toFixed(0)}°, ${fmt(lp.ugb, 'Hz')}.`));
  };
  const T = 6 / (2 * Math.PI * 10e6);
  const X = (k: number) => 20 + k * 3.2;
  const Y = (v: number) => 120 - v * 60;
  const pts = Array.from({ length: 101 }, (_, k) => `${X(k)},${Y(Math.max(-0.2, Math.min(1.9, stepAt((k / 100) * T, lp.pm, lp.ugb))))}`).join(' ');
  const tilt = shown ? Math.max(-30, Math.min(30, (60 - lp.pm) * 0.6)) : 0;
  return (
    <GameShell id="pole" title={L('平衡桿', 'The balance pole')} round={g.round} rounds={POLE_ROUNDS.length} feedback={g.feedback} won={g.won} onAgain={g.again} onNext={g.next}
      goal={r.ugb === undefined
        ? L(`相位邊限 ${r.pm}° 以上`, `At least ${r.pm}° of phase margin`)
        : L(`邊限 ${r.pm}° 以上，頻寬 ${fmt(r.ugb, 'Hz')} 以上${r.p2 < 50e6 ? '。這次比較重' : ''}`, `At least ${r.pm}° of margin and ${fmt(r.ugb, 'Hz')} of bandwidth${r.p2 < 50e6 ? '. Heavier this time' : ''}`)}>
      <svg viewBox="0 0 360 140" className="ex-svg" role="img" aria-label={tr(L('步階響應', 'Step response'))}>
        <line x1={20} x2={340} y1={Y(1)} y2={Y(1)} className="mg-goal-line" />
        <line x1={20} x2={340} y1={Y(0)} y2={Y(0)} className="bx-axis" />
        <polyline points={pts} className="mg-curve" />
        <g transform={`translate(330 ${Y(0)}) rotate(${tilt})`} className="mg-pole">
          <line y1={0} y2={-70} />
          <circle cy={-78} r={16} className="toy-ball" /><Face x={0} y={-81} s={0.75} mood={lp.pm < 30 ? 'dead' : lp.pm < r.pm ? 'worried' : 'happy'} />
        </g>
        <text x={300} y={Y(1) - 7} textAnchor="end" className="bx-tick">{tr(L('要停在這裡', 'stop here'))}</text>
      </svg>
      <div className="bx-readout"><span>{tr(L('相位邊限', 'Phase margin'))} <b>{lp.pm.toFixed(0)}°</b></span><span>{tr(L('頻寬', 'Bandwidth'))} <b>{fmt(lp.ugb, 'Hz')}</b></span></div>
      <div className="bx-controls">
        <Pick label={tr(L('冷靜劑 Cc', 'Calm-down Cc'))} values={CC_VALUES} i={ci} set={(i) => { setCi(i); setShown(false); g.clear(); }} unit="F" />
      </div>
      {!g.feedback?.ok && <button className="primary mg-go" onClick={go}>{tr(L('推一下！', 'Give it a push!'))}</button>}
    </GameShell>
  );
}

// Mini-games, batch 2: the one-way door (diode), the sluice gate (MOS regions) and the copier (current mirror).
import { useEffect, useState } from 'react';
import {
  COPIER_ROUNDS, COPIER_TOL, DOOR_ROUNDS, DOOR_TOL, DOOR_VOLTS, DIODE_VF, E_VALUES, GATE_ROUNDS, GATE_TOL, GATE_VOLTS, MOS_VTH, WIDTHS,
  diodeI, judge, mirrorOut, mosI,
} from '../game/games';
import { useT, type Localized } from '../i18n';
import { formatEng } from '../schematic/units';
import { GameShell, Pick, useRounds } from './Games';

const L = (zh: string, en: string): Localized => ({ 'zh-TW': zh, en });
const fmt = (v: number, u: string) => formatEng(v, u, 3);

// ---------------------------------------------------------------- one-way door (diode)
export function DoorGame() {
  const { L: tr } = useT();
  const g = useRounds('door', DOOR_ROUNDS.length);
  const r = DOOR_ROUNDS[g.round] ?? DOOR_ROUNDS[0];
  const [forward, setForward] = useState(false);
  const [vi, setVi] = useState(10);
  const [ri, setRi] = useState(6);
  const [tried, setTried] = useState(false);
  useEffect(() => {
    if (r.V !== undefined) setVi(DOOR_VOLTS.findIndex((v) => Math.abs(v - r.V!) < 1e-9));
    if (r.R !== undefined) setRi(E_VALUES.indexOf(r.R));
    setTried(false);
  }, [g.round]); // eslint-disable-line react-hooks/exhaustive-deps
  const V = DOOR_VOLTS[vi], R = E_VALUES[ri], I = diodeI(V, R, forward);
  const open = tried && I > 0;
  const go = () => {
    setTried(true);
    if (!forward) { g.result(false, L('門是反的！二極體只讓電流往箭頭的方向走。按「把門轉過來」。', 'The door is backwards! A diode only lets current flow the way its arrow points. Press "Turn the door round".')); return; }
    if (V <= DIODE_VF) { g.result(false, L(`電壓 ${V.toFixed(1)} V 推不開門：要先超過約 ${DIODE_VF} V 的門檻，電流才流得過去。`, `${V.toFixed(1)} V can't push the door open: it takes about ${DIODE_VF} V before any current gets through.`)); return; }
    const j = judge(I, r.I, DOOR_TOL);
    g.result(j === 'ok', j === 'ok'
      ? L(`門開了，燈泡剛好亮：I = (${V.toFixed(1)} − ${DIODE_VF}) ÷ ${fmt(R, 'Ω')} = ${fmt(I, 'A')}。`, `The door opens and the bulb glows just right: I = (${V.toFixed(1)} − ${DIODE_VF}) ÷ ${fmt(R, 'Ω')} = ${fmt(I, 'A')}.`)
      : j === 'low'
        ? L(`電流太小（${fmt(I, 'A')}）。別忘了門自己會吃掉約 ${DIODE_VF} V，剩下的才落在電阻上。`, `Too little current (${fmt(I, 'A')}). Remember the door itself takes about ${DIODE_VF} V; only the rest falls across the resistor.`)
        : L(`電流太大（${fmt(I, 'A')}），燈泡要燒了！電阻加大一點，或電壓小一點。`, `Too much current (${fmt(I, 'A')}); the bulb will burn out! Use a bigger resistor or less voltage.`));
  };
  const glow = open ? Math.min(1, I / r.I) : 0;
  return (
    <GameShell id="door" title={L('單向門', 'The one-way door')} round={g.round} rounds={DOOR_ROUNDS.length} feedback={g.feedback} won={g.won} onAgain={g.again} onNext={g.next}
      goal={L(`讓燈泡亮，電流剛好 ${fmt(r.I, 'A')}（±10%）。二極體是一扇只往一個方向開的門，而且要先推過約 0.65 V 才打得開。`, `Light the bulb with exactly ${fmt(r.I, 'A')} (±10 %). The diode is a door that only opens one way, and only after a push of about 0.65 V.`)}>
      <svg viewBox="0 0 360 140" className="ex-svg" role="img" aria-label={tr(L('電池、單向門、電阻和燈泡', 'A battery, a one-way door, a resistor and a bulb'))}>
        <rect x={20} y={40} width={40} height={60} rx={6} className="ex-tank" />
        <text x={40} y={75} className="bx-tick" textAnchor="middle">{V.toFixed(1)} V</text>
        <line x1={60} x2={120} y1={70} y2={70} className="mg-gauge" style={{ strokeWidth: 3 }} />
        <g transform="translate(140 70)">
          <rect x={-20} y={-30} width={40} height={60} rx={4} className="mg-door-frame" />
          <g transform={forward ? '' : 'scale(-1 1)'}>
            <path d="M-12 -16 L12 0 L-12 16 Z" className={open ? 'mg-door open' : 'mg-door'} />
            <line x1={12} x2={12} y1={-16} y2={16} className="mg-door-bar" />
          </g>
        </g>
        <line x1={160} x2={200} y1={70} y2={70} className="mg-gauge" style={{ strokeWidth: 3 }} />
        <rect x={200} y={62} width={50} height={16} className="ex-pipe" />
        <text x={225} y={56} className="bx-tick" textAnchor="middle">{fmt(R, 'Ω')}</text>
        <line x1={250} x2={290} y1={70} y2={70} className="mg-gauge" style={{ strokeWidth: 3 }} />
        <circle cx={310} cy={70} r={18} className="mg-bulb" style={{ fillOpacity: 0.15 + 0.85 * glow }} />
        {open && <text x={310} y={110} className="bx-tick" textAnchor="middle">{fmt(I, 'A')}</text>}
      </svg>
      <div className="bx-controls">
        <button onClick={() => { setForward(!forward); setTried(false); g.clear(); }}>{tr(L('把門轉過來', 'Turn the door round'))} ({tr(forward ? L('現在：順向 →', 'now: forward →') : L('現在：反向 ←', 'now: backwards ←'))})</button>
        <Pick label={tr(L('電池電壓', 'Battery'))} values={DOOR_VOLTS} i={vi} set={(i) => { setVi(i); setTried(false); g.clear(); }} unit="V" locked={r.V !== undefined} />
        <Pick label={tr(L('電阻', 'Resistor'))} values={E_VALUES} i={ri} set={(i) => { setRi(i); setTried(false); g.clear(); }} unit="Ω" locked={r.R !== undefined} />
      </div>
      {!g.feedback?.ok && <button className="primary mg-go" onClick={go}>{tr(L('接上電池！', 'Connect the battery!'))}</button>}
    </GameShell>
  );
}

// ---------------------------------------------------------------- sluice gate (MOS regions)
const REGION: Record<'off' | 'triode' | 'sat', Localized> = {
  off: L('關閉', 'off'), triode: L('三極區（像電阻）', 'triode (like a resistor)'), sat: L('飽和區（電流穩定）', 'saturation (steady current)'),
};

export function GateGame() {
  const { L: tr } = useT();
  const g = useRounds('gate', GATE_ROUNDS.length);
  const r = GATE_ROUNDS[g.round] ?? GATE_ROUNDS[0];
  const [gi, setGi] = useState(20);
  const [di, setDi] = useState(20);
  useEffect(() => { if (r.vds !== undefined) setDi(GATE_VOLTS.findIndex((v) => Math.abs(v - r.vds!) < 1e-9)); }, [g.round]); // eslint-disable-line react-hooks/exhaustive-deps
  const vgs = GATE_VOLTS[gi], vds = GATE_VOLTS[di];
  const m = mosI(vgs, vds);
  const ov = Math.max(0, vgs - MOS_VTH);
  const goal = r.kind === 'off'
    ? L(`先學會關水閘：讓電流幾乎為 0。閘極電壓（VGS）要低於門檻 ${MOS_VTH} V。`, `First, shut the sluice: make the current almost 0. The gate voltage (VGS) must be below the ${MOS_VTH} V threshold.`)
    : r.kind === 'sat'
      ? L(`讓水流穩穩的 ${fmt(r.I!, 'A')}（±12%），而且要在「飽和區」：下游落差（VDS）要比閘門開口（VGS − ${MOS_VTH}）還大。`, `Get a steady ${fmt(r.I!, 'A')} (±12 %) in saturation: the drop downstream (VDS) must be at least the gate opening (VGS − ${MOS_VTH}).`)
      : L(`下游被鎖在 VDS = ${r.vds} V，很低。這時電晶體在「三極區」，像一顆電阻。調閘極，讓電流是 ${fmt(r.I!, 'A')}（±12%）。`, `Downstream is stuck at VDS = ${r.vds} V, which is low: the transistor is in triode, acting like a resistor. Set the gate so the current is ${fmt(r.I!, 'A')} (±12 %).`);
  const go = () => {
    if (r.kind === 'off') {
      g.result(m.region === 'off', m.region === 'off'
        ? L(`關好了：VGS = ${vgs.toFixed(2)} V 還沒到門檻，一點水都流不過去。`, `Shut tight: VGS = ${vgs.toFixed(2)} V is below the threshold, so nothing flows.`)
        : L(`還在漏水（${fmt(m.i, 'A')}）。把閘極電壓降到 ${MOS_VTH} V 以下。`, `Still leaking (${fmt(m.i, 'A')}). Bring the gate below ${MOS_VTH} V.`));
      return;
    }
    if (m.region !== r.kind) {
      g.result(false, m.region === 'off'
        ? L('水閘是關著的：閘極電壓要超過門檻。', 'The sluice is shut: the gate has to be above the threshold.')
        : r.kind === 'sat'
          ? L(`現在是三極區：下游落差太小（VDS = ${vds.toFixed(2)} V，比開口 ${ov.toFixed(2)} V 還小）。把 VDS 拉高。`, `This is triode: VDS = ${vds.toFixed(2)} V is below the opening ${ov.toFixed(2)} V. Raise VDS.`)
          : L('現在是飽和區，但這回合要三極區。', 'This is saturation, but this round wants triode.'));
      return;
    }
    const j = judge(m.i, r.I!, GATE_TOL);
    g.result(j === 'ok', j === 'ok'
      ? L(`剛好：${fmt(m.i, 'A')}，在${tr(REGION[m.region])}。`, `Spot on: ${fmt(m.i, 'A')}, in ${tr(REGION[m.region])}.`)
      : j === 'low'
        ? L(`水流太小（${fmt(m.i, 'A')}），閘門再開大一點（VGS 加高）。`, `Too little flow (${fmt(m.i, 'A')}); open the gate a bit more (raise VGS).`)
        : L(`水流太大（${fmt(m.i, 'A')}），閘門關小一點（VGS 降低）。`, `Too much flow (${fmt(m.i, 'A')}); close the gate a little (lower VGS).`));
  };
  // I–VDS curve for the current gate voltage
  const X = (v: number) => 30 + (v / 1.8) * 300;
  const imax = 0.5 * 2e-3 * (1.8 - MOS_VTH) ** 2;
  const Y = (i: number) => 120 - Math.sqrt(i / imax) * 100; // square-root scale so small currents show
  const pts = GATE_VOLTS.map((v) => `${X(v)},${Y(mosI(vgs, v).i)}`).join(' ');
  return (
    <GameShell id="gate" title={L('水閘門', 'The sluice gate')} round={g.round} rounds={GATE_ROUNDS.length} feedback={g.feedback} won={g.won} onAgain={g.again} onNext={g.next} goal={goal}>
      <svg viewBox="0 0 360 140" className="ex-svg" role="img" aria-label={tr(L('電晶體的電流對 VDS 曲線', 'The transistor current versus VDS'))}>
        <line x1={30} x2={330} y1={120} y2={120} className="bx-axis" />
        <line x1={30} x2={30} y1={15} y2={120} className="bx-axis" />
        {ov > 0 && <rect x={30} y={15} width={Math.min(300, X(ov) - 30)} height={105} className="mg-triode" />}
        {ov > 0 && ov < 1.8 && <line x1={X(ov)} x2={X(ov)} y1={15} y2={120} className="mg-target" />}
        <polyline points={pts} className="mg-curve" />
        <circle cx={X(vds)} cy={Y(m.i)} r={5} className="mg-needle" />
        {r.I && <line x1={30} x2={330} y1={Y(r.I)} y2={Y(r.I)} className="mg-goal-line" />}
        <text x={330} y={134} className="bx-tick" textAnchor="end">VDS →</text>
        <text x={34} y={14} className="bx-tick">I</text>
        {ov > 0 && <text x={Math.min(X(ov) - 4, 320)} y={28} className="bx-tick" textAnchor="end">{tr(L('三極區', 'triode'))}</text>}
        {ov > 0 && ov < 1.6 && <text x={X(ov) + 6} y={28} className="bx-tick">{tr(L('飽和區', 'saturation'))}</text>}
      </svg>
      <div className="bx-readout"><span>I = <b>{fmt(m.i, 'A')}</b></span><span>{tr(L('區域', 'Region'))}: <b>{tr(REGION[m.region])}</b></span></div>
      <div className="bx-controls">
        <Pick label={tr(L('閘門開多大（VGS）', 'Gate opening (VGS)'))} values={GATE_VOLTS} i={gi} set={(i) => { setGi(i); g.clear(); }} unit="V" show={(v) => `${v.toFixed(2)} V`} />
        <Pick label={tr(L('下游落差（VDS）', 'Drop downstream (VDS)'))} values={GATE_VOLTS} i={di} set={(i) => { setDi(i); g.clear(); }} unit="V" show={(v) => `${v.toFixed(2)} V`} locked={r.vds !== undefined} />
      </div>
      {!g.feedback?.ok && <button className="primary mg-go" onClick={go}>{tr(L('檢查水流', 'Check the flow'))}</button>}
    </GameShell>
  );
}

// ---------------------------------------------------------------- copier (current mirror)
export function CopierGame() {
  const { L: tr } = useT();
  const g = useRounds('copier', COPIER_ROUNDS.length);
  const r = COPIER_ROUNDS[g.round] ?? COPIER_ROUNDS[0];
  const [wi, setWi] = useState(3);
  const [made, setMade] = useState(false);
  useEffect(() => setMade(false), [g.round]);
  const W2 = WIDTHS[wi], out = mirrorOut(r.iin, r.w1, W2);
  const go = () => {
    setMade(true);
    const j = judge(out, r.want, COPIER_TOL);
    g.result(j === 'ok', j === 'ok'
      ? L(`印好了：${fmt(r.iin, 'A')} × ${W2} ÷ ${r.w1} = ${fmt(out, 'A')}。`, `Copied: ${fmt(r.iin, 'A')} × ${W2} ÷ ${r.w1} = ${fmt(out, 'A')}.`)
      : j === 'low'
        ? L(`印太少了（${fmt(out, 'A')}）。輸出那顆要更寬：寬度比例就是電流比例。`, `Too little (${fmt(out, 'A')}). Make the output transistor wider: the width ratio is the current ratio.`)
        : L(`印太多了（${fmt(out, 'A')}）。輸出那顆要窄一點。`, `Too much (${fmt(out, 'A')}). Make the output transistor narrower.`));
  };
  const bar = (i: number) => Math.min(110, 110 * i / 40e-6);
  return (
    <GameShell id="copier" title={L('電流影印機', 'The current copier')} round={g.round} rounds={COPIER_ROUNDS.length} feedback={g.feedback} won={g.won} onAgain={g.again} onNext={g.next}
      goal={L(`原稿是 ${fmt(r.iin, 'A')}，要印出 ${fmt(r.want, 'A')}（±3%）。左邊那顆寬 ${r.w1} µm，選右邊那顆的寬度。`, `The original is ${fmt(r.iin, 'A')}; print ${fmt(r.want, 'A')} (±3 %). The left transistor is ${r.w1} µm wide; choose the right one's width.`)}>
      <svg viewBox="0 0 360 150" className="ex-svg" role="img" aria-label={tr(L('兩顆電晶體組成的電流鏡', 'A current mirror of two transistors'))}>
        <rect x={60} y={20} width={r.w1 * 10} height={40} className="mg-fet" />
        <text x={60 + r.w1 * 5} y={14} className="bx-tick" textAnchor="middle">W₁ = {r.w1} µm</text>
        <rect x={200} y={20} width={W2 * 10} height={40} className="mg-fet out" />
        <text x={200 + W2 * 5} y={14} className="bx-tick" textAnchor="middle">W₂ = {W2} µm</text>
        <line x1={60 + r.w1 * 10} x2={200} y1={40} y2={40} className="mg-target" />
        <rect x={70} y={140 - bar(r.iin)} width={30} height={bar(r.iin)} className="ex-water" />
        <text x={85} y={136 - bar(r.iin)} className="bx-tick" textAnchor="middle">{fmt(r.iin, 'A')}</text>
        <rect x={210} y={140 - bar(r.want)} width={30} height={bar(r.want)} className="mg-ghost-bar" />
        {made && <rect x={210} y={140 - bar(out)} width={30} height={bar(out)} className="ex-water" />}
        <text x={260} y={140 - bar(r.want) + 4} className="bx-tick">{tr(L('目標', 'goal'))} {fmt(r.want, 'A')}</text>
      </svg>
      <div className="bx-controls">
        <Pick label={tr(L('右邊那顆的寬度 W₂', 'Right transistor width W₂'))} values={WIDTHS} i={wi} set={(i) => { setWi(i); setMade(false); g.clear(); }} unit="" show={(v) => `${v} µm`} />
      </div>
      {!g.feedback?.ok && <button className="primary mg-go" onClick={go}>{tr(L('印！', 'Print!'))}</button>}
    </GameShell>
  );
}

// Mini-games, batch 2: the one-way door (diode), the sluice gate (MOS regions) and the copier (current mirror).
import { useEffect, useState } from 'react';
import {
  COPIER_ROUNDS, COPIER_TOL, DOOR_ROUNDS, DOOR_TOL, DOOR_VOLTS, DIODE_VF, E_VALUES, GATE_ROUNDS, GATE_TOL, GATE_VOLTS, MOS_VTH, WIDTHS,
  diodeI, judge, mirrorOut, mosI,
} from '../game/games';
import { useT, type Localized } from '../i18n';
import { formatEng } from '../schematic/units';
import { GameShell, Pick, useRounds } from './Games';
import { Face } from './Toys';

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
    if (!forward) { g.result(false, L('門裝反了，推到明天也不會開。', 'The door is in backwards. You could push until tomorrow.')); return; }
    if (V <= DIODE_VF) { g.result(false, L(`${V.toFixed(1)} V 推不動，門要 ${DIODE_VF} V 才肯開。`, `${V.toFixed(1)} V won't do it. The door wants ${DIODE_VF} V.`)); return; }
    const j = judge(I, r.I, DOOR_TOL);
    g.result(j === 'ok', j === 'ok'
      ? L(`亮了。門拿走 ${DIODE_VF} V，剩下的 ÷ ${fmt(R, 'Ω')} = ${fmt(I, 'A')}。`, `It's on. The door keeps ${DIODE_VF} V, the rest ÷ ${fmt(R, 'Ω')} = ${fmt(I, 'A')}.`)
      : j === 'low'
        ? L(`${fmt(I, 'A')}，太少。別忘了門自己收了 ${DIODE_VF} V 過路費。`, `${fmt(I, 'A')}, too little. The door charged a ${DIODE_VF} V toll, remember?`)
        : L(`${fmt(I, 'A')}，燈泡快燒了。電阻加大。`, `${fmt(I, 'A')}. The bulb is about to go. Bigger resistor.`));
  };
  const glow = open ? Math.min(1, I / r.I) : 0;
  return (
    <GameShell id="door" title={L('單向門', 'The one-way door')} round={g.round} rounds={DOOR_ROUNDS.length} feedback={g.feedback} won={g.won} onAgain={g.again} onNext={g.next}
      goal={L(`讓燈泡吃到 ${fmt(r.I, 'A')}（±10%）`, `Feed the bulb ${fmt(r.I, 'A')} (±10 %)`)}>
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
  off: L('關閉', 'off'), triode: L('會晃（三極區）', 'wobbly (triode)'), sat: L('很穩（飽和區）', 'steady (saturation)'),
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
    ? L('關緊，一滴都不准漏', 'Shut it. Not one drop.')
    : r.kind === 'sat'
      ? L(`穩穩放出 ${fmt(r.I!, 'A')}（±12%），要在平的那一段`, `A steady ${fmt(r.I!, 'A')} (±12 %), on the flat part`)
      : L(`落差只有 ${r.vds} V，照樣放出 ${fmt(r.I!, 'A')}（±12%）`, `Only ${r.vds} V of drop. Still let out ${fmt(r.I!, 'A')} (±12 %)`);
  const go = () => {
    if (r.kind === 'off') {
      g.result(m.region === 'off', m.region === 'off'
        ? L(`關緊了。${vgs.toFixed(2)} V 還沒到門檻。`, `Shut tight. ${vgs.toFixed(2)} V is under the threshold.`)
        : L(`還在漏，${fmt(m.i, 'A')}。閘極壓到 ${MOS_VTH} V 以下。`, `Still leaking, ${fmt(m.i, 'A')}. Get the gate under ${MOS_VTH} V.`));
      return;
    }
    if (m.region !== r.kind) {
      g.result(false, m.region === 'off'
        ? L('門沒開。閘極再推高一點。', 'It\'s shut. Push the gate higher.')
        : r.kind === 'sat'
          ? L('落差太小，水流會晃。把 VDS 拉高。', 'Too little drop, so the flow isn\'t steady. Raise VDS.')
          : L('流得太穩了，這回合要彎的那一段。', 'Too steady. This round wants the bend.'));
      return;
    }
    const j = judge(m.i, r.I!, GATE_TOL);
    g.result(j === 'ok', j === 'ok'
      ? L(`${fmt(m.i, 'A')}，就是這個。`, `${fmt(m.i, 'A')}. That's the one.`)
      : j === 'low'
        ? L(`${fmt(m.i, 'A')}，太少。閘門開大一點。`, `${fmt(m.i, 'A')}, too little. Open the gate a bit.`)
        : L(`${fmt(m.i, 'A')}，太多。閘門關小一點。`, `${fmt(m.i, 'A')}, too much. Close the gate a bit.`));
  };
  // I–VDS curve for the current gate voltage
  const imax = 0.5 * 2e-3 * (1.8 - MOS_VTH) ** 2;
  const meter = (i: number) => 134 - Math.sqrt(Math.min(1, i / imax)) * 108; // square-root scale so small currents show
  const lift = ov * 34, down = 30 + (vds / 1.8) * 104; // how far the gate is up; the water level behind it
  return (
    <GameShell id="gate" title={L('水閘門', 'The sluice gate')} round={g.round} rounds={GATE_ROUNDS.length} feedback={g.feedback} won={g.won} onAgain={g.again} onNext={g.next} goal={goal}>
      <svg viewBox="0 -42 360 192" className="ex-svg" role="img" aria-label={tr(L('一道水閘，左邊水高，右邊水低', 'A sluice gate with high water on the left and lower water on the right'))}>
        <rect x={0} y={30} width={142} height={110} className="ex-water" />
        <rect x={158} y={down} width={152} height={140 - down} className="ex-water" />
        {ov > 0 && <path d={`M142,${140 - lift} H158 ${m.region === 'sat' ? `C186,${140 - lift} 200,${Math.min(136, down + 6)} 226,${Math.min(138, down + 8)}` : `L230,${Math.min(138, down + 4)}`} L230,140 H142 z`} className="mg-jet" />}
        <rect x={0} y={140} width={310} height={10} className="mg-bed" />
        <g style={{ transform: `translateY(${-lift}px)`, transition: 'transform .15s' }}><rect x={140} y={16} width={20} height={124} rx={2} className="mg-gatepost" /><rect x={128} y={6} width={44} height={34} rx={8} className="toy-body v" /><Face x={150} y={18} s={0.8} mood={m.region === 'off' ? 'asleep' : m.region === 'sat' ? 'happy' : 'ok'} /></g>
        <rect x={330} y={26} width={14} height={108} rx={7} className="toy-slot" /><rect x={330} y={meter(m.i)} width={14} height={134 - meter(m.i)} rx={7} className="mg-needle" />
        {r.I && <path d={`M322,${meter(r.I)} h30`} className="mg-target" />}
      </svg>
      <div className="bx-readout"><span>I = <b>{fmt(m.i, 'A')}</b></span><span>{tr(L('水流', 'Flow'))} <b>{tr(REGION[m.region])}</b></span></div>
      <div className="bx-controls">
        <Pick label={tr(L('閘門 VGS', 'Gate VGS'))} values={GATE_VOLTS} i={gi} set={(i) => { setGi(i); g.clear(); }} unit="V" show={(v) => `${v.toFixed(2)} V`} />
        <Pick label={tr(L('落差 VDS', 'Drop VDS'))} values={GATE_VOLTS} i={di} set={(i) => { setDi(i); g.clear(); }} unit="V" show={(v) => `${v.toFixed(2)} V`} locked={r.vds !== undefined} />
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
      ? L(`${fmt(out, 'A')}，跟原稿一樣清楚。`, `${fmt(out, 'A')}. As sharp as the original.`)
      : j === 'low'
        ? L(`只印出 ${fmt(out, 'A')}。右邊做寬一點。`, `Only ${fmt(out, 'A')}. Make the right one wider.`)
        : L(`印出 ${fmt(out, 'A')}，太多了。右邊做窄一點。`, `${fmt(out, 'A')}, too much. Make the right one narrower.`));
  };
  const sheets = (i: number) => Math.min(18, Math.round(i / 2.5e-6)); // one sheet of paper = 2.5 µA
  const pile = (x: number, n: number, cls: string) => Array.from({ length: n }, (_, k) => <rect key={`${cls}${k}`} x={x} y={136 - k * 6} width={54} height={5} rx={1} className={cls} style={cls === 'mg-sheet new' ? { animationDelay: `${k * 0.05}s` } : undefined} />);
  return (
    <GameShell id="copier" title={L('電流影印機', 'The current copier')} round={g.round} rounds={COPIER_ROUNDS.length} feedback={g.feedback} won={g.won} onAgain={g.again} onNext={g.next}
      goal={L(`原稿 ${fmt(r.iin, 'A')}，要印出 ${fmt(r.want, 'A')}。左邊寬 ${r.w1} µm`, `Original: ${fmt(r.iin, 'A')}. Print ${fmt(r.want, 'A')}. The left one is ${r.w1} µm wide`)}>
      <svg viewBox="0 0 360 150" className="ex-svg" role="img" aria-label={tr(L('一台影印機，左邊是原稿，右邊是印出來的紙', 'A copier with the original on the left and the prints on the right'))}>
        <rect x={0} y={141} width={360} height={9} className="mg-bed" />
        {pile(18, sheets(r.iin), 'mg-sheet')}
        <text x={45} y={128 - sheets(r.iin) * 6} className="toy-axis" textAnchor="middle">{fmt(r.iin, 'A')}</text>
        <rect x={98} y={34} width={132} height={107} rx={12} className="toy-body h" /><Face x={164} y={58} s={1.3} mood={!made ? 'ok' : g.feedback?.ok ? 'happy' : 'worried'} />
        <rect x={112} y={96} width={10 * r.w1 * 0.55} height={26} rx={3} className="toy-floor n" /><rect x={160} y={96} width={10 * W2 * 0.55} height={26} rx={3} className="toy-floor m" />
        <text x={112} y={136} className="mg-w">{r.w1} µm</text><text x={160} y={136} className="mg-w">{W2} µm</text>
        {pile(266, sheets(r.want), 'mg-sheet ghost')}{made && pile(266, sheets(out), 'mg-sheet new')}
        <text x={293} y={128 - Math.max(sheets(r.want), made ? sheets(out) : 0) * 6} className="toy-axis" textAnchor="middle">{fmt(made ? out : r.want, 'A')}</text>
      </svg>
      <div className="bx-controls">
        <Pick label={tr(L('右邊寬度 W₂', 'Right width W₂'))} values={WIDTHS} i={wi} set={(i) => { setWi(i); setMade(false); g.clear(); }} unit="" show={(v) => `${v} µm`} />
      </div>
      {!g.feedback?.ok && <button className="primary mg-go" onClick={go}>{tr(L('印！', 'Print!'))}</button>}
    </GameShell>
  );
}

// Mini-games for the tutorial cards and the boot camp. Each has a goal, a way to win, feedback that says
// which way to go when you miss, and three rounds; winning stores a star (game/games.ts).
import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  CAKE_ROUNDS, CAKE_TOL, CAKE_VIN, C_VALUES, E_VALUES, PLUMBER_ROUNDS, PLUMBER_TOL, TOWER_ROUNDS, TOWER_WINDOW,
  cakeCut, judge, towerFill, useGames,
} from '../game/games';
import { sfx } from '../game/sfx';
import { useT, type Localized } from '../i18n';
import { formatEng } from '../schematic/units';
import { Icon } from './Icon';

const L = (zh: string, en: string): Localized => ({ 'zh-TW': zh, en });
const fmt = (v: number, u: string) => formatEng(v, u, 3);

type Feedback = { ok: boolean; text: Localized } | null;

/** The common frame: goal, round counter, the play area, feedback, and the win screen. */
export function GameShell({ id, title, goal, round, rounds, feedback, won, onAgain, onNext, children }: {
  id: string; title: Localized; goal: Localized; round: number; rounds: number; feedback: Feedback; won: boolean;
  onAgain: () => void; onNext: () => void; children: ReactNode;
}) {
  const { L: tr } = useT();
  const starred = useGames((g) => !!g.won[id]);
  return (
    <div className="mini-game explainer">
      <div className="mg-head">
        <span className="mg-title"><Icon name="trophy" size={15} /> {tr(title)}</span>
        <span className="mg-rounds" aria-label={`${Math.min(round + 1, rounds)} / ${rounds}`}>
          {Array.from({ length: rounds }, (_, k) => <span key={k} className={k < round || won ? 'done' : k === round ? 'now' : ''} />)}
        </span>
        {starred && <span className="mg-star" title={tr(L('已經贏過這個小遊戲', 'You have won this game'))}>★</span>}
      </div>
      {won ? (
        <div className="mg-won" role="status">
          <p className="mg-won-big">★ {tr(L('全部過關！', 'All rounds cleared!'))}</p>
          <button onClick={onAgain}>{tr(L('再玩一次', 'Play again'))}</button>
        </div>
      ) : (
        <>
          <p className="mg-goal"><b>{tr(L('目標', 'Goal'))}</b> {tr(goal)}</p>
          {children}
          {feedback && (
            <div className={`mg-feedback ${feedback.ok ? 'ok' : 'miss'}`} role="status">
              <span>{feedback.ok ? '✓' : '✗'} {tr(feedback.text)}</span>
              {feedback.ok && <button className="primary" onClick={onNext}>{tr(round + 1 >= rounds ? L('完成', 'Finish') : L('下一回合', 'Next round'))} <Icon name="arrowRight" size={14} /></button>}
            </div>
          )}
        </>
      )}
    </div>
  );
}

/** Round bookkeeping shared by the games. */
export function useRounds(id: string, rounds: number) {
  const win = useGames((g) => g.win);
  const [round, setRound] = useState(0);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [won, setWon] = useState(false);
  const result = (ok: boolean, text: Localized) => {
    setFeedback({ ok, text });
    if (ok) sfx.ding(round); else sfx.fail();
  };
  const next = () => {
    setFeedback(null);
    if (round + 1 >= rounds) { setWon(true); win(id); sfx.success(3); } else setRound(round + 1);
  };
  const again = () => { setRound(0); setFeedback(null); setWon(false); };
  return { round, feedback, won, result, next, again, clear: () => setFeedback(null) };
}

export function Pick({ label, values, i, set, unit, locked, show }: { label: string; values: number[]; i: number; set: (i: number) => void; unit: string; locked?: boolean; show?: (v: number) => string }) {
  const text = show ? show(values[i]) : fmt(values[i], unit);
  return (
    <label className={`bx-slider${locked ? ' locked' : ''}`}>
      <span>{label}</span>
      <input type="range" min={0} max={values.length - 1} step={1} value={i} disabled={locked} onChange={(e) => set(Number(e.target.value))} aria-valuetext={text} />
      <b>{text}{locked ? ' 🔒' : ''}</b>
    </label>
  );
}

// ---------------------------------------------------------------- plumber (Ohm's law)
const VOLTS = Array.from({ length: 25 }, (_, i) => i * 0.5);

export function PlumberGame() {
  const { L: tr } = useT();
  const g = useRounds('plumber', PLUMBER_ROUNDS.length);
  const r = PLUMBER_ROUNDS[g.round] ?? PLUMBER_ROUNDS[0];
  const [vi, setVi] = useState(12);
  const [ri, setRi] = useState(6);
  const [flowing, setFlowing] = useState(false);
  useEffect(() => {
    if (r.fixV !== undefined) setVi(VOLTS.indexOf(r.fixV));
    if (r.fixR !== undefined) setRi(E_VALUES.indexOf(r.fixR));
    setFlowing(false);
  }, [g.round]); // eslint-disable-line react-hooks/exhaustive-deps
  const V = VOLTS[vi], R = E_VALUES[ri], I = V / R;
  const pipe = 3 + (1 - ri / (E_VALUES.length - 1)) * 16;
  const level = 8 + (V / 12) * 92;
  const go = () => {
    setFlowing(true);
    const j = judge(I, r.I, PLUMBER_TOL);
    g.result(j === 'ok', j === 'ok'
      ? L(`剛剛好。${fmt(I, 'A')}。`, `Just right. ${fmt(I, 'A')}.`)
      : j === 'low'
        ? L(`${fmt(I, 'A')}，推不動。水塔加高，或水管加粗。`, `${fmt(I, 'A')}. It won't budge. Raise the tower or widen the pipe.`)
        : L(`${fmt(I, 'A')}，水車要飛走了。水塔降低，或水管變細。`, `${fmt(I, 'A')}. The wheel is about to fly off. Lower the tower or narrow the pipe.`));
  };
  // speed gauge: log scale, 0.1 mA .. 100 mA
  const gx = (i: number) => 20 + Math.max(0, Math.min(1, (Math.log10(i) + 4) / 3)) * 320;
  const spin = flowing && I > 0 ? Math.max(0.15, Math.min(4, 0.006 / I)) : 0;
  return (
    <GameShell id="plumber" title={L('水管工', 'The plumber')} round={g.round} rounds={PLUMBER_ROUNDS.length} feedback={g.feedback} won={g.won} onAgain={g.again} onNext={g.next}
      goal={L(`流量 ${fmt(r.I, 'A')}（±10%）`, `A flow of ${fmt(r.I, 'A')} (±10 %)`)}>
      <svg viewBox="0 0 360 170" className="ex-svg" role="img" aria-label={tr(L('水塔、水管和水車', 'A water tower, a pipe and a water wheel'))}>
        <rect x={20} y={14} width={60} height={104} className="ex-tank" />
        <rect x={21} y={118 - level} width={58} height={level - 1} className="ex-water" />
        <text x={50} y={10} className="bx-tick" textAnchor="middle">{fmt(V, 'V')}</text>
        <rect x={80} y={112 - pipe} width={210} height={pipe} className="ex-pipe" />
        {flowing && I > 0 && <line x1={82} x2={288} y1={112 - pipe / 2} y2={112 - pipe / 2} className="ex-flow" style={{ animationDuration: `${Math.max(0.2, Math.min(3, 0.004 / I))}s`, strokeWidth: Math.max(2, pipe - 3) }} />}
        <text x={185} y={100 - pipe} className="bx-tick" textAnchor="middle">R = {fmt(R, 'Ω')}</text>
        <g transform="translate(316 100)">
          <g className={spin ? 'mg-wheel spin' : 'mg-wheel'} style={spin ? { animationDuration: `${spin}s` } : undefined}>
            <circle r={20} className="ex-tank" />
            {[0, 45, 90, 135].map((a) => <line key={a} x1={-20} x2={20} transform={`rotate(${a})`} className="ex-tank" />)}
          </g>
        </g>
        <line x1={20} x2={340} y1={150} y2={150} className="mg-gauge" />
        <rect x={gx(r.I * (1 - PLUMBER_TOL))} width={Math.max(4, gx(r.I * (1 + PLUMBER_TOL)) - gx(r.I * (1 - PLUMBER_TOL)))} y={143} height={14} className="mg-zone" />
        {flowing && <circle cx={gx(I)} cy={150} r={5} className="mg-needle" />}
        <text x={20} y={166} className="bx-tick">0.1 mA</text><text x={340} y={166} className="bx-tick" textAnchor="end">100 mA</text>
      </svg>
      <div className="bx-controls">
        <Pick label={tr(L('水塔高度，也就是電壓', 'Tower height, the voltage'))} values={VOLTS} i={vi} set={(i) => { setVi(i); setFlowing(false); g.clear(); }} unit="V" locked={r.fixV !== undefined} />
        <Pick label={tr(L('水管多細，也就是電阻', 'How thin the pipe is, the resistance'))} values={E_VALUES} i={ri} set={(i) => { setRi(i); setFlowing(false); g.clear(); }} unit="Ω" locked={r.fixR !== undefined} />
      </div>
      {!g.feedback?.ok && <button className="primary mg-go" onClick={go}>{tr(L('放水！', 'Open the valve!'))}</button>}
    </GameShell>
  );
}

// ---------------------------------------------------------------- cake (voltage divider)
export function CakeGame() {
  const { L: tr } = useT();
  const g = useRounds('cake', CAKE_ROUNDS.length);
  const want = CAKE_ROUNDS[g.round] ?? CAKE_ROUNDS[0];
  const [i1, setI1] = useState(6);
  const [i2, setI2] = useState(3);
  const [cut, setCut] = useState(false);
  useEffect(() => setCut(false), [g.round]);
  const R1 = E_VALUES[i1], R2 = E_VALUES[i2], out = cakeCut(R1, R2);
  const H = 130, top = 15;
  const y = (v: number) => top + H * (1 - v / CAKE_VIN);
  const go = () => {
    setCut(true);
    const j = judge(out, want, CAKE_TOL);
    g.result(j === 'ok', j === 'ok'
      ? L(`${out.toFixed(2)} V。漂亮的一刀。`, `${out.toFixed(2)} V. A beautiful cut.`)
      : j === 'low'
        ? L(`${out.toFixed(2)} V，太低。下面那塊加大。`, `${out.toFixed(2)} V, too low. Make the bottom piece bigger.`)
        : L(`${out.toFixed(2)} V，太高。上面那塊加大。`, `${out.toFixed(2)} V, too high. Make the top piece bigger.`));
  };
  return (
    <GameShell id="cake" title={L('分蛋糕', 'Cut the cake')} round={g.round} rounds={CAKE_ROUNDS.length} feedback={g.feedback} won={g.won} onAgain={g.again} onNext={g.next}
      goal={L(`3 V 的蛋糕，切出 ${want} V（±3%）`, `Cut ${want} V from a 3 V cake (±3 %)`)}>
      <svg viewBox="0 0 360 160" className="ex-svg" role="img" aria-label={tr(L('被兩顆電阻切開的蛋糕', 'A cake cut by two resistors'))}>
        <rect x={60} y={top} width={120} height={y(out) - top} className="mg-cake-top" />
        <rect x={60} y={y(out)} width={120} height={top + H - y(out)} className="mg-cake-bottom" />
        <line x1={50} x2={190} y1={y(want)} y2={y(want)} className="mg-target" />
        <text x={196} y={y(want) + 4} className="bx-tick">{tr(L('目標', 'target'))} {want} V</text>
        {cut && <line x1={40} x2={200} y1={y(out)} y2={y(out)} className="mg-knife" />}
        <text x={120} y={(top + y(out)) / 2 + 4} className="mg-cake-label" textAnchor="middle">R₁ {fmt(R1, 'Ω')}</text>
        <text x={120} y={(y(out) + top + H) / 2 + 4} className="mg-cake-label" textAnchor="middle">R₂ {fmt(R2, 'Ω')}</text>
        <text x={54} y={top + 4} className="bx-tick" textAnchor="end">3 V</text>
        <text x={54} y={top + H} className="bx-tick" textAnchor="end">0 V</text>
        {cut && <text x={196} y={y(out) + 18} className="bx-tick">out = {out.toFixed(2)} V</text>}
      </svg>
      <div className="bx-controls">
        <Pick label={tr(L('上面那塊 R₁', 'Top piece R₁'))} values={E_VALUES} i={i1} set={(i) => { setI1(i); setCut(false); g.clear(); }} unit="Ω" />
        <Pick label={tr(L('下面那塊 R₂', 'Bottom piece R₂'))} values={E_VALUES} i={i2} set={(i) => { setI2(i); setCut(false); g.clear(); }} unit="Ω" />
      </div>
      {!g.feedback?.ok && <button className="primary mg-go" onClick={go}>{tr(L('切！', 'Cut!'))}</button>}
    </GameShell>
  );
}

// ---------------------------------------------------------------- water tower (RC time constant)
export function TowerGame() {
  const { L: tr } = useT();
  const g = useRounds('tower', TOWER_ROUNDS.length);
  const T = TOWER_ROUNDS[g.round] ?? TOWER_ROUNDS[0];
  const [ri, setRi] = useState(10);
  const [ci, setCi] = useState(3);
  const [t, setT] = useState<number | null>(null); // simulated time while filling
  const raf = useRef(0);
  useEffect(() => { setT(null); cancelAnimationFrame(raf.current); }, [g.round]);
  useEffect(() => () => cancelAnimationFrame(raf.current), []);
  const R = E_VALUES[ri], C = C_VALUES[ci];
  const fill = t === null ? 0 : towerFill(t, R, C);
  const finish = () => {
    const f = towerFill(T, R, C);
    const ok = f >= TOWER_WINDOW[0] && f <= TOWER_WINDOW[1];
    const pct = Math.round(f * 100);
    g.result(ok, ok
      ? L(`${pct}%！R × C = ${fmt(R * C, 's')}，就是鈴響的時間。`, `${pct} %! R × C = ${fmt(R * C, 's')}, the moment the bell rang.`)
      : f < TOWER_WINDOW[0]
        ? L(`才 ${pct}%，太慢。水龍頭開大，或水塔換小。`, `Only ${pct} %. Too slow. Open the tap or use a smaller tank.`)
        : L(`${pct}%，太快。水龍頭關小，或水塔換大。`, `${pct} %. Too fast. Close the tap a bit or use a bigger tank.`));
  };
  const go = () => {
    g.clear();
    cancelAnimationFrame(raf.current);
    let reduce = false;
    try { reduce = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { /* ignore */ }
    if (reduce) { setT(T); finish(); return; }
    const t0 = performance.now(), DUR = 2400; // the bell rings 2.4 s after opening the tap
    const step = (now: number) => {
      const k = Math.min(1, (now - t0) / DUR);
      setT(k * T);
      if (k < 1) raf.current = requestAnimationFrame(step); else finish();
    };
    raf.current = requestAnimationFrame(step);
  };
  const running = t !== null && t < T && !g.feedback;
  const lvl = 100 * fill;
  return (
    <GameShell id="tower" title={L('裝水塔', 'Fill the tower')} round={g.round} rounds={TOWER_ROUNDS.length} feedback={g.feedback} won={g.won} onAgain={g.again} onNext={g.next}
      goal={L(`${fmt(T, 's')} 時鈴響，水位要停在綠色區`, `Bell at ${fmt(T, 's')}: the water must be in the green`)}>
      <svg viewBox="0 0 360 150" className="ex-svg" role="img" aria-label={tr(L('水龍頭和正在裝水的水塔', 'A tap filling a water tower'))}>
        <rect x={40} y={20} width={24} height={10} className="ex-pipe" />
        <rect x={60} y={24} width={Math.max(2, 14 - ri * 0.6)} height={running ? 26 : 0} className="ex-water" />
        <rect x={50} y={50} width={90} height={90} className="ex-tank" />
        <rect x={50} y={50 + 90 * (1 - TOWER_WINDOW[1])} width={90} height={90 * (TOWER_WINDOW[1] - TOWER_WINDOW[0])} className="mg-zone" />
        <rect x={51} y={140 - 0.9 * lvl} width={88} height={0.9 * lvl} className="ex-water" />
        <text x={150} y={140 - 0.9 * lvl + 4} className="bx-tick">{Math.round(lvl)}%</text>
        <g transform="translate(260 70)">
          <text className={`mg-bell${t !== null && t >= T ? ' ring' : ''}`} textAnchor="middle" fontSize={34}>🔔</text>
          <text y={26} className="bx-tick" textAnchor="middle">{fmt(t ?? 0, 's')} / {fmt(T, 's')}</text>
        </g>
      </svg>
      <div className="bx-readout"><span>R × C = <b>{fmt(R * C, 's')}</b></span></div>
      <div className="bx-controls">
        <Pick label={tr(L('水龍頭多緊 R', 'How tight the tap is, R'))} values={E_VALUES} i={ri} set={(i) => { setRi(i); setT(null); g.clear(); }} unit="Ω" />
        <Pick label={tr(L('水塔多大 C', 'Tank size C'))} values={C_VALUES} i={ci} set={(i) => { setCi(i); setT(null); g.clear(); }} unit="F" />
      </div>
      {!g.feedback?.ok && <button className="primary mg-go" disabled={running} onClick={go}>{tr(L('打開水龍頭！', 'Open the tap!'))}</button>}
    </GameShell>
  );
}

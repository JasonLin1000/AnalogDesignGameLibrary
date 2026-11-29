// Mini-games, batch 4: hot and cold (bandgap), the parking lot (DRC spacing), the symmetry puzzle
// (common centroid) and the power line (IR drop and wire delay).
import { useEffect, useState } from 'react';
import {
  BG_VEB, BG_VEB_SLOPE, BLOCK, LINE_ROUNDS, PARK_ROUNDS, R2_VALUES, SYM_ROUNDS, THERMO_ROUNDS, THERMO_TOL, WIRE_LAYERS, WIRE_WIDTHS,
  bgSlope, bgVref, parkViolations, ptatSlope, symMismatch, wireDelay, wireR, type Block,
} from '../game/games';
import { useT, type Localized } from '../i18n';
import { formatEng } from '../schematic/units';
import { GameShell, Pick, useRounds } from './Games';

const L = (zh: string, en: string): Localized => ({ 'zh-TW': zh, en });
const fmt = (v: number, u: string) => formatEng(v, u, 3);

// ---------------------------------------------------------------- hot and cold (bandgap)
export function ThermoGame() {
  const { L: tr } = useT();
  const g = useRounds('thermo', THERMO_ROUNDS.length);
  const r = THERMO_ROUNDS[g.round] ?? THERMO_ROUNDS[0];
  const [ki, setKi] = useState(10);
  const [shown, setShown] = useState(false);
  useEffect(() => setShown(false), [g.round]);
  const R2 = R2_VALUES[ki], K = R2 / r.r1;
  const slope = bgSlope(K, r.n);
  const go = () => {
    setShown(true);
    const ok = Math.abs(slope) <= THERMO_TOL;
    const mv = (slope * 1e3).toFixed(2);
    g.result(ok, ok
      ? L(`幾乎是平的（每 °C 只變 ${mv} mV）！Vref ≈ ${bgVref(27, K, r.n).toFixed(3)} V，不怕冷也不怕熱。`, `Nearly flat (only ${mv} mV per °C)! Vref ≈ ${bgVref(27, K, r.n).toFixed(3)} V, unbothered by heat or cold.`)
      : slope < 0
        ? L(`越熱越低（每 °C ${mv} mV）：往上的紅線不夠力。R2 加大，讓 K 變大。`, `It still falls with heat (${mv} mV per °C): the rising red line is too weak. A bigger R2 makes K bigger.`)
        : L(`越熱越高（每 °C +${mv} mV）：紅線太強了。R2 小一點。`, `It now rises with heat (+${mv} mV per °C): the red line is too strong. Use a smaller R2.`));
  };
  const temps = Array.from({ length: 34 }, (_, i) => -40 + i * 5);
  const X = (t: number) => 30 + ((t + 40) / 165) * 300;
  const Y = (v: number) => 125 - ((v - 0.3) / 1.2) * 110;
  const line = (f: (t: number) => number) => temps.map((t) => `${X(t)},${Y(f(t))}`).join(' ');
  return (
    <GameShell id="thermo" title={L('冷熱抵消', 'Hot and cold')} round={g.round} rounds={THERMO_ROUNDS.length} feedback={g.feedback} won={g.won} onAgain={g.again} onNext={g.next}
      goal={L(`藍線（VEB）越熱越低，紅線（K × ΔVEB）越熱越高。選 R2，讓 K = R2 ÷ R1 剛好讓兩條加起來變成一條平線（每 °C 變化 ≤ 0.1 mV）。R1 = ${fmt(r.r1, 'Ω')}，兩顆電晶體面積比 ${r.n} : 1。`, `Blue (VEB) falls with heat and red (K × ΔVEB) rises. Pick R2 so K = R2 ÷ R1 makes their sum a flat line (≤ 0.1 mV per °C). R1 = ${fmt(r.r1, 'Ω')}, area ratio ${r.n} : 1.`)}>
      <svg viewBox="0 0 360 140" className="ex-svg" role="img" aria-label={tr(L('電壓對溫度', 'Voltage versus temperature'))}>
        <line x1={30} x2={330} y1={125} y2={125} className="bx-axis" />
        <polyline points={line((t) => BG_VEB + BG_VEB_SLOPE * (t - 27))} className="mg-in" style={{ stroke: 'var(--v-neg)' }} />
        <polyline points={line((t) => K * ptatSlope(r.n) * (t + 273.15))} className="mg-in" style={{ stroke: 'var(--v-pos)' }} />
        {shown && <polyline points={line((t) => bgVref(t, K, r.n))} className="mg-curve" />}
        <text x={30} y={138} className="bx-tick">−40 °C</text><text x={330} y={138} className="bx-tick" textAnchor="end">125 °C</text>
        <text x={34} y={Y(BG_VEB + BG_VEB_SLOPE * -67) - 4} className="bx-tick" style={{ fill: 'var(--v-neg)' }}>VEB</text>
        <text x={326} y={Y(K * ptatSlope(r.n) * 398) - 4} className="bx-tick" textAnchor="end" style={{ fill: 'var(--v-pos)' }}>K × ΔVEB</text>
      </svg>
      <div className="bx-readout"><span>K = R2 ÷ R1 = <b>{K.toFixed(2)}</b></span></div>
      <div className="bx-controls">
        <Pick label="R2" values={R2_VALUES} i={ki} set={(i) => { setKi(i); setShown(false); g.clear(); }} unit="Ω" />
      </div>
      {!g.feedback?.ok && <button className="primary mg-go" onClick={go}>{tr(L('加起來！', 'Add them up!'))}</button>}
    </GameShell>
  );
}

// ---------------------------------------------------------------- parking lot (DRC spacing)
export function ParkingGame() {
  const { L: tr } = useT();
  const g = useRounds('parking', PARK_ROUNDS.length);
  const r = PARK_ROUNDS[g.round] ?? PARK_ROUNDS[0];
  const [blocks, setBlocks] = useState<Block[]>([]);
  useEffect(() => setBlocks([]), [g.round]);
  const bad = parkViolations(blocks, r.space);
  const badSet = new Set(bad.flat());
  const C = Math.min(26, Math.floor(320 / r.w));
  const click = (x: number, y: number) => {
    g.clear();
    const hit = blocks.findIndex((b) => x >= b.x && x < b.x + BLOCK && y >= b.y && y < b.y + BLOCK);
    if (hit >= 0) { setBlocks(blocks.filter((_, i) => i !== hit)); return; }
    const bx = Math.min(x, r.w - BLOCK), by = Math.min(y, r.h - BLOCK);
    setBlocks([...blocks, { x: bx, y: by }]);
  };
  const go = () => {
    if (bad.length) { g.result(false, L(`有 ${bad.length} 對太靠近了（紅框）：任兩塊之間至少要空 ${r.space} 格。這就是 DRC 的「最小間距」規則。`, `${bad.length} pair(s) are too close (red): any two need at least ${r.space} empty cell(s) between them. That is DRC's minimum-spacing rule.`)); return; }
    if (blocks.length < r.count) { g.result(false, L(`只停了 ${blocks.length} 台，還要 ${r.count - blocks.length} 台。排得更緊密一點：從角落開始，一台緊接一台。`, `Only ${blocks.length} parked; ${r.count - blocks.length} to go. Pack them tighter: start in a corner and line them up.`)); return; }
    g.result(true, L(`停好了 ${blocks.length} 台，DRC 全部通過！晶片面積很貴，排得緊又不違規就是好佈局。`, `${blocks.length} parked and DRC clean! Chip area is expensive: tight but legal is good layout.`));
  };
  return (
    <GameShell id="parking" title={L('停車場', 'The parking lot')} round={g.round} rounds={PARK_ROUNDS.length} feedback={g.feedback} won={g.won} onAgain={g.again} onNext={g.next}
      goal={L(`在 ${r.w} × ${r.h} 的格子裡停 ${r.count} 台 2 × 2 的車（金屬方塊），任兩台之間至少空 ${r.space} 格。點格子放車，點車子移走。`, `Park ${r.count} cars of 2 × 2 (metal blocks) in a ${r.w} × ${r.h} grid, with at least ${r.space} empty cell(s) between any two. Click a cell to park, click a car to remove it.`)}>
      <svg viewBox={`0 0 ${r.w * C + 2} ${r.h * C + 2}`} className="ex-svg mg-grid" role="grid" aria-label={tr(L('停車格', 'Parking grid'))} style={{ maxWidth: r.w * C + 2 }}>
        {Array.from({ length: r.w * r.h }, (_, i) => {
          const x = i % r.w, y = Math.floor(i / r.w);
          return <rect key={i} x={1 + x * C} y={1 + y * C} width={C} height={C} className="mg-cell" onClick={() => click(x, y)} />;
        })}
        {blocks.map((b, i) => (
          <rect key={`b${i}`} x={1 + b.x * C + 2} y={1 + b.y * C + 2} width={BLOCK * C - 4} height={BLOCK * C - 4} rx={4}
            className={badSet.has(i) ? 'mg-block bad' : 'mg-block'} onClick={() => click(b.x, b.y)} />
        ))}
      </svg>
      <div className="bx-readout"><span>{tr(L('已停', 'Parked'))} <b>{blocks.length} / {r.count}</b></span><span>{tr(L('違規', 'Violations'))} <b>{bad.length}</b></span></div>
      {!g.feedback?.ok && <button className="primary mg-go" onClick={go}>{tr(L('執行 DRC', 'Run DRC'))}</button>}
    </GameShell>
  );
}

// ---------------------------------------------------------------- symmetry puzzle (common centroid)
export function SymmetryGame() {
  const { L: tr } = useT();
  const g = useRounds('symmetry', SYM_ROUNDS.length);
  const r = SYM_ROUNDS[g.round] ?? SYM_ROUNDS[0];
  const n = r.cols * r.rows;
  const [cells, setCells] = useState<('A' | 'B' | null)[]>(() => Array(n).fill(null));
  useEffect(() => setCells(Array(r.cols * r.rows).fill(null)), [g.round]); // eslint-disable-line react-hooks/exhaustive-deps
  const flip = (i: number) => { g.clear(); setCells(cells.map((c, k) => (k === i ? (c === null ? 'A' : c === 'A' ? 'B' : null) : c))); };
  const d = symMismatch(cells, r.cols, r.gx, r.gy);
  const go = () => {
    if (d === null) { g.result(false, L(`每一格都要填，而且 A 和 B 要一樣多（各 ${n / 2} 格）。`, `Fill every cell, with as many A as B (${n / 2} each).`)); return; }
    const ok = Math.abs(d) < 1e-9;
    g.result(ok, ok
      ? L('A 和 B 的「重心」完全重疊，梯度的影響互相抵消了！這就是共質心排列。', 'A\'s and B\'s centres coincide, so the gradient cancels! That is a common-centroid layout.')
      : L(`還差一點：A 比 B 偏了 ${Math.abs(d).toFixed(2)} 格。試著讓兩邊對稱，例如外面放 A、裡面放 B。`, `Not quite: A is ${Math.abs(d).toFixed(2)} cell(s) off from B. Try making it symmetric, e.g. A outside and B inside.`));
  };
  const S = Math.min(70, Math.floor(320 / r.cols));
  return (
    <GameShell id="symmetry" title={L('對稱拼圖', 'The symmetry puzzle')} round={g.round} rounds={SYM_ROUNDS.length} feedback={g.feedback} won={g.won} onAgain={g.again} onNext={g.next}
      goal={r.gy
        ? L('這次晶片從左上到右下都在變（斜的梯度）。把 2 × 2 的格子填成 A、B 各兩格，讓兩者重心重疊。', 'This time the chip varies diagonally. Fill the 2 × 2 grid with two A and two B so their centres coincide.')
        : L(`晶片從左到右慢慢變（箭頭方向）。把 ${n} 格填成 A、B 各半，讓 A 和 B 的「平均位置」一樣。點格子切換 A → B → 空。`, `The chip drifts from left to right (the arrow). Fill the ${n} cells half A, half B so their average positions match. Click a cell to cycle A → B → empty.`)}>
      <svg viewBox={`0 0 ${r.cols * S + 2} ${r.rows * S + 26}`} className="ex-svg mg-grid" style={{ maxWidth: r.cols * S + 2 }} role="grid" aria-label={tr(L('A、B 排列格', 'A and B arrangement'))}>
        <defs><linearGradient id="symgrad" x1="0" y1="0" x2={r.gx ? 1 : 0} y2={r.gy ? 1 : 0}><stop offset="0%" stopColor="var(--v-neg)" stopOpacity=".18" /><stop offset="100%" stopColor="var(--v-pos)" stopOpacity=".25" /></linearGradient></defs>
        <rect x={1} y={1} width={r.cols * S} height={r.rows * S} fill="url(#symgrad)" />
        {cells.map((c, i) => {
          const x = 1 + (i % r.cols) * S, y = 1 + Math.floor(i / r.cols) * S;
          return (
            <g key={i} onClick={() => flip(i)} className="mg-symcell">
              <rect x={x + 3} y={y + 3} width={S - 6} height={S - 6} rx={6} className={c ? `mg-sym ${c}` : 'mg-sym'} />
              <text x={x + S / 2} y={y + S / 2 + 7} textAnchor="middle" className="mg-sym-label">{c ?? ''}</text>
            </g>
          );
        })}
        <text x={r.cols * S} y={r.rows * S + 20} className="bx-tick" textAnchor="end">{tr(L('梯度', 'gradient'))} {r.gy ? '↘' : '→'}</text>
      </svg>
      <div className="bx-readout"><span>{tr(L('A 與 B 的偏差', 'A − B offset'))} <b>{d === null ? '—' : `${d.toFixed(2)}`}</b></span></div>
      {!g.feedback?.ok && <button className="primary mg-go" onClick={go}>{tr(L('檢查對稱', 'Check the symmetry'))}</button>}
    </GameShell>
  );
}

// ---------------------------------------------------------------- power line (IR drop and delay)
export function LineGame() {
  const { L: tr } = useT();
  const g = useRounds('line', LINE_ROUNDS.length);
  const r = LINE_ROUNDS[g.round] ?? LINE_ROUNDS[0];
  const [layer, setLayer] = useState<keyof typeof WIRE_LAYERS>('li1');
  const [wi, setWi] = useState(2);
  useEffect(() => { if (r.layer) setLayer(r.layer); }, [g.round]); // eslint-disable-line react-hooks/exhaustive-deps
  const W = WIRE_WIDTHS[wi];
  const R = wireR(layer, r.len, W);
  const value = r.kind === 'drop' ? R * r.i! : wireDelay(layer, r.len, W);
  const go = () => {
    const ok = value <= r.max;
    if (r.kind === 'drop') {
      g.result(ok, ok
        ? L(`遠端只掉了 ${fmt(value, 'V')}，燈泡很亮！`, `Only ${fmt(value, 'V')} lost on the way: the bulb is bright!`)
        : L(`掉了 ${fmt(value, 'V')}，太多了（上限 ${fmt(r.max, 'V')}）。${layer === 'li1' ? 'li1 的電阻很大，長距離要用金屬層。' : '線再畫寬一點，電阻就會變小。'}`, `${fmt(value, 'V')} lost: too much (limit ${fmt(r.max, 'V')}). ${layer === 'li1' ? 'li1 is very resistive; long runs need metal.' : 'Draw the line wider to lower its resistance.'}`));
    } else {
      g.result(ok, ok
        ? L(`延遲 ${fmt(value, 's')}，夠快了！金屬的電阻已經很小，這時候拖慢訊號的是導線電容，所以細一點反而快。`, `${fmt(value, 's')} of delay: fast enough! Metal resistance is already tiny, so wire capacitance is what slows the signal, and narrower is faster.`)
        : L(`延遲 ${fmt(value, 's')}，太慢（上限 ${fmt(r.max, 's')}）。${layer === 'li1' ? '先換成金屬層。' : '線越寬電容越大：試試畫細一點。'}`, `${fmt(value, 's')}: too slow (limit ${fmt(r.max, 's')}). ${layer === 'li1' ? 'Switch to metal first.' : 'Wider lines carry more capacitance: try a narrower one.'}`));
    }
  };
  const thick = 4 + Math.log2(W / 0.14) * 3;
  const frac = r.kind === 'drop' ? Math.min(1, value / (r.max * 3)) : 0;
  return (
    <GameShell id="line" title={L('送電線路', 'The power line')} round={g.round} rounds={LINE_ROUNDS.length} feedback={g.feedback} won={g.won} onAgain={g.again} onNext={g.next}
      goal={r.kind === 'drop'
        ? L(`用一條 ${r.len} µm 長的線送 ${fmt(r.i!, 'A')} 到遠處的電晶體，線上掉的電壓（IR drop）要 ≤ ${fmt(r.max, 'V')}。`, `Carry ${fmt(r.i!, 'A')} down a ${r.len} µm wire to a far transistor, losing at most ${fmt(r.max, 'V')} on the way (IR drop).`)
        : L(`這次送的是訊號：${r.len} µm 長的線，延遲要 ≤ ${fmt(r.max, 's')}。選圖層和線寬。`, `This time it carries a signal: a ${r.len} µm wire with at most ${fmt(r.max, 's')} of delay. Choose the layer and width.`)}>
      <svg viewBox="0 0 360 90" className="ex-svg" role="img" aria-label={tr(L('一條長導線', 'A long wire'))}>
        <defs><linearGradient id="dropgrad" x1="0" x2="1"><stop offset="0%" stopColor="var(--v-pos)" /><stop offset="100%" stopColor="var(--v-pos)" stopOpacity={1 - frac} /></linearGradient></defs>
        <rect x={20} y={45 - thick / 2} width={290} height={thick} rx={2} fill={r.kind === 'drop' ? 'url(#dropgrad)' : 'var(--v-neg)'} className={`mg-wire ${layer}`} />
        <text x={20} y={20} className="bx-tick">{layer} · W = {W} µm · R = {fmt(R, 'Ω')}</text>
        <circle cx={330} cy={45} r={14} className="mg-bulb" style={{ fillOpacity: r.kind === 'drop' ? Math.max(0.15, 1 - frac) : 0.6 }} />
        <text x={180} y={82} className="bx-tick" textAnchor="middle">{r.kind === 'drop' ? `IR drop = ${fmt(value, 'V')}` : `${tr(L('延遲', 'delay'))} = ${fmt(value, 's')}`}</text>
      </svg>
      <div className="bx-controls">
        <div className="mg-seg" role="radiogroup" aria-label={tr(L('圖層', 'Layer'))}>
          {(['li1', 'met1'] as const).map((ly) => (
            <button key={ly} role="radio" aria-checked={layer === ly} className={layer === ly ? 'active' : ''} disabled={!!r.layer && r.layer !== ly}
              onClick={() => { setLayer(ly); g.clear(); }}>{ly} ({WIRE_LAYERS[ly]} Ω/□)</button>
          ))}
        </div>
        <Pick label={tr(L('線寬', 'Width'))} values={WIRE_WIDTHS} i={wi} set={(i) => { setWi(i); g.clear(); }} unit="" show={(v) => `${v} µm`} />
      </div>
      {!g.feedback?.ok && <button className="primary mg-go" onClick={go}>{tr(L('送出去！', 'Send it!'))}</button>}
    </GameShell>
  );
}

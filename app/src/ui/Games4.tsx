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
      ? L(`平了。Vref ≈ ${bgVref(27, K, r.n).toFixed(3)} V，冷熱都不理。`, `Flat. Vref ≈ ${bgVref(27, K, r.n).toFixed(3)} V, hot or cold.`)
      : slope < 0
        ? L(`還是越熱越低（${mv} mV/°C）。R2 加大。`, `Still sinking with heat (${mv} mV/°C). Bigger R2.`)
        : L(`變成越熱越高（+${mv} mV/°C）。R2 小一點。`, `Now it climbs with heat (+${mv} mV/°C). Smaller R2.`));
  };
  const temps = Array.from({ length: 34 }, (_, i) => -40 + i * 5);
  const X = (t: number) => 30 + ((t + 40) / 165) * 300;
  const Y = (v: number) => 125 - ((v - 0.3) / 1.2) * 110;
  const line = (f: (t: number) => number) => temps.map((t) => `${X(t)},${Y(f(t))}`).join(' ');
  return (
    <GameShell id="thermo" title={L('冷熱抵消', 'Hot and cold')} round={g.round} rounds={THERMO_ROUNDS.length} feedback={g.feedback} won={g.won} onAgain={g.again} onNext={g.next}
      goal={L(`調 R2，把藍線加紅線變成平的（R1 = ${fmt(r.r1, 'Ω')}，面積比 ${r.n}:1）`, `Turn R2 until blue plus red is flat (R1 = ${fmt(r.r1, 'Ω')}, area ratio ${r.n}:1)`)}>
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
    if (bad.length) { g.result(false, L(`${bad.length} 對貼太近，車門打不開。中間要空 ${r.space} 格。`, `${bad.length} pair(s) too close to open the doors. Leave ${r.space} cell(s) between them.`)); return; }
    if (blocks.length < r.count) { g.result(false, L(`還有 ${r.count - blocks.length} 台在外面等。從角落開始排。`, `${r.count - blocks.length} still waiting outside. Start from a corner.`)); return; }
    g.result(true, L(`${blocks.length} 台全停好了，一格都沒浪費。`, `All ${blocks.length} parked. Not a cell wasted.`));
  };
  return (
    <GameShell id="parking" title={L('停車場', 'The parking lot')} round={g.round} rounds={PARK_ROUNDS.length} feedback={g.feedback} won={g.won} onAgain={g.again} onNext={g.next}
      goal={L(`停 ${r.count} 台，每台中間空 ${r.space} 格`, `Park ${r.count} cars, ${r.space} empty cell(s) between them`)}>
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
    if (d === null) { g.result(false, L(`每格都要填，A 和 B 各 ${n / 2} 個。`, `Fill every cell: ${n / 2} A and ${n / 2} B.`)); return; }
    const ok = Math.abs(d) < 1e-9;
    g.result(ok, ok
      ? L('打平。兩邊誰也沒佔便宜。', 'A draw. Nobody got the better side.')
      : L(`差 ${Math.abs(d).toFixed(2)} 格。試試 A 站外面、B 站裡面。`, `Off by ${Math.abs(d).toFixed(2)}. Try A outside, B inside.`));
  };
  const S = Math.min(70, Math.floor(320 / r.cols));
  return (
    <GameShell id="symmetry" title={L('對稱拼圖', 'The symmetry puzzle')} round={g.round} rounds={SYM_ROUNDS.length} feedback={g.feedback} won={g.won} onAgain={g.again} onNext={g.next}
      goal={r.gy
        ? L('這次是斜的。A、B 各兩格，排到打平', 'Diagonal this time. Two A, two B, make it a draw')
        : L(`晶片越往右越不一樣。${n} 格，A、B 各半，排到打平`, `The chip changes as you go right. ${n} cells, half A, half B, make it a draw`)}>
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
        ? L(`路上只掉了 ${fmt(value, 'V')}。燈很亮。`, `Only ${fmt(value, 'V')} lost on the way. Nice and bright.`)
        : L(`路上掉了 ${fmt(value, 'V')}。${layer === 'li1' ? '這條路太難走，換金屬。' : '路太窄，畫寬一點。'}`, `${fmt(value, 'V')} lost on the way. ${layer === 'li1' ? 'This road is too rough. Switch to metal.' : 'Too narrow. Draw it wider.'}`));
    } else {
      g.result(ok, ok
        ? L(`${fmt(value, 's')}，到了。這次細的反而快，要裝的電少。`, `${fmt(value, 's')}, arrived. Thin wins here: less to fill.`)
        : L(`${fmt(value, 's')}，太慢。${layer === 'li1' ? '先換金屬。' : '太寬了，光裝滿它就要等。'}`, `${fmt(value, 's')}, too slow. ${layer === 'li1' ? 'Metal first.' : 'Too wide: you\'re waiting for it to fill.'}`));
    }
  };
  const thick = 4 + Math.log2(W / 0.14) * 3;
  const frac = r.kind === 'drop' ? Math.min(1, value / (r.max * 3)) : 0;
  return (
    <GameShell id="line" title={L('送電線路', 'The power line')} round={g.round} rounds={LINE_ROUNDS.length} feedback={g.feedback} won={g.won} onAgain={g.again} onNext={g.next}
      goal={r.kind === 'drop'
        ? L(`送 ${fmt(r.i!, 'A')} 走 ${r.len} µm，路上最多掉 ${fmt(r.max, 'V')}`, `Send ${fmt(r.i!, 'A')} over ${r.len} µm and lose at most ${fmt(r.max, 'V')}`)
        : L(`換送訊號：走 ${r.len} µm，${fmt(r.max, 's')} 內要到`, `Now a signal: ${r.len} µm within ${fmt(r.max, 's')}`)}>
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
              onClick={() => { setLayer(ly); g.clear(); }}>{ly}</button>
          ))}
        </div>
        <Pick label={tr(L('線寬', 'Width'))} values={WIRE_WIDTHS} i={wi} set={(i) => { setWi(i); g.clear(); }} unit="" show={(v) => `${v} µm`} />
      </div>
      {!g.feedback?.ok && <button className="primary mg-go" onClick={go}>{tr(L('送出去！', 'Send it!'))}</button>}
    </GameShell>
  );
}

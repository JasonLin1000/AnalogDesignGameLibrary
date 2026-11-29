// Interactive explainers for the tutorial cards and the boot camp: drag a slider, see what happens.
// Each is self-contained; WIDGETS maps the name used in a slide's `fig: { widget }` to its component.
import { useEffect, useMemo, useState, type ReactElement, type ReactNode } from 'react';
import { sfx } from '../game/sfx';
import { useT } from '../i18n';
import type { WidgetName } from '../levels/intros';
import { formatEng } from '../schematic/units';
import { BodeExplorer } from './BodeExplorer';
import { CentroidExplorer, IrDropExplorer, MosTopExplorer, StackExplorer, WireRcExplorer, YieldExplorer } from './Explainers3';
import { CsAmpExplorer, DiffPairExplorer, DiodeExplorer, MosExplorer, RingingExplorer, TempcoExplorer } from './Explainers2';
import { Icon } from './Icon';
import { CakeGame, PlumberGame, TowerGame } from './Games';
import { CopierGame, DoorGame, GateGame } from './Games2';
import { PoleGame, SeesawGame, TugGame } from './Games3';
import { LineGame, ParkingGame, SymmetryGame, ThermoGame } from './Games4';
import { DiodeConcept, OhmConcept, RcConcept, SquareConcept } from './Concepts';
import { PICTURES } from './Pictures';
import { BandgapConcept, DbConcept, DiffPairConcept, DividerConcept, MirrorConcept, PmConcept } from './Concepts2';
import { CentroidConcept, ContactsConcept, LayersConcept, WireConcept, WpeConcept, YieldConcept } from './Concepts3';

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

// ---------------- voltage and current as water ----------------
function WaterExplorer() {
  const { t } = useT();
  const [V, setV] = useState(6);
  const [lr, setLr] = useState(3); // R = 1 kΩ
  const R = 10 ** lr, I = V / R;
  const level = 10 + (V / 12) * 90;           // water height in the tank (px)
  const pipe = 4 + (1 - (lr - 2) / 2) * 14;    // pipe thickness: thick = small resistance
  const speed = I > 1e-6 ? Math.max(0.25, Math.min(4, 0.012 / I)) : 0;
  return (
    <Panel
      readout={<><span>{t('ex.water.v')} <b>{V.toFixed(1)} V</b></span><span>{t('ex.water.r')} <b>{formatEng(R, 'Ω', 3)}</b></span><span>I = V ÷ R = <b>{formatEng(I, 'A', 3)}</b></span></>}
      controls={<>
        <Slider label={t('ex.water.vs')} v={V} set={setV} lo={0} hi={12} step={0.5} shown={`${V.toFixed(1)} V`} />
        <Slider label={t('ex.water.rs')} v={lr} set={setLr} lo={2} hi={4} shown={formatEng(R, 'Ω', 3)} />
      </>}>
      <svg viewBox="0 0 360 150" className="ex-svg" role="img" aria-label={t('ex.water.aria')}>
        <rect x={20} y={20} width={70} height={110} className="ex-tank" />
        <rect x={21} y={130 - level} width={68} height={level - 1} className="ex-water" />
        <text x={55} y={14} className="bx-tick" textAnchor="middle">{t('ex.water.tank')}</text>
        <rect x={90} y={125 - pipe} width={250} height={pipe} className="ex-pipe" />
        {speed > 0 && <line x1={92} x2={338} y1={125 - pipe / 2} y2={125 - pipe / 2} className="ex-flow" style={{ animationDuration: `${speed}s`, strokeWidth: Math.max(2, pipe - 3) }} />}
        <text x={215} y={108 - pipe} className="bx-tick" textAnchor="middle">{t('ex.water.pipe')}</text>
        <text x={340} y={146} className="bx-tick" textAnchor="end">{t('ex.water.flow')}</text>
      </svg>
    </Panel>
  );
}

// ---------------- unit prefixes: a six-round quiz game ----------------
// each unit with the exponents it really shows up with in circuits
const UNITS: [string, number[]][] = [['Ω', [0, 3, 6]], ['A', [-9, -6, -3]], ['V', [-6, -3, 0]], ['F', [-9, -6]], ['Hz', [0, 3, 6]]];
const plain = (v: number) => {
  const d = Math.max(0, -Math.floor(Math.log10(v)) + 1);
  return v.toFixed(Math.min(12, d)).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '');
};
function makeRound(seed: number) {
  const rnd = (k: number) => { const x = Math.sin(seed * 9301 + k * 49297) * 233280; return x - Math.floor(x); };
  const mant = [1, 2.2, 4.7, 10, 33, 47, 100, 220, 470][Math.floor(rnd(1) * 9)];
  const [unit, exps] = UNITS[Math.floor(rnd(3) * UNITS.length)];
  const exp = exps[Math.floor(rnd(2) * exps.length)];
  const v = mant * 10 ** exp;
  const right = formatEng(v, unit, 3);
  const opts = [...new Set([right, formatEng(v * 1000, unit, 3), formatEng(v / 1000, unit, 3), formatEng(v * 10, unit, 3)])];
  opts.sort((a, b) => (rnd(opts.indexOf(a) + 5) < rnd(opts.indexOf(b) + 5) ? -1 : 1));
  return { shown: exp >= 6 ? `${plain(v).replace(/\B(?=(\d{3})+(?!\d))/g, ',')} ${unit}` : `${plain(v)} ${unit}`, right, opts };
}
function PrefixGame() {
  const { t } = useT();
  const [seed, setSeed] = useState(() => Math.floor(Math.random() * 1000));
  const [n, setN] = useState(0);
  const [score, setScore] = useState(0);
  const [pick, setPick] = useState<string | null>(null);
  const r = useMemo(() => makeRound(seed + n), [seed, n]);
  const ROUNDS = 6;
  const done = n >= ROUNDS;
  const choose = (o: string) => {
    if (pick) return;
    setPick(o);
    if (o === r.right) { setScore(score + 1); sfx.ding(score); }
  };
  return (
    <div className="bode-x explainer prefix-game">
      <table className="prefix-table"><tbody><tr>
        {[['p', '10⁻¹²'], ['n', '10⁻⁹'], ['µ (u)', '10⁻⁶'], ['m', '10⁻³'], ['k', '10³'], ['M (meg)', '10⁶'], ['G', '10⁹']].map(([a, b]) => <td key={a}><b>{a}</b><span>{b}</span></td>)}
      </tr></tbody></table>
      {done ? (
        <div className="pg-done">
          <p><Icon name="trophy" size={18} /> {t('ex.prefix.done', { n: score, of: ROUNDS })}</p>
          <button onClick={() => { setSeed(seed + 101); setN(0); setScore(0); setPick(null); }}>{t('ex.prefix.again')}</button>
        </div>
      ) : (
        <>
          <p className="pg-q">{t('ex.prefix.q', { n: n + 1, of: ROUNDS })}<b className="pg-value">{r.shown}</b></p>
          <div className="quiz-options pg-opts">
            {r.opts.map((o) => {
              const st = pick === null ? '' : o === r.right ? ' right' : o === pick ? ' wrong' : ' dim';
              return <button key={o} className={`quiz-option${st}`} onClick={() => choose(o)}><span>{o}</span></button>;
            })}
          </div>
          <div className="pg-foot">
            <span className="muted">{t('ex.prefix.score', { n: score })}</span>
            {pick && <button className="primary" onClick={() => { setN(n + 1); setPick(null); }}>{t('ex.prefix.next')} <Icon name="arrowRight" size={14} /></button>}
          </div>
        </>
      )}
    </div>
  );
}

// ---------------- power and heat ----------------
function PowerExplorer() {
  const { t } = useT();
  const [V, setV] = useState(5);
  const [lr, setLr] = useState(2.5);
  const R = 10 ** lr, I = V / R, P = V * I, RATING = 0.25, f = P / RATING;
  const hot = Math.min(1, f);
  return (
    <Panel
      readout={<><span>I = <b>{formatEng(I, 'A', 3)}</b></span><span>P = V × I = <b>{formatEng(P, 'W', 3)}</b></span>
        <span className={f >= 1 ? 'bx-zone bad' : 'bx-zone'}>{f >= 1 ? t('ex.power.burn') : t('ex.power.pct', { pct: Math.round(f * 100) })}</span></>}
      controls={<>
        <Slider label={t('ex.water.vs')} v={V} set={setV} lo={0} hi={12} step={0.5} shown={`${V.toFixed(1)} V`} />
        <Slider label="R" v={lr} set={setLr} lo={1} hi={4} shown={formatEng(R, 'Ω', 3)} />
      </>}>
      <svg viewBox="0 0 360 120" className="ex-svg" role="img" aria-label={t('ex.power.aria')}>
        <circle cx={180} cy={60} r={20 + 30 * hot} fill="url(#exheat)" opacity={hot} />
        <defs><radialGradient id="exheat"><stop offset="0%" stopColor="var(--heat)" stopOpacity="0.9" /><stop offset="100%" stopColor="var(--heat)" stopOpacity="0" /></radialGradient></defs>
        <line x1={40} x2={130} y1={60} y2={60} className="ex-lead" />
        <line x1={230} x2={320} y1={60} y2={60} className="ex-lead" />
        <path d="M130,60 l8,-14 l12,28 l12,-28 l12,28 l12,-28 l12,28 l12,-28 l8,14" className="ex-res" style={{ stroke: `color-mix(in srgb, var(--heat) ${Math.round(hot * 100)}%, var(--ink))` }} />
        {f >= 1 && [0, 1, 2].map((k) => <circle key={k} cx={170 + k * 10} cy={40} r={6 + k} className="puff" style={{ animationDelay: `${k * 0.4}s` }} />)}
        <text x={180} y={112} className="bx-tick" textAnchor="middle">{t('ex.power.rating')}</text>
      </svg>
    </Panel>
  );
}

// ---------------- the sine wave ----------------
function SineExplorer() {
  const { t } = useT();
  const [A, setA] = useState(1);
  const [f, setF] = useState(2);
  const [ph, setPh] = useState(0);
  const W = 360, H = 150, mid = H / 2, k = 30;
  const wave = (a: number, fr: number, p: number) => Array.from({ length: 181 }, (_, i) => {
    const u = i / 180;
    return `${i ? 'L' : 'M'}${(u * W).toFixed(1)},${(mid - a * k * Math.sin(2 * Math.PI * fr * u + p * Math.PI / 180)).toFixed(1)}`;
  }).join('');
  return (
    <Panel
      readout={<><span>{t('ex.sine.amp')} <b>{A.toFixed(1)} V</b></span><span>{t('ex.sine.freq')} <b>{f.toFixed(1)} Hz</b></span><span>{t('ex.sine.period')} T = 1 ÷ f = <b>{formatEng(1 / f, 's', 3)}</b></span><span>{t('ex.sine.phase')} <b>{ph.toFixed(0)}°</b></span></>}
      controls={<>
        <Slider label={t('ex.sine.amp')} v={A} set={setA} lo={0} hi={2} step={0.1} shown={`${A.toFixed(1)} V`} />
        <Slider label={t('ex.sine.freq')} v={f} set={setF} lo={0.5} hi={6} step={0.5} shown={`${f.toFixed(1)} Hz`} />
        <Slider label={t('ex.sine.phase')} v={ph} set={setPh} lo={-180} hi={180} step={15} shown={`${ph.toFixed(0)}°`} />
      </>}>
      <svg viewBox={`0 0 ${W} ${H}`} className="ex-svg" role="img" aria-label={t('ex.sine.aria')}>
        <line x1={0} x2={W} y1={mid} y2={mid} className="bx-axis" />
        {[1, 2, 3, 4].map((s) => <line key={s} x1={(s / 4) * W} x2={(s / 4) * W} y1={6} y2={H - 6} className="bx-grid" />)}
        <path d={wave(1, 1, 0)} className="bx-in" />
        <path d={wave(A, f, ph)} className="bx-out" />
        <text x={4} y={12} className="bx-tick">+1 V</text>
        <text x={W - 4} y={H - 4} className="bx-tick" textAnchor="end">1 s</text>
      </svg>
    </Panel>
  );
}

// ---------------- dB as a ruler ----------------
function DbExplorer() {
  const { t } = useT();
  const [lg, setLg] = useState(1); // log10 of the ratio
  const ratio = 10 ** lg, db = 20 * lg;
  const W = 360, x = (d: number) => 20 + ((d + 60) / 120) * (W - 40);
  return (
    <Panel
      readout={<><span>{t('ex.db.ratio')} <b>× {ratio >= 1 ? Number(ratio.toPrecision(3)) : ratio.toPrecision(2)}</b></span><span>= <b>{db.toFixed(1)} dB</b></span><span className="bx-zone">{t(db > 0.5 ? 'ex.db.up' : db < -0.5 ? 'ex.db.down' : 'ex.db.same')}</span></>}
      controls={<Slider label={t('ex.db.ratio')} v={lg} set={setLg} lo={-3} hi={3} shown={`× ${Number(ratio.toPrecision(3))}`} />}>
      <svg viewBox={`0 0 ${W} 130`} className="ex-svg" role="img" aria-label={t('ex.db.aria')}>
        <line x1={x(-60)} x2={x(60)} y1={70} y2={70} className="ex-ruler" />
        {[-60, -40, -20, 0, 20, 40, 60].map((d) => (
          <g key={d}>
            <line x1={x(d)} x2={x(d)} y1={64} y2={76} className="ex-ruler" />
            <text x={x(d)} y={92} className="bx-tick" textAnchor="middle">{d} dB</text>
            <text x={x(d)} y={106} className="bx-tick ex-ratio" textAnchor="middle">× {Number((10 ** (d / 20)).toPrecision(2))}</text>
          </g>
        ))}
        <line x1={x(-3)} x2={x(-3)} y1={58} y2={70} className="bx-fc" />
        <text x={x(-3)} y={54} className="bx-fc-label" textAnchor="middle">−3 dB</text>
        <path d={`M${x(db)},62 l-6,-12 h12 z`} className="bx-dot" />
        {/* input vs output size */}
        <rect x={20} y={8} width={6} height={30} className="ex-bar in" />
        <rect x={30} y={38 - Math.min(30, 30 * Math.min(ratio, 1))} width={6} height={Math.min(30, 30 * Math.min(ratio, 1))} className="ex-bar out" />
        {ratio > 1 && <text x={40} y={22} className="bx-tick">↑ × {Number(ratio.toPrecision(3))}</text>}
      </svg>
    </Panel>
  );
}

// ---------------- capacitor charging ----------------
function RcStepExplorer() {
  const { t } = useT();
  const [lr, setLr] = useState(3.3);
  const [lc, setLc] = useState(-6.3);
  const R = 10 ** lr, C = 10 ** lc, tau = R * C;
  const TMAX = 10e-3; // 10 ms window
  const [ph, setPh] = useState(0); // animation phase 0..1 over the window
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { setPh(1); return; }
    let raf = 0; const t0 = performance.now();
    const step = (now: number) => { setPh(((now - t0) / 3000) % 1); raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, []);
  const W = 260, H = 130, x = (s: number) => 28 + (s / TMAX) * (W - 34), y = (v: number) => 10 + (1 - v) * (H - 30);
  const curve = Array.from({ length: 121 }, (_, i) => { const s = (i / 120) * TMAX; return `${i ? 'L' : 'M'}${x(s).toFixed(1)},${y(1 - Math.exp(-s / tau)).toFixed(1)}`; }).join('');
  const now = ph * TMAX, vNow = 1 - Math.exp(-now / tau);
  return (
    <Panel
      readout={<><span>τ = R × C = <b>{formatEng(tau, 's', 3)}</b></span><span>{t('ex.rc.now', { t: formatEng(now, 's', 2) })} <b>{Math.round(vNow * 100)}%</b></span></>}
      controls={<>
        <Slider label="R" v={lr} set={setLr} lo={3} hi={4} shown={formatEng(R, 'Ω', 3)} />
        <Slider label="C" v={lc} set={setLc} lo={-7} hi={-6} shown={formatEng(C, 'F', 3)} />
      </>}>
      <div className="bx-plots rc-plots">
        <figure>
          <svg viewBox="0 0 90 130" className="ex-svg" role="img" aria-label={t('ex.rc.bucket')}>
            <path d="M15,20 v95 h60 v-95" className="ex-tank" fill="none" />
            <rect x={16} y={115 - 94 * vNow} width={58} height={94 * vNow} className="ex-water" />
            <text x={45} y={12} className="bx-tick" textAnchor="middle">{t('ex.rc.bucket')}</text>
          </svg>
        </figure>
        <figure>
          <svg viewBox={`0 0 ${W} ${H}`} className="ex-svg" role="img" aria-label={t('ex.rc.aria')}>
            <line x1={x(0)} x2={x(TMAX)} y1={y(0)} y2={y(0)} className="bx-axis" />
            <line x1={x(0)} x2={x(0)} y1={y(1)} y2={y(0)} className="bx-axis" />
            <line x1={x(0)} x2={x(TMAX)} y1={y(0.632)} y2={y(0.632)} className="bx-grid" />
            <text x={x(0) - 3} y={y(0.632) + 3} className="bx-tick" textAnchor="end">63%</text>
            <text x={x(0) - 3} y={y(1) + 3} className="bx-tick" textAnchor="end">100%</text>
            {tau <= TMAX && <><line x1={x(tau)} x2={x(tau)} y1={y(0)} y2={y(0.632)} className="bx-fc" /><text x={x(tau)} y={y(0) + 12} className="bx-fc-label" textAnchor="middle">τ</text></>}
            <path d={curve} className="bx-curve" />
            <circle cx={x(now)} cy={y(vNow)} r={4.5} className="bx-dot" />
            <text x={x(TMAX)} y={y(0) + 12} className="bx-tick" textAnchor="end">10 ms</text>
          </svg>
        </figure>
      </div>
    </Panel>
  );
}

export const WIDGETS: Record<WidgetName, () => ReactElement> = {
  'bode-rc': BodeExplorer,
  'game-plumber': PlumberGame,
  'game-cake': CakeGame,
  'game-tower': TowerGame,
  'game-door': DoorGame,
  'game-gate': GateGame,
  'game-copier': CopierGame,
  'game-seesaw': SeesawGame,
  'game-tug': TugGame,
  'game-pole': PoleGame,
  'game-thermo': ThermoGame,
  'game-parking': ParkingGame,
  'game-symmetry': SymmetryGame,
  'game-line': LineGame,
  'concept-ohm': OhmConcept,
  'concept-rc': RcConcept,
  'concept-diode': DiodeConcept,
  'concept-square': SquareConcept,
  'concept-db': DbConcept,
  'concept-divider': DividerConcept,
  'concept-mirror': MirrorConcept,
  'concept-diffpair': DiffPairConcept,
  'concept-pm': PmConcept,
  'concept-bandgap': BandgapConcept,
  'concept-layers': LayersConcept,
  'concept-contacts': ContactsConcept,
  'concept-centroid': CentroidConcept,
  'concept-wpe': WpeConcept,
  'concept-wire': WireConcept,
  'concept-yield': YieldConcept,
  ...PICTURES,
  water: WaterExplorer,
  prefix: PrefixGame,
  power: PowerExplorer,
  sine: SineExplorer,
  db: DbExplorer,
  'rc-step': RcStepExplorer,
  diode: DiodeExplorer,
  'mos-iv': MosExplorer,
  'cs-amp': CsAmpExplorer,
  'diff-pair': DiffPairExplorer,
  ringing: RingingExplorer,
  tempco: TempcoExplorer,
  stack: StackExplorer,
  'mos-top': MosTopExplorer,
  centroid: CentroidExplorer,
  'wire-rc': WireRcExplorer,
  irdrop: IrDropExplorer,
  yield: YieldExplorer,
};

// Toys: one thing to move, one thing that reacts, one line of comment. They open a level before its job ticket.
// No formulas and no paragraphs here; the numbers come from game/toys.ts.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  AREAS, FENCE, HISS, HP_FENCE, LANE_ROUNDS, LED_R, ROADS, RUMBLE, VOICE,
  highPass, lanes, ledI, ledMood, lowPass, luck, roadTime, wallShift,
} from '../game/toys';
import { audioContext, sfx, useSound } from '../game/sfx';
import { useT, type Localized } from '../i18n';
import { formatEng } from '../schematic/units';
import { Icon } from './Icon';

const L = (zh: string, en: string): Localized => ({ 'zh-TW': zh, en });
const reduced = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };

/** Stage, one line of comment, controls. `won` lights the star and rings once. */
function Toy({ children, say, won, controls, label }: { children: ReactNode; say: Localized; won: boolean; controls: ReactNode; label: Localized }) {
  const { L: tr } = useT();
  const [had, setHad] = useState(false);
  useEffect(() => { if (won && !had) { setHad(true); sfx.success(1); } }, [won, had]);
  return (
    <div className={`toy explainer${won ? ' won' : ''}`}>
      <div className="toy-stage" role="img" aria-label={tr(label)}>{children}{had && <span className="toy-star" aria-hidden="true">★</span>}</div>
      <p className="toy-say" role="status">{tr(say)}</p>
      <div className="toy-controls">{controls}</div>
    </div>
  );
}
const Stage = ({ children, h = 200 }: { children: ReactNode; h?: number }) => <svg viewBox={`0 0 480 ${h}`}>{children}</svg>;

function Knob({ label, n, i, set, lo, hi, shown }: { label: Localized; n: number; i: number; set: (i: number) => void; lo: Localized; hi: Localized; shown: string }) {
  const { L: tr } = useT();
  return (
    <label className="toy-knob">
      <span className="toy-knob-name">{tr(label)} <b>{shown}</b></span>
      <input type="range" min={0} max={n - 1} step={1} value={i} onChange={(e) => set(Number(e.target.value))} aria-valuetext={shown} />
      <span className="toy-knob-ends" aria-hidden="true"><span>{tr(lo)}</span><span>{tr(hi)}</span></span>
    </label>
  );
}

export type Mood = 'asleep' | 'ok' | 'happy' | 'worried' | 'dead';
/** Two eyes and a mouth: how the part feels about it. */
export function Face({ x, y, mood, s = 1 }: { x: number; y: number; mood: Mood; s?: number }) {
  const eye = (dx: number) => mood === 'asleep' ? <path key={dx} d={`M${dx - 4},0 q4,4 8,0`} />
    : mood === 'dead' ? <path key={dx} d={`M${dx - 4},-4 l8,8 M${dx + 4},-4 l-8,8`} />
      : <circle key={dx} cx={dx} cy={0} r={mood === 'worried' ? 3.6 : 2.8} className="fill" />;
  const mouth = { asleep: 'M-3,11 h6', ok: 'M-5,11 h10', happy: 'M-7,9 q7,9 14,0', worried: 'M-6,13 q3,-5 6,0 t6,0', dead: 'M-6,14 q6,-6 12,0' }[mood];
  return <g transform={`translate(${x} ${y}) scale(${s})`} className="toy-face">{eye(-9)}{eye(9)}<path d={mouth} /></g>;
}

// ---------------------------------------------------------------- 0-2: an LED and its resistor
export function LedToy() {
  const { L: tr } = useT();
  const [i, setI] = useState(LED_R.length - 1);
  const [dead, setDead] = useState(false);
  const I = ledI(LED_R[i]), mood = dead ? 'burnt' : ledMood(I);
  const set = (k: number) => { setI(k); if (!dead && ledMood(ledI(LED_R[k])) === 'burnt') { setDead(true); sfx.burn(); } };
  const glow = dead ? 0 : Math.min(1, Math.sqrt(I / 15e-3));
  const mA = formatEng(I, 'A', 2);
  const say = {
    off: L('睡著了。電流太少。', 'Asleep. Not enough current.'),
    dim: L(`${mA}。有一點光，像快沒電的手機。`, `${mA}. A faint glow, like a phone about to die.`),
    good: L(`${mA}。它很開心。`, `${mA}. It's happy.`),
    hot: L(`${mA}。很亮，也很燙。它在流汗。`, `${mA}. Bright, and hot. It's sweating.`),
    burnt: L('沒了。零點一秒的明星。', 'Gone. A star for a tenth of a second.'),
  }[mood];
  return (
    <Toy won={mood === 'good'} say={say} label={L('一顆 LED 和它的電阻', 'An LED and its resistor')} controls={dead
      ? <button className="primary" onClick={() => { setDead(false); setI(LED_R.length - 1); }}>{tr(L('換一顆新的', 'Get a new one'))}</button>
      : <Knob label={L('電阻', 'Resistor')} n={LED_R.length} i={i} set={set} lo={L('小', 'small')} hi={L('大', 'big')} shown={formatEng(LED_R[i], 'Ω', 3)} />}>
      <Stage>
        <circle cx={240} cy={84} r={60 + 60 * glow} className="toy-glow" style={{ opacity: 0.5 * glow }} />
        <path d="M222,128 v62 M258,128 v52" className="toy-leg" />
        <path d="M202,128 v-46 a38,38 0 0 1 76,0 v46 z" className="toy-led" style={{ fill: dead ? '#3a3634' : `color-mix(in srgb, #ff4d3d ${25 + 75 * glow}%, #6b2a26)` }} />
        <rect x={194} y={124} width={92} height={9} rx={3} className="toy-led-rim" />
        <Face x={240} y={86} s={1.3} mood={{ off: 'asleep', dim: 'ok', good: 'happy', hot: 'worried', burnt: 'dead' }[mood] as Mood} />
        {mood === 'hot' && <path d="M290,66 q8,10 0,16 q-8,-6 0,-16" className="toy-sweat" />}
        {dead && [0, 1, 2].map((k) => <circle key={k} cx={226 + k * 14} cy={40} r={10 + k * 3} className="toy-smoke" style={{ animationDelay: `${k * 0.5}s` }} />)}
      </Stage>
    </Toy>
  );
}

// ---------------------------------------------------------------- 0-3: end to end or side by side
export function LanesToy() {
  const { L: tr } = useT();
  const [round, setRound] = useState(0);
  const [pick, setPick] = useState<number | null>(null);
  const opts = LANE_ROUNDS[round], lit = opts.map(lanes), best = lit.indexOf(Math.max(...lit));
  const choose = (k: number) => { if (pick !== null) return; setPick(k); if (k === best) sfx.ding(round); else sfx.fail(); };
  const last = round === LANE_ROUNDS.length - 1;
  const say = pick === null ? L('每顆電阻都一樣大。先猜，再通電。', 'All the resistors are the same. Guess first, then the power comes on.')
    : pick === best ? L('對。路越多條，電越好走。', 'Yes. The more paths, the easier the trip.')
      : L('通電了。多條路的那個最亮。', 'Power on. The one with the most paths wins.');
  return (
    <Toy won={last && pick !== null} say={say} label={L('三種接法和三顆燈', 'Three wirings and three lamps')} controls={pick !== null && !last
      ? <button className="primary" onClick={() => { setRound(round + 1); setPick(null); }}>{tr(L('再來一題', 'One more'))}</button> : null}>
      <div className="toy-lanes">
        {opts.map((o, k) => {
          const g = pick === null ? 0 : lit[k] / lit[best];
          return (
            <button key={`${round}${k}`} className={`toy-lane${pick === k ? ' mine' : ''}${pick !== null && k === best ? ' best' : ''}`} onClick={() => choose(k)} aria-pressed={pick === k}
              aria-label={tr(L(`接法 ${k + 1}：${o.length} 條路，各有 ${o.join('、')} 顆`, `Wiring ${k + 1}: ${o.length} paths with ${o.join(', ')} resistors`))}>
              <svg viewBox="0 0 150 170">
                <circle cx={75} cy={36} r={18 + 22 * g} className="toy-glow" style={{ opacity: 0.75 * g }} />
                <circle cx={75} cy={36} r={17} className="toy-bulb" style={{ fill: `color-mix(in srgb, var(--gold) ${Math.round(g * 100)}%, var(--panel2))` }} />
                <path d="M75,53 V66 M75,150 V164" className="toy-wire" />
                {o.map((n, j) => {
                  const x = 75 + (j - (o.length - 1) / 2) * 42, h = 84 / n;
                  return <g key={j}><path d={`M75,66 H${x} V150 H75`} className="toy-wire" />{Array.from({ length: n }, (_, m) => <rect key={m} x={x - 9} y={66 + h * m + h / 2 - 11} width={18} height={22} rx={3} className="toy-res" />)}</g>;
                })}
              </svg>
            </button>
          );
        })}
      </div>
    </Toy>
  );
}

// ---------------------------------------------------------------- 1-3 / 1-4: fences on the sound road
/** Hum, a talking robot and hiss, mixed at the given levels while `on`. */
function useMix(on: boolean, levels: [number, number, number]) {
  const g = useRef<GainNode[]>([]);
  const lv = useRef(levels); lv.current = levels;
  const muted = useSound((s) => s.muted);
  useEffect(() => {
    const a = on && !muted ? audioContext() : null;
    if (!a) return;
    const out = a.createGain(); out.gain.value = 0.5; out.connect(a.destination);
    g.current = [0, 1, 2].map(() => { const n = a.createGain(); n.gain.value = 0; n.connect(out); return n; });
    const hum = a.createOscillator(); hum.type = 'triangle'; hum.frequency.value = 62; hum.connect(g.current[0]); hum.start();
    const talk = a.createOscillator(), env = a.createGain(); talk.type = 'square'; env.gain.value = 0; talk.connect(env).connect(g.current[1]); talk.start();
    let k = 0;
    const id = setInterval(() => {
      const n = a.currentTime; k++;
      if (k % 7 === 0) return; // breathe
      talk.frequency.setValueAtTime(300 + ((k * 5) % 7) * 55, n);
      env.gain.setTargetAtTime(0.12, n, 0.01); env.gain.setTargetAtTime(0, n + 0.09, 0.03);
    }, 170);
    const buf = a.createBuffer(1, a.sampleRate, a.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const hiss = a.createBufferSource(), hp = a.createBiquadFilter(); hiss.buffer = buf; hiss.loop = true; hp.type = 'highpass'; hp.frequency.value = 7000; hiss.connect(hp).connect(g.current[2]); hiss.start();
    g.current.forEach((n, i) => n.gain.setTargetAtTime(lv.current[i] * [0.6, 1, 0.25][i], a.currentTime, 0.05));
    return () => { clearInterval(id); hum.stop(); talk.stop(); hiss.stop(); out.disconnect(); g.current = []; };
  }, [on, muted]);
  useEffect(() => { const a = g.current[0]?.context; if (a) g.current.forEach((n, i) => n.gain.setTargetAtTime(levels[i] * [0.6, 1, 0.25][i], a.currentTime, 0.04)); });
}

function FenceToy({ two }: { two: boolean }) {
  const { L: tr } = useT();
  const [lp, setLp] = useState(FENCE.length - 1);
  const [hp, setHp] = useState(0);
  const [on, setOn] = useState(false);
  const pass = (f: number) => lowPass(f, FENCE[lp]) * (two ? highPass(f, HP_FENCE[hp]) : 1);
  const [r, v, h] = [two ? pass(RUMBLE) : 0, pass(VOICE), pass(HISS)];
  useMix(on, [r, v, h]);
  const x = (f: number) => 40 + (Math.log10(f) - 1) / 4 * 400;
  const won = v >= (two ? 0.5 : 0.7) && h <= 0.1 && r <= 0.1;
  const say = won ? L('只剩說話聲。很好，收工。', 'Only the voice is left. Lovely.')
    : v < (two ? 0.5 : 0.7) ? L('說話的被你關在外面了。', 'You\'ve locked the talker out.')
      : r > 0.1 && h > 0.1 ? L('太吵了。兩邊都有人在鬧。', 'Too loud. Someone is making noise at both ends.')
        : h > 0.1 ? (two ? L('嘶嘶還在。右邊的柵欄往左拉。', 'The hiss is still in. Pull the right fence left.') : L('嘶嘶還在。柵欄往左拉。', 'The hiss is still in. Pull the fence left.')) : L('隆隆還在。左邊的柵欄往右拉。', 'The rumble is still in. Pull the left fence right.');
  const body = (f: number, g: number, kind: 'r' | 'v' | 'h', name: Localized) => (
    <g transform={`translate(${x(f)} 118)`} className="toy-noise" style={{ opacity: 0.18 + 0.82 * Math.min(1, g) }}>
      <g style={{ transform: `scale(${0.45 + 0.75 * Math.min(1, g)})`, transition: 'transform .15s' }}>
        <ellipse cx={0} cy={0} rx={kind === 'h' ? 24 : 32} ry={kind === 'r' ? 34 : 28} className={`toy-body ${kind}`} />
        <Face x={0} y={-4} mood={kind === 'v' ? (g > 0.5 ? 'happy' : 'worried') : g > 0.1 ? 'ok' : 'asleep'} />
      </g>
      <text y={-46} textAnchor="middle" className="toy-label">{tr(name)}</text>
    </g>
  );
  const fence = (f: number) => <g transform={`translate(${x(f)} 0)`} className="toy-fence">{[-6, 0, 6].map((d) => <path key={d} d={`M${d},58 v96`} />)}<path d="M-12,80 h24 M-12,126 h24" /></g>;
  return (
    <Toy won={won} say={say} label={L('一條從低音到高音的路，上面有柵欄', 'A road from low to high notes with fences on it')} controls={<>
      {two && <Knob label={L('左柵欄：擋低音', 'Left fence: stops lows')} n={HP_FENCE.length} i={hp} set={setHp} lo={L('低音', 'low')} hi={L('高音', 'high')} shown={formatEng(HP_FENCE[hp], 'Hz', 2)} />}
      <Knob label={two ? L('右柵欄：擋高音', 'Right fence: stops highs') : L('柵欄：擋高音', 'Fence: stops highs')} n={FENCE.length} i={lp} set={setLp} lo={L('低音', 'low')} hi={L('高音', 'high')} shown={formatEng(FENCE[lp], 'Hz', 2)} />
      <button onClick={() => setOn(!on)} aria-pressed={on}><Icon name="sound" size={15} /> {tr(on ? L('安靜', 'Quiet') : L('開聲音', 'Sound on'))}</button>
    </>}>
      <Stage>
        <path d="M16,156 H464" className="toy-road" />
        <text x={16} y={192} className="toy-axis">{tr(L('← 低音', '← low'))}</text><text x={464} y={192} textAnchor="end" className="toy-axis">{tr(L('高音 →', 'high →'))}</text>
        {two && body(RUMBLE, r, 'r', L('隆隆', 'rumble'))}
        {body(VOICE, v, 'v', L('說話', 'voice'))}
        {body(HISS, h, 'h', L('嘶嘶', 'hiss'))}
        {two && fence(HP_FENCE[hp])}{fence(FENCE[lp])}
      </Stage>
    </Toy>
  );
}
export const HissToy = () => <FenceToy two={false} />;
export const VoiceToy = () => <FenceToy two />;

// ---------------------------------------------------------------- 2-3: the square law as lamps
export function LampsToy() {
  const [n, setN] = useState(1);
  const say = n === 3 ? L('推 3 格，亮 9 盞。它是平方。', '3 notches, 9 lamps. It\'s a square.')
    : n === 0 ? L('還沒過門檻，一盞都不亮。', 'Below the threshold. Not a single lamp.')
      : n > 3 ? L(`推 ${n} 格，亮 ${n * n} 盞。超過了。`, `${n} notches, ${n * n} lamps. Too many.`) : L(`推 ${n} 格，亮 ${n * n} 盞。`, `${n} notch${n > 1 ? 'es' : ''}, ${n * n} lamp${n > 1 ? 's' : ''}.`);
  return (
    <Toy won={n === 3} say={say} label={L('閘極的推桿和一面燈牆', 'The gate lever and a wall of lamps')} controls={
      <Knob label={L('閘極多推', 'Gate push')} n={5} i={n} set={(k) => { setN(k); sfx.place(); }} lo={L('0 格', '0')} hi={L('4 格', '4')} shown={`${n}`} />}>
      <Stage>
        <rect x={70} y={24} width={26} height={152} rx={13} className="toy-slot" />
        {[0, 1, 2, 3, 4].map((k) => <path key={k} d={`M104,${160 - k * 32} h10`} className="toy-wire" />)}
        <g style={{ transform: `translateY(${-n * 32}px)`, transition: 'transform .18s' }}><rect x={56} y={148} width={54} height={24} rx={8} className="toy-handle" /></g>
        {Array.from({ length: 16 }, (_, k) => {
          const c = k % 4, r = Math.floor(k / 4), on = c < n && r < n;
          return <g key={k}>{on && <circle cx={230 + c * 46} cy={166 - r * 44} r={24} className="toy-glow" style={{ opacity: 0.45 }} />}<circle cx={230 + c * 46} cy={166 - r * 44} r={15} className="toy-bulb" style={{ fill: on ? 'var(--gold)' : 'var(--panel2)' }} /></g>;
        })}
      </Stage>
    </Toy>
  );
}

// ---------------------------------------------------------------- 3-3: who can drive the earphone
export function ShadowToy() {
  const { L: tr } = useT();
  const [who, setWho] = useState<'none' | 'amp' | 'buf'>('none');
  const amp = who === 'none' ? 0 : who === 'amp' ? 3 : 26;
  const wave = (a: number, x0: number, x1: number) => Array.from({ length: 41 }, (_, i) => `${i ? 'L' : 'M'}${x0 + (x1 - x0) * i / 40},${(100 - a * Math.sin(i / 40 * Math.PI * 4)).toFixed(1)}`).join('');
  const say = { none: L('聲音做好了，耳機很重。派誰去推？', 'The sound is ready. The earphone is heavy. Who pushes it?'), amp: L('放大器腿軟，聲音剩一成。', 'The amplifier\'s knees gave out. A tenth of the sound is left.'), buf: L('隨耦器沒把聲音變大，可是它推得動。', 'The follower didn\'t make it louder. It just didn\'t drop it.') }[who];
  return (
    <Toy won={who === 'buf'} say={say} label={L('放大器、隨耦器和一副耳機', 'An amplifier, a follower and an earphone')} controls={<>
      <button aria-pressed={who === 'amp'} onClick={() => { setWho('amp'); sfx.fail(); }}>{tr(L('放大器自己推', 'The amplifier itself'))}</button>
      <button aria-pressed={who === 'buf'} onClick={() => setWho('buf')}>{tr(L('請隨耦器來推', 'Bring in the follower'))}</button>
    </>}>
      <Stage>
        <path d={wave(26, 20, 130)} className="toy-wave" />
        <g transform="translate(180 100)"><rect x={-34} y={-34} width={68} height={68} rx={who === 'buf' ? 14 : 34} className={`toy-body ${who === 'buf' ? 'v' : 'h'}`} style={who === 'amp' ? { transform: 'scaleY(.6) translateY(22px)', transition: 'transform .2s' } : undefined} /><Face x={0} y={who === 'amp' ? 14 : -4} mood={who === 'none' ? 'ok' : who === 'amp' ? 'dead' : 'happy'} /></g>
        <path d={wave(amp, 226, 336)} className="toy-wave out" />
        <g transform="translate(390 100)" className={amp > 10 ? 'toy-shake' : ''}><path d="M-34,-18 h20 l30,-28 v92 l-30,-28 h-20 z" className="toy-cone" />{amp > 10 && <path d="M28,-20 q14,20 0,40 M42,-32 q22,32 0,64" className="toy-wave out" />}</g>
      </Stage>
    </Toy>
  );
}

// ---------------------------------------------------------------- 4-3 / 10-1: a batch of chips
const N = 30;
function BatchToy({ arrange }: { arrange: boolean }) {
  const { L: tr } = useT();
  const [size, setSize] = useState(0);
  const [mid, setMid] = useState(false);
  const [batch, setBatch] = useState(0);
  const [made, setMade] = useState<{ x: number; ok: boolean }[]>([]);
  const [n, setN] = useState(0);
  const lim = 6;
  const run = () => {
    const b = batch + 1, shift = arrange && !mid ? 7 : 0;
    setBatch(b); setN(0);
    setMade(Array.from({ length: N }, (_, i) => { const x = luck(b, i, AREAS[size]) + shift; return { x, ok: Math.abs(x) <= lim }; }));
  };
  useEffect(() => {
    if (n >= made.length) return;
    const id = setTimeout(() => { setN(n + 1); if (n % 3 === 0) sfx.place(); }, reduced() ? 0 : 45);
    return () => clearTimeout(id);
  }, [n, made]);
  const reset = () => { setMade([]); setN(0); };
  const done = made.length > 0 && n >= made.length, good = made.slice(0, n).filter((m) => m.ok).length;
  const need = arrange ? 27 : 29;
  // stack the chips in 1 mV bins
  const stack: Record<number, number> = {};
  const dots = made.slice(0, n).map((m) => { const bin = Math.max(-17, Math.min(17, Math.round(m.x))); const k = stack[bin] = (stack[bin] ?? 0) + 1; return { ...m, cx: 240 + bin * 12.6, cy: 168 - k * 13 }; });
  const say = !made.length ? L('每一格是一顆晶片。綠色能賣，紅色回收。', 'Each square is a chip. Green ones sell, red ones get scrapped.')
    : !done ? L('生產中……', 'Baking…')
      : good >= need ? L(`能賣 ${good} 顆。老闆請喝飲料。`, `${good} for sale. Drinks are on the boss.`)
        : arrange && !mid ? L(`能賣 ${good} 顆。全部歪向同一邊，是排法的問題。`, `${good} for sale. They all lean one way: blame the arrangement.`)
          : L(`能賣 ${good} 顆。散太開了，做大一點。`, `${good} for sale. Too scattered. Make them bigger.`);
  return (
    <Toy won={done && good >= need} say={say} label={L('一批晶片落在合格範圍內外', 'A batch of chips landing inside or outside the limits')} controls={<>
      <Knob label={L('電晶體大小', 'Transistor size')} n={AREAS.length} i={size} set={(k) => { setSize(k); reset(); }} lo={L('小', 'small')} hi={L('大', 'big')} shown={`${AREAS[size]}×`} />
      {arrange && <button aria-pressed={mid} onClick={() => { setMid(!mid); reset(); }}><span className="toy-order">{(mid ? 'OOROO' : 'ROOOO').split('').map((c, i) => <i key={i} className={c}>{c}</i>)}</span> {tr(L('換排法', 'Rearrange'))}</button>}
      <button className="primary" disabled={made.length > 0 && !done} onClick={run}>{tr(L(`做 ${N} 顆`, `Make ${N}`))}</button>
    </>}>
      <Stage>
        <rect x={240 - 82} y={10} width={164} height={160} className="toy-zone" />
        <path d="M20,170 H460" className="toy-road thin" />
        <text x={240} y={190} textAnchor="middle" className="toy-axis">{tr(L('合格', 'pass'))}</text>
        <text x={70} y={190} textAnchor="middle" className="toy-axis">{tr(L('太低', 'too low'))}</text><text x={410} y={190} textAnchor="middle" className="toy-axis">{tr(L('太高', 'too high'))}</text>
        {dots.map((d, i) => <rect key={`${batch}-${i}`} x={d.cx - 5.5} y={d.cy} width={11} height={11} rx={2} className={`toy-chip ${d.ok ? 'ok' : 'bad'}`} />)}
      </Stage>
    </Toy>
  );
}
export const LotToy = () => <BatchToy arrange={false} />;
export const YieldToy = () => <BatchToy arrange />;

// ---------------------------------------------------------------- 5-2: a message under the noise
export function RadioToy() {
  const { L: tr, lang } = useT();
  const [i, setI] = useState(0);
  const cv = useRef<HTMLCanvasElement>(null);
  const area = 2 ** i, noise = 4 / Math.sqrt(area), clear = noise < 0.8;
  const words = lang === 'en' ? 'ANYONE LISTENING?' : '有人在聽嗎';
  useEffect(() => {
    const c = cv.current, g = c?.getContext('2d', { willReadFrequently: true });
    if (!c || !g) return;
    const W = c.width, H = c.height;
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `700 ${lang === 'en' ? 17 : 32}px system-ui, sans-serif`; g.fillText(words, W / 2, H / 2 + 1);
    const src = g.getImageData(0, 0, W, H), img = g.createImageData(W, H);
    const draw = () => {
      for (let p = 0; p < src.data.length; p += 4) {
        const v = Math.max(0, Math.min(1, 0.12 + 0.55 * src.data[p] / 255 + (Math.random() - 0.5) * noise));
        img.data[p] = 20 + 60 * v; img.data[p + 1] = 34 + 205 * v; img.data[p + 2] = 36 + 130 * v; img.data[p + 3] = 255;
      }
      g.putImageData(img, 0, 0);
    };
    draw();
    if (reduced()) return;
    const id = setInterval(draw, 80);
    return () => clearInterval(id);
  }, [noise, words, lang]);
  const say = clear ? L('聽到了。有人在問話。', 'Got it. Someone is asking something.') : i > 1 ? L('好像有字……再大一點。', 'There might be words… a bit bigger.') : L('只有沙沙聲。電晶體太小了。', 'Nothing but static. The transistor is too small.');
  return (
    <Toy won={clear} say={say} label={L('雜訊底下藏著一句話', 'A sentence hidden under noise')} controls={
      <Knob label={L('電晶體大小', 'Transistor size')} n={7} i={i} set={setI} lo={L('小', 'small')} hi={L('大', 'big')} shown={`${area}×`} />}>
      <canvas ref={cv} width={192} height={72} className="toy-screen" />
      <span className="sr-only">{clear ? tr(L(words, words)) : ''}</span>
    </Toy>
  );
}

// ---------------------------------------------------------------- 6-2b: be the regulator
export function HoldToy() {
  const { L: tr } = useT();
  const [valve, setValve] = useState(50);
  const [auto, setAuto] = useState(false);
  const [view, setView] = useState({ v: 1.2, held: 0, load: 0.5 });
  const [won, setWon] = useState(false);
  const s = useRef({ v: 1.2, held: 0, load: 0.5, next: 1.5, last: 0, valve: 50, auto: false });
  s.current.valve = valve; s.current.auto = auto;
  useEffect(() => {
    const id = setInterval(() => {
      const c = s.current, now = performance.now() / 1000, dt = Math.min(0.1, c.last ? now - c.last : 0.05);
      c.last = now; c.next -= dt;
      if (c.next <= 0) { c.load = c.load > 0.5 ? 0.15 + Math.random() * 0.25 : 0.6 + Math.random() * 0.3; c.next = c.auto ? 0.9 : 1.6 + Math.random() * 0.8; }
      if (c.auto) { c.valve += (c.load * 100 - c.valve) * Math.min(1, dt * 14); setValve(c.valve); }
      c.v += (1.2 + (c.valve / 100 - c.load) * 0.9 - c.v) * Math.min(1, dt * 5);
      const ok = Math.abs(c.v - 1.2) <= 0.1;
      if (ok) c.held += dt;
      if (c.held >= 6) setWon(true);
      setView({ v: c.v, held: c.held, load: c.load });
    }, 50);
    return () => clearInterval(id);
  }, []);
  const ok = Math.abs(view.v - 1.2) <= 0.1, y = 100 - Math.max(-0.42, Math.min(0.42, view.v - 1.2)) * 210;
  const say = auto ? L('放大器接手了。它沒有抱怨。', 'The amplifier took over. No complaints so far.')
    : won ? L('撐了 6 秒。手痠了吧？叫放大器來。', 'You held it for 6 seconds. Tired? Call the amplifier.')
      : ok ? L(`撐住！${Math.floor(view.held)} / 6 秒`, `Hold it! ${Math.floor(view.held)} / 6 s`)
        : view.v < 1.2 ? L('處理器在喊餓。閥門開大！', 'The processor is starving. Open the valve!') : L('太高了，要燒了。閥門關小！', 'Too high, it\'ll fry. Close the valve!');
  return (
    <Toy won={won} say={say} label={L('一個忽高忽低的電壓和一道閥門', 'A voltage that keeps jumping, and a valve')} controls={<>
      <Knob label={L('閥門', 'Valve')} n={101} i={Math.round(valve)} set={(k) => { setAuto(false); setValve(k); }} lo={L('關', 'shut')} hi={L('開', 'open')} shown={`${Math.round(valve)}%`} />
      {(won || auto) && <button className="primary" onClick={() => setAuto(!auto)}>{tr(auto ? L('我再試一次', 'Let me try again') : L('叫放大器來', 'Call the amplifier'))}</button>}
    </>}>
      <Stage>
        <rect x={40} y={79} width={220} height={42} className="toy-zone" />
        <text x={46} y={74} className="toy-axis">1.2 V ± 0.1</text>
        <path d="M40,14 V186" className="toy-road thin" />
        <g style={{ transform: `translateY(${y}px)` }}><path d="M40,0 H230" className={`toy-level${ok ? '' : ' off'}`} /><circle cx={230} cy={0} r={11} className={`toy-ball${ok ? '' : ' off'}`} /></g>
        <text x={258} y={28} className="toy-big" >{view.v.toFixed(2)} V</text>
        <g transform="translate(390 104)"><rect x={-52} y={-52} width={104} height={104} rx={12} className="toy-body h" /><Face x={0} y={-8} s={1.7} mood={!ok ? (view.v < 1.2 ? 'worried' : 'dead') : view.load > 0.5 ? 'happy' : 'asleep'} /></g>
        <text x={390} y={182} textAnchor="middle" className="toy-axis">{tr(view.load > 0.5 ? L('忙，吃很多電', 'busy, eating a lot') : L('在休息', 'resting'))}</text>
      </Stage>
    </Toy>
  );
}

// ---------------------------------------------------------------- 7-2: stairs between layers
export function StairsToy() {
  const { L: tr } = useT();
  const [at, setAt] = useState(0); // 0 diff, 1 li1, 2 met1
  const [slip, setSlip] = useState(0);
  const need = ['licon', 'mcon'][at];
  const go = (s: string) => { if (s === need) { setAt(at + 1); setSlip(0); sfx.ding(at); } else { setSlip(slip + 1); sfx.fail(); } };
  const say = at === 2 ? L('到三樓了。燈亮了。', 'Third floor. Lights on.')
    : slip ? L(at === 0 ? '滑下來了。要去 li1，樓梯叫什麼？名字有寫。' : '滑下來了。這次要去金屬那層。', at === 0 ? 'Slipped. You\'re going to li1. What would its stairs be called?' : 'Slipped. This time you\'re going to metal.')
      : at === 0 ? L('電在一樓。選一座樓梯上去。', 'The current is on the ground floor. Pick some stairs.') : L('二樓到了。再一座。', 'Second floor. One more.');
  const floors: [string, string][] = [['diff', 'n'], ['li1', 'p'], ['met1', 'm']];
  return (
    <Toy won={at === 2} say={say} label={L('三層樓和兩座樓梯', 'Three floors and two staircases')} controls={at < 2
      ? (at === 0 ? ['mcon', 'licon'] : ['licon', 'mcon']).map((s) => <button key={s} onClick={() => go(s)}><code>{s}</code></button>)
      : <button onClick={() => { setAt(0); setSlip(0); }}>{tr(L('再爬一次', 'Climb again'))}</button>}>
      <Stage>
        {floors.map(([name, c], i) => <g key={name}><rect x={70} y={168 - i * 58} width={340} height={20} rx={3} className={`toy-floor ${c}`} /><text x={420} y={183 - i * 58} className="toy-label">{name}</text><text x={58} y={183 - i * 58} textAnchor="end" className="toy-axis">{i + 1}F</text></g>)}
        {[0, 1].map((i) => at > i && <rect key={i} x={200 + i * 60} y={130 - i * 58} width={26} height={38} className="toy-stair" />)}
        <g key={slip} className={slip ? 'toy-slip' : ''}><g style={{ transform: `translate(${150 + at * 75}px, ${150 - at * 58}px)`, transition: 'transform .35s' }}><circle r={17} className="toy-ball" /><Face x={0} y={-3} s={0.8} mood={at === 2 ? 'happy' : slip ? 'worried' : 'ok'} /></g></g>
      </Stage>
    </Toy>
  );
}

// ---------------------------------------------------------------- 8-2: too close to the wall
export function WallToy() {
  const [i, setI] = useState(2);
  const d = i * 0.1, dv = wallShift(d), k = Math.min(1, dv / 25), ok = dv <= 2;
  const say = ok ? L(`偏 ${dv.toFixed(1)} mV。離牆遠了，正常了。`, `Off by ${dv.toFixed(1)} mV. Away from the wall, back to normal.`)
    : dv > 10 ? L(`偏 ${dv.toFixed(0)} mV。貼著牆，怪怪的。`, `Off by ${dv.toFixed(0)} mV. Hugging the wall and acting strange.`) : L(`偏 ${dv.toFixed(1)} mV。好一點了。`, `Off by ${dv.toFixed(1)} mV. Getting better.`);
  return (
    <Toy won={ok} say={say} label={L('一顆電晶體和井的牆', 'A transistor and the wall of its well')} controls={
      <Knob label={L('離牆', 'From the wall')} n={26} i={i} set={setI} lo={L('貼著', 'touching')} hi={L('很遠', 'far')} shown={`${d.toFixed(1)} µm`} />}>
      <Stage>
        <rect x={60} y={20} width={380} height={160} rx={6} className="toy-well" />
        <rect x={48} y={14} width={16} height={172} className="toy-wall" />
        {[40, 75, 110, 145].map((y, j) => <path key={y} d={`M66,${y} l${26 + 10 * (j % 2)},${j % 2 ? 9 : -7}`} className="toy-scatter" />)}
        <g style={{ transform: `translate(${112 + d * 104}px, 100px) rotate(${-24 * k}deg) skewX(${20 * k}deg)`, transition: 'transform .12s' }}>
          <rect x={-40} y={-28} width={80} height={56} rx={5} className="toy-floor n" /><rect x={-10} y={-44} width={20} height={88} rx={2} className="toy-gate" />
          <Face x={0} y={-6} s={1.5} mood={ok ? 'happy' : dv > 10 ? 'dead' : 'worried'} />
        </g>
      </Stage>
    </Toy>
  );
}

// ---------------------------------------------------------------- 9-1: three roads
export function RaceToy() {
  const { L: tr } = useT();
  const [pick, setPick] = useState<number | null>(null);
  const [go, setGo] = useState(false);
  const [end, setEnd] = useState(false);
  const times = ROADS.map((_, i) => roadTime(i)), best = Math.min(...times), win = times.indexOf(best);
  const secs = times.map((t) => Math.min(14, 1.1 * t / best));
  const start = (i: number) => { setPick(i); setEnd(false); setGo(true); sfx.check(); };
  useEffect(() => { if (!go) return; const id = setTimeout(() => { setEnd(true); if (pick === win) sfx.ding(2); else sfx.fail(); }, 1000 * (secs[win] + 0.5)); return () => clearTimeout(id); }, [go]); // eslint-disable-line react-hooks/exhaustive-deps
  const names = [L('li1', 'li1'), L('細的 met1', 'thin met1'), L('超寬的 met1', 'very wide met1')];
  const say = !go ? L('訊號要跑 200 µm。你押哪一條？', 'The signal has 200 µm to run. Place your bet.')
    : !end ? L('跑！', 'Go!')
      : pick === win ? L('押中了。超寬的光把自己裝滿就輸了，li1 還在路上。', 'You called it. The wide one was busy filling itself, and li1 is still out there.')
        : L('細的 met1 贏了。超寬的要先把自己裝滿，li1 還在路上。', 'Thin met1 won. The wide one has to fill itself first, and li1 is still out there.');
  return (
    <Toy won={end} say={say} label={L('三條導線賽跑', 'Three wires in a race')} controls={go && end
      ? <button onClick={() => { setGo(false); setEnd(false); setPick(null); }}>{tr(L('重跑', 'Run again'))}</button>
      : ROADS.map((r, i) => <button key={r.id} disabled={go} aria-pressed={pick === i} onClick={() => start(i)}>{tr(names[i])}</button>)}>
      <Stage>
        {ROADS.map((r, i) => {
          const y = 40 + i * 58, h = [12, 7, 34][i];
          return (
            <g key={r.id}>
              <rect x={90} y={y - h / 2} width={330} height={h} rx={2} className={`toy-floor ${i ? 'm' : 'p'}`} />
              <text x={74} y={y + 5} textAnchor="end" className="toy-label small">{tr(names[i])}</text>
              <g className={`toy-runner${go ? ' go' : ''}`} style={go ? { transitionDuration: `${secs[i]}s` } : undefined}><circle cx={92} cy={y} r={13} className="toy-ball" /><Face x={92} y={y - 2} s={0.6} mood={end && i !== win ? 'worried' : 'ok'} /></g>
            </g>
          );
        })}
        <path d="M424,14 V186" className="toy-finish" />
      </Stage>
    </Toy>
  );
}

export const TOYS = {
  'toy-led': LedToy, 'toy-lanes': LanesToy, 'toy-hiss': HissToy, 'toy-voice': VoiceToy, 'toy-lamps': LampsToy, 'toy-shadow': ShadowToy,
  'toy-batch': LotToy, 'toy-radio': RadioToy, 'toy-hold': HoldToy, 'toy-stairs': StairsToy, 'toy-wall': WallToy, 'toy-race': RaceToy, 'toy-yield': YieldToy,
};

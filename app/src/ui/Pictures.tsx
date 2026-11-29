// Pictures for the tutorial cards that used to be text only. Same visual rules as the concept stories:
// big shapes, a few strong colours that mean the same thing everywhere (blue = voltage, orange = current,
// green = resistance or "good", red = "bad"), and motion only where it explains something.
import { useMemo, type ReactNode } from 'react';
import { useT, type Localized } from '../i18n';
import { findLevel } from '../levels';
import { demoSolution } from '../levels/demo';
import { circuitToSchematic } from '../levels/autoplace';
import type { Level } from '../levels/types';
import { SchematicDrawing } from './StaticSchematic';

const L = (zh: string, en: string): Localized => ({ 'zh-TW': zh, en });

function Pic({ children, label, h = 180 }: { children: ReactNode; label: Localized; h?: number }) {
  const { L: tr } = useT();
  return <svg viewBox={`0 0 400 ${h}`} className="pic" role="img" aria-label={tr(label)}>{children}</svg>;
}
function T({ x, y, c, hue, size, anchor = 'middle' }: { x: number; y: number; c: string; hue?: string; size?: number; anchor?: 'start' | 'middle' | 'end' }) {
  return <text x={x} y={y} textAnchor={anchor} className={`pic-t${hue ? ` hue-${hue}` : ''}`} style={size ? { fontSize: size } : undefined}>{c}</text>;
}
const useTr = () => useT().L;

// ---------------------------------------------------------------- the editor screen (0-0)
export function PicEditor() {
  const tr = useTr();
  const boxes: [number, number, number, number, Localized, string][] = [
    [10, 10, 380, 26, L('工具列', 'Toolbar'), 'a'], [10, 42, 90, 128, L('任務', 'Brief'), 'b'], [106, 42, 210, 88, L('畫布', 'Canvas'), 'c'],
    [322, 42, 68, 128, L('零件', 'Parts'), 'a'], [106, 136, 210, 34, L('模擬結果', 'Results'), 'b'],
  ];
  return (
    <Pic label={L('編輯器的五個區域', 'The five areas of the editor')}>
      {boxes.map(([x, y, w, h, t, hue], i) => (
        <g key={i} className="pic-area" style={{ animationDelay: `${i * 0.9}s` }}>
          <rect x={x} y={y} width={w} height={h} rx={6} className={`pic-box hue-${hue}`} />
          <T x={x + w / 2} y={y + h / 2 + 5} c={tr(t)} hue={hue} />
        </g>
      ))}
    </Pic>
  );
}

// ---------------------------------------------------------------- unit prefixes (0-1, b-2)
export function PicPrefix() {
  const steps = ['p', 'n', 'µ', 'm', '1', 'k', 'M', 'G'];
  return (
    <Pic label={L('單位字首的階梯：每一階差 1000 倍', 'The prefix ladder: each step is 1000 times')} h={150}>
      {steps.map((s, i) => (
        <g key={s}>
          <rect x={14 + i * 47} y={110 - i * 11} width={40} height={30 + i * 11} rx={4} className={`pic-box hue-${i < 4 ? 'a' : i === 4 ? 'c' : 'b'}`} />
          <T x={34 + i * 47} y={132} c={s} size={20} />
          {i < steps.length - 1 && <T x={58 + i * 47} y={96 - i * 11} c="×1000" size={9} />}
        </g>
      ))}
      <circle r={7} className="pic-dot hue-b"><animateMotion dur="6s" repeatCount="indefinite" path="M34 100 L363 23" /></circle>
    </Pic>
  );
}

// ---------------------------------------------------------------- series and parallel (0-3)
export function PicSeries() {
  const tr = useTr();
  const dots = (path: string, dur: number, n = 4) => Array.from({ length: n }, (_, i) => (
    <circle key={i} r={5} className="pic-dot hue-b"><animateMotion dur={`${dur}s`} begin={`${-(i * dur) / n}s`} repeatCount="indefinite" path={path} /></circle>
  ));
  return (
    <Pic label={L('串聯是排隊，並聯是多開一條路', 'Series is a queue, parallel is an extra lane')}>
      <T x={100} y={20} c={tr(L('串聯：一個接一個', 'Series: one after another'))} />
      <path d="M20 60 H180" className="pic-wire" />
      <rect x={45} y={50} width={40} height={20} rx={4} className="pic-box hue-c" /><rect x={115} y={50} width={40} height={20} rx={4} className="pic-box hue-c" />
      {dots('M20 60 H180', 4)}
      <T x={100} y={100} c="R = R₁ + R₂" hue="c" size={16} />
      <T x={100} y={122} c={tr(L('更難通過 → 電流變小', 'harder to pass → less current'))} size={12} />
      <T x={300} y={20} c={tr(L('並聯：多開一條路', 'Parallel: an extra lane'))} />
      <path d="M220 70 H240 V45 H360 V70 H380 M240 70 V95 H360 V70" className="pic-wire" />
      <rect x={280} y={35} width={40} height={20} rx={4} className="pic-box hue-c" /><rect x={280} y={85} width={40} height={20} rx={4} className="pic-box hue-c" />
      {dots('M240 45 H360', 2)}{dots('M240 95 H360', 2)}
      <T x={300} y={140} c="R = R₁R₂ ÷ (R₁ + R₂)" hue="c" size={15} />
      <T x={300} y={162} c={tr(L('比最小那顆還小 → 電流變大', 'below the smallest → more current'))} size={12} />
    </Pic>
  );
}

// ---------------------------------------------------------------- dB ladder (1-3, b-5)
export function PicDb() {
  const rows: [string, string, number][] = [['×100', '+40 dB', 4], ['×10', '+20 dB', 3], ['×1', '0 dB', 2], ['×0.1', '−20 dB', 1], ['×0.01', '−40 dB', 0]];
  return (
    <Pic label={L('dB 的階梯：每 10 倍是 20 dB', 'The dB ladder: every ×10 is 20 dB')} h={170}>
      {rows.map(([x, db, i], k) => (
        <g key={x} className="pic-step" style={{ animationDelay: `${k * 0.4}s` }}>
          <rect x={60} y={10 + k * 31} width={20 + i * 50} height={24} rx={4} className={`pic-box hue-${i >= 2 ? 'b' : 'a'}`} />
          <T x={50} y={27 + k * 31} c={x} anchor="end" size={14} />
          <T x={300} y={27 + k * 31} c={db} anchor="start" size={16} hue={i >= 2 ? 'b' : 'a'} />
        </g>
      ))}
    </Pic>
  );
}

// ---------------------------------------------------------------- band-pass (1-4)
export function PicBandpass() {
  const tr = useTr();
  const X = (f: number) => 30 + (f / 4) * 340; // f = log10 decade 0..4
  const hp = (f: number) => Math.min(1, 10 ** (f - 2.8));
  const lp = (f: number) => Math.min(1, 10 ** (3.3 - f));
  const curve = (g: (f: number) => number) => Array.from({ length: 81 }, (_, i) => { const f = i / 20; return `${X(f)},${140 - 110 * Math.max(0.02, g(f))}`; }).join(' ');
  return (
    <Pic label={L('高通加低通，留下中間一段', 'High-pass plus low-pass keeps the middle')} h={170}>
      <polygon points={`${curve((f) => hp(f) * lp(f))} ${X(4)},140 ${X(0)},140`} className="pic-fill hue-b" />
      <polyline points={curve(hp)} className="pic-line hue-a pic-draw" />
      <polyline points={curve(lp)} className="pic-line hue-c pic-draw" />
      <T x={X(1)} y={60} c={tr(L('高通擋低音', 'high-pass blocks lows'))} hue="a" size={12} />
      <T x={X(3.6)} y={60} c={tr(L('低通擋高音', 'low-pass blocks highs'))} hue="c" size={12} />
      <T x={X(3.05)} y={110} c={tr(L('通帶', 'pass band'))} hue="b" size={15} />
      <T x={X(0)} y={160} c="50 Hz" anchor="start" size={11} /><T x={X(3)} y={160} c="1 kHz" size={11} /><T x={X(4)} y={160} c="20 kHz" anchor="end" size={11} />
    </Pic>
  );
}

// ---------------------------------------------------------------- check valve (2-1)
export function PicValve() {
  const tr = useTr();
  return (
    <Pic label={L('單向閥：往前推得開，往回推不開', 'A check valve: opens forwards, stays shut backwards')}>
      <T x={100} y={22} c={tr(L('往前推：門打開', 'Push forwards: it opens'))} hue="c" />
      <rect x={20} y={70} width={160} height={40} className="pic-pipe" />
      <line x1={100} y1={70} x2={100} y2={110} className="pic-flap open" />
      {[0, 1, 2].map((i) => <circle key={i} r={6} className="pic-dot hue-b"><animateMotion dur="1.8s" begin={`${-i * 0.6}s`} repeatCount="indefinite" path="M25 90 H175" /></circle>)}
      <T x={300} y={22} c={tr(L('往回推：門關著', 'Push backwards: it stays shut'))} hue="d" />
      <rect x={220} y={70} width={160} height={40} className="pic-pipe" />
      <line x1={300} y1={70} x2={300} y2={110} className="pic-flap" />
      {[0, 1].map((i) => <circle key={i} r={6} className="pic-dot hue-b"><animateMotion dur="1.4s" begin={`${-i * 0.7}s`} repeatCount="indefinite" path="M375 90 H306" /></circle>)}
      <T x={200} y={150} c={tr(L('而且要先推過約 0.6 V 的彈簧，門才會開', 'and the spring needs about 0.6 V before it opens'))} size={13} />
    </Pic>
  );
}

// ---------------------------------------------------------------- 60 mV → ×10 (2-1)
export function PicExpo() {
  return (
    <Pic label={L('每多 60 mV，電流變 10 倍', 'Every 60 mV more, ten times the current')} h={170}>
      {[0, 1, 2, 3].map((i) => {
        const h = [4, 13, 40, 122][i];
        return (
          <g key={i} className="pic-step" style={{ animationDelay: `${i * 0.5}s` }}>
            <rect x={40 + i * 90} y={150 - h} width={56} height={h} rx={4} className="pic-box hue-b" />
            <T x={68 + i * 90} y={145 - h} c={`×${10 ** i}`} hue="b" size={14} />
            <T x={68 + i * 90} y={166} c={`+${i * 60} mV`} hue="a" size={12} />
          </g>
        );
      })}
    </Pic>
  );
}

// ---------------------------------------------------------------- sluice gate (2-2)
export function PicSluice() {
  const tr = useTr();
  return (
    <Pic label={L('MOSFET 像水閘', 'A MOSFET is a sluice gate')}>
      <rect x={20} y={80} width={150} height={60} className="pic-water hue-a" />
      <rect x={230} y={110} width={150} height={30} className="pic-water hue-a" />
      <rect x={170} y={40} width={60} height={100} className="pic-wall" />
      <rect x={180} y={30} width={40} height={100} rx={3} className="pic-gate" />
      {[0, 1, 2].map((i) => <circle key={i} r={6} className="pic-dot hue-b"><animateMotion dur="2s" begin={`${-i * 0.66}s`} repeatCount="indefinite" path="M120 125 H330" /></circle>)}
      <line x1={200} y1={30} x2={200} y2={14} className="pic-handle" />
      <T x={210} y={22} c={tr(L('閘極 G：把手', 'Gate G: the handle'))} hue="a" anchor="start" size={13} />
      <T x={95} y={160} c={tr(L('汲極 D', 'Drain D'))} size={13} /><T x={305} y={160} c={tr(L('源極 S', 'Source S'))} size={13} />
      <T x={95} y={70} c={tr(L('把手超過 Vth 才會開', 'opens past Vth'))} size={12} />
    </Pic>
  );
}

// ---------------------------------------------------------------- the square law curve (2-3)
export function PicParabola() {
  const X = (v: number) => 40 + v * 100, Y = (i: number) => 150 - i * 14;
  const pts = Array.from({ length: 31 }, (_, k) => { const v = k / 10; return `${X(v)},${Y(v * v)}`; }).join(' ');
  return (
    <Pic label={L('電流和 Vov 的平方成正比', 'Current grows with Vov squared')} h={170}>
      <line x1={40} x2={360} y1={150} y2={150} className="pic-axis" /><line x1={40} x2={40} y1={10} y2={150} className="pic-axis" />
      <polyline points={pts} className="pic-line hue-b pic-draw" />
      {[1, 2, 3].map((v) => (
        <g key={v}>
          <line x1={X(v)} x2={X(v)} y1={150} y2={Y(v * v)} className="pic-guide" />
          <circle cx={X(v)} cy={Y(v * v)} r={6} className="pic-dot hue-b" />
          <T x={X(v)} y={166} c={`Vov ${v}`} hue="a" size={12} />
          <T x={X(v) - 12} y={Y(v * v) - 6} c={`I ${v * v}`} hue="b" size={13} anchor="end" />
        </g>
      ))}
    </Pic>
  );
}

// ---------------------------------------------------------------- ideal vs real (2-4)
export function PicReal() {
  const tr = useTr();
  const X = (v: number) => 40 + v * 110, Y = (i: number) => 150 - i * 15;
  const ideal = Array.from({ length: 31 }, (_, k) => { const v = k / 10; return `${X(v)},${Y(v * v)}`; }).join(' ');
  const real = Array.from({ length: 31 }, (_, k) => { const v = k / 10; return `${X(v)},${Y((v * v) / (1 + 0.45 * v))}`; }).join(' ');
  return (
    <Pic label={L('理想平方律和真實電晶體的差別', 'The ideal square law versus a real transistor')} h={180}>
      <line x1={40} x2={380} y1={150} y2={150} className="pic-axis" />
      <polyline points={ideal} className="pic-line hue-a dashed" />
      <polyline points={real} className="pic-line hue-b" />
      <T x={390} y={20} c={tr(L('理想（手算）', 'ideal (by hand)'))} hue="a" anchor="end" size={13} />
      <T x={390} y={88} c={tr(L('真實（SKY130 模擬）', 'real (SKY130 sim)'))} hue="b" anchor="end" size={13} />
      <T x={200} y={174} c={tr(L('手算抓方向，模擬算準確', 'Hand maths for direction, simulation for accuracy'))} size={12} />
    </Pic>
  );
}

// ---------------------------------------------------------------- current mirror (3-1)
export function PicMirror() {
  const tr = useTr();
  const dots = (x: number, n: number, dur: number) => Array.from({ length: n }, (_, i) => (
    <circle key={i} r={5} className="pic-dot hue-b"><animateMotion dur={`${dur}s`} begin={`${-(i * dur) / n}s`} repeatCount="indefinite" path={`M${x} 20 V150`} /></circle>
  ));
  return (
    <Pic label={L('電流鏡：左邊讀、右邊印', 'A current mirror: read on the left, print on the right')}>
      <rect x={70} y={70} width={60} height={40} rx={4} className="pic-box hue-c" /><rect x={260} y={70} width={60} height={40} rx={4} className="pic-box hue-c" />
      <path d="M130 90 H260" className="pic-wire hue-a" />
      <T x={195} y={84} c={tr(L('同一個閘極電壓', 'the same gate voltage'))} hue="a" size={12} />
      <path d="M100 20 V150 M290 20 V150" className="pic-wire" />
      {dots(100, 3, 2)}{dots(290, 3, 2)}
      <T x={100} y={170} c={tr(L('讀：參考電流', 'read: the reference'))} size={13} />
      <T x={290} y={170} c={tr(L('印：一模一樣', 'print: an exact copy'))} size={13} />
    </Pic>
  );
}

// ---------------------------------------------------------------- bias plus wiggle (3-2)
export function PicBias() {
  const tr = useTr();
  return (
    <Pic label={L('偏壓加上小訊號', 'A bias plus a small signal')}>
      <g transform="translate(90 100)">
        <circle r={46} className="pic-dial" />
        <g className="pic-wiggle"><line y2={-40} className="pic-handle" /></g>
        <T x={14} y={70} c={tr(L('把手轉到半開，再輕輕搖', 'set the knob half open, then wiggle'))} size={12} />
      </g>
      <path d="M180 100 H215" className="pic-wire" /><T x={198} y={92} c="→" size={18} />
      <path className="pic-line hue-b" d={`M230 100 ${Array.from({ length: 41 }, (_, k) => `L${230 + k * 4},${100 - 45 * Math.sin((k / 40) * 4 * Math.PI)}`).join(' ')}`} />
      <T x={310} y={170} c={tr(L('電流跟著大幅擺動', 'the current swings widely'))} hue="b" size={12} />
    </Pic>
  );
}

// ---------------------------------------------------------------- follower (3-3)
export function PicFollower() {
  const tr = useTr();
  const wave = (off: number) => Array.from({ length: 81 }, (_, k) => `${20 + k * 4.5},${off - 30 * Math.sin((k / 80) * 4 * Math.PI)}`).join(' ');
  return (
    <Pic label={L('源極跟著閘極走，像影子', 'The source follows the gate like a shadow')}>
      <g className="pic-scroll"><polyline points={wave(60)} className="pic-line hue-a" /><polyline points={wave(120)} className="pic-line hue-b" /></g>
      <line x1={200} x2={200} y1={60} y2={120} className="pic-guide" />
      <T x={206} y={95} c="VGS" anchor="start" size={13} />
      <T x={30} y={22} c={tr(L('閘極（輸入）', 'gate (input)'))} hue="a" anchor="start" size={13} />
      <T x={30} y={172} c={tr(L('源極（輸出）：一樣的形狀，只差一個 VGS', 'source (output): the same shape, one VGS lower'))} hue="b" anchor="start" size={13} />
    </Pic>
  );
}

// ---------------------------------------------------------------- seesaw (4-1)
export function PicSeesaw() {
  const tr = useTr();
  return (
    <Pic label={L('差動對像蹺蹺板', 'A differential pair is a seesaw')}>
      <polygon points="200,150 180,175 220,175" className="pic-wall" />
      <g className="pic-tilt" style={{ transformOrigin: '200px 150px' }}>
        <rect x={60} y={144} width={280} height={10} rx={4} className="pic-box hue-c" />
        <circle cx={80} cy={130} r={14} className="pic-dot hue-a" /><circle cx={320} cy={130} r={14} className="pic-dot hue-a" />
        <T x={80} y={110} c="v+" hue="a" size={14} /><T x={320} y={110} c="v−" hue="a" size={14} />
      </g>
      <T x={200} y={30} c={tr(L('兩邊一樣重：平衡', 'equal weights: balanced'))} size={13} />
      <T x={200} y={52} c={tr(L('差一點點：整個倒向一邊', 'a small difference: it tips right over'))} hue="b" size={13} />
    </Pic>
  );
}

// ---------------------------------------------------------------- Monte Carlo histogram (4-3)
export function PicMc() {
  const tr = useTr();
  const bins = [1, 3, 7, 12, 15, 12, 7, 3, 1];
  return (
    <Pic label={L('Monte Carlo：很多顆晶片的偏移分佈', 'Monte Carlo: the spread of offsets over many chips')}>
      {bins.map((n, b) => Array.from({ length: n }, (_, k) => (
        <rect key={`${b}-${k}`} x={60 + b * 32} y={150 - (k + 1) * 9} width={28} height={7} rx={2} className="pic-box hue-b pic-drop" style={{ animationDelay: `${(b * 7 + k) * 0.04}s` }} />
      )))}
      <line x1={60} x2={348} y1={151} y2={151} className="pic-axis" />
      <line x1={204} x2={204} y1={10} y2={151} className="pic-guide" />
      <T x={204} y={170} c={tr(L('0 mV：完美', '0 mV: perfect'))} size={12} />
      <T x={60} y={170} c="−" size={16} /><T x={348} y={170} c="+" size={16} />
      <T x={330} y={30} c={tr(L('每一格是一顆晶片', 'each block is one chip'))} size={12} />
    </Pic>
  );
}

// ---------------------------------------------------------------- noise (5-2)
export function PicNoise() {
  const tr = useTr();
  const noisy = useMemo(() => Array.from({ length: 121 }, (_, k) => {
    const x = Math.sin(k * 12.9898) * 43758.5453;
    return `${20 + k * 3},${110 - 12 * Math.sin((k / 120) * 4 * Math.PI) - 22 * (x - Math.floor(x) - 0.5)}`;
  }).join(' '), []);
  const clean = Array.from({ length: 121 }, (_, k) => `${20 + k * 3},${40 - 22 * Math.sin((k / 120) * 4 * Math.PI)}`).join(' ');
  return (
    <Pic label={L('大訊號不怕雜訊，小訊號會被淹沒', 'A big signal shrugs off noise; a small one drowns in it')} h={160}>
      <polyline points={clean} className="pic-line hue-a" />
      <polyline points={noisy} className="pic-line hue-d pic-jitter" />
      <T x={385} y={44} c={tr(L('大訊號', 'big signal'))} anchor="end" hue="a" size={12} />
      <T x={385} y={150} c={tr(L('小訊號 + 雜訊：嘶——', 'small signal + noise: hiss'))} anchor="end" hue="d" size={12} />
    </Pic>
  );
}
export function PicSpectrum() {
  const tr = useTr();
  return (
    <Pic label={L('雜訊頻譜：1/f 雜訊和熱雜訊', 'The noise spectrum: 1/f noise and thermal noise')} h={170}>
      <line x1={40} x2={380} y1={150} y2={150} className="pic-axis" /><line x1={40} x2={40} y1={10} y2={150} className="pic-axis" />
      <path d="M40 20 L200 100 H380" className="pic-line hue-d" />
      <path d="M40 20 L230 115" className="pic-line hue-b dashed" /><path d="M40 100 H380" className="pic-line hue-a dashed" />
      <T x={110} y={40} c={tr(L('1/f 雜訊：低頻很大，面積 W·L 越大越小', '1/f noise: big at low frequency, smaller with more area W·L'))} anchor="start" hue="b" size={11} />
      <T x={300} y={92} c={tr(L('熱雜訊：平的', 'thermal: flat'))} hue="a" size={12} />
      <line x1={200} x2={200} y1={100} y2={150} className="pic-guide" /><T x={200} y={166} c={tr(L('轉角頻率', 'corner'))} size={11} />
    </Pic>
  );
}

// ---------------------------------------------------------------- bandgap (6-1, 6-1a)
export function PicBandgap() {
  const tr = useTr();
  return (
    <Pic label={L('越熱越低加上越熱越高，得到一條平線', 'Falling plus rising makes a flat line')} h={182}>
      <line x1={40} x2={380} y1={150} y2={150} className="pic-axis" />
      <path d="M40 60 L380 120" className="pic-line hue-a" /><path d="M40 130 L380 70" className="pic-line hue-d" />
      <path d="M40 30 L380 30" className="pic-line hue-c" />
      <T x={380} y={22} c={tr(L('相加：Vref ≈ 1.2 V，平的！', 'sum: Vref ≈ 1.2 V, flat!'))} anchor="end" hue="c" size={14} />
      <T x={380} y={136} c={tr(L('① VEB：越熱越低（CTAT）', '① VEB: falls with heat (CTAT)'))} anchor="end" hue="a" size={12} />
      <T x={380} y={62} c={tr(L('② K × ΔVEB：越熱越高（PTAT）', '② K × ΔVEB: rises with heat (PTAT)'))} anchor="end" hue="d" size={12} />
      <T x={40} y={170} c="−40 °C" anchor="start" size={11} /><T x={380} y={170} c="125 °C" anchor="end" size={11} />
    </Pic>
  );
}

// ---------------------------------------------------------------- PTAT: 1 vs 8 (6-1b)
export function PicPtat() {
  const tr = useTr();
  return (
    <Pic label={L('同樣的電流分給 1 顆和 8 顆', 'The same current into 1 and into 8')}>
      <rect x={60} y={60} width={40} height={40} rx={4} className="pic-box hue-b" />
      <T x={80} y={130} c="Q1 × 1" size={14} /><T x={80} y={150} c={tr(L('擠：電流密度高', 'crowded: high density'))} hue="b" size={12} />
      {Array.from({ length: 8 }, (_, i) => <rect key={i} x={220 + (i % 4) * 36} y={50 + Math.floor(i / 4) * 36} width={30} height={30} rx={4} className="pic-box hue-b light" />)}
      <T x={286} y={140} c="Q2 × 8" size={14} /><T x={286} y={160} c={tr(L('鬆：密度只有 1/8，VEB 小一點', 'roomy: 1/8 the density, VEB a bit lower'))} hue="a" size={12} />
      <T x={200} y={24} c="ΔVEB = VT · ln 8 ≈ 54 mV" hue="d" size={15} />
    </Pic>
  );
}

// ---------------------------------------------------------------- load step (6-2)
export function PicLoadStep() {
  const tr = useTr();
  return (
    <Pic label={L('負載突然加大，輸出先掉再拉回', 'The load jumps; the output dips, then recovers')} h={170}>
      <path d="M30 140 H150 V100 H380" className="pic-line hue-b" />
      <T x={380} y={92} c={tr(L('負載電流 1 → 10 mA', 'load current 1 → 10 mA'))} anchor="end" hue="b" size={12} />
      <path d="M30 40 H150 C160 40 165 78 180 75 C200 72 210 45 230 42 C250 40 260 41 380 40" className="pic-line hue-a pic-draw" />
      <rect x={30} y={30} width={350} height={30} className="pic-band" />
      <T x={30} y={24} c={tr(L('輸出要待在綠色範圍（1.1–1.3 V）', 'the output must stay in the green band (1.1–1.3 V)'))} anchor="start" hue="c" size={12} />
      <T x={185} y={92} c={tr(L('掉下去', 'dips'))} hue="a" size={12} />
    </Pic>
  );
}

// ---------------------------------------------------------------- feedback loop (6-2b)
export function PicLoop() {
  const tr = useTr();
  const st: [number, number, Localized, string][] = [[200, 30, L('量：輸出多少？', 'Measure: what is the output?'), 'a'], [330, 110, L('比較：太高還太低？', 'Compare: too high or too low?'), 'b'], [70, 110, L('調整：開大或關小', 'Adjust: open or close the valve'), 'c']];
  return (
    <Pic label={L('負回授：量、比較、調整，一直循環', 'Negative feedback: measure, compare, adjust, round and round')}>
      <circle cx={200} cy={100} r={62} className="pic-ring" />
      <circle r={8} className="pic-dot hue-b"><animateMotion dur="4s" repeatCount="indefinite" path="M200 38 A62 62 0 1 1 199.9 38" /></circle>
      {st.map(([x, y, t, hue], i) => (
        <g key={i}>
          <rect x={x - 70} y={y - 16} width={140} height={28} rx={8} className={`pic-box hue-${hue}`} />
          <T x={x} y={y + 3} c={tr(t)} hue={hue} size={12} />
        </g>
      ))}
    </Pic>
  );
}

// ---------------------------------------------------------------- DRC and LVS (7-0)
export function PicDrcLvs() {
  const tr = useTr();
  return (
    <Pic label={L('DRC 查規則，LVS 查接法', 'DRC checks the rules, LVS checks the wiring')}>
      <T x={100} y={22} c="DRC" size={18} />
      <rect x={40} y={50} width={50} height={70} className="pic-box hue-a" /><rect x={96} y={50} width={50} height={70} className="pic-box hue-a" />
      <line x1={90} x2={96} y1={130} y2={130} className="pic-ruler" />
      <T x={93} y={150} c={tr(L('太近了 ✗', 'too close ✗'))} hue="d" size={13} />
      <T x={300} y={22} c="LVS" size={18} />
      <rect x={230} y={50} width={50} height={50} rx={4} className="pic-box hue-c" /><T x={255} y={80} c="layout" size={11} />
      <T x={300} y={80} c="=" size={22} />
      <rect x={320} y={50} width={50} height={50} rx={4} className="pic-box hue-c" /><T x={345} y={80} c={tr(L('電路圖', 'schematic'))} size={11} />
      <T x={300} y={130} c={tr(L('接法一模一樣 ✓', 'wired the same ✓'))} hue="c" size={13} />
    </Pic>
  );
}

// ---------------------------------------------------------------- the sloped race (8-1)
export function PicSlope() {
  const tr = useTr();
  return (
    <Pic label={L('斜坡上的賽跑不公平', 'A race on a slope is unfair')}>
      <polygon points="20,150 380,90 380,150" className="pic-fill hue-a" />
      <circle r={10} className="pic-dot hue-c"><animateMotion dur="3s" repeatCount="indefinite" path="M40 136 L360 84" /></circle>
      <circle r={10} className="pic-dot hue-d"><animateMotion dur="2s" repeatCount="indefinite" path="M360 96 L40 148" /></circle>
      <T x={120} y={40} c={tr(L('上坡：比較慢', 'uphill: slower'))} hue="c" size={13} />
      <T x={300} y={40} c={tr(L('下坡：比較快', 'downhill: faster'))} hue="d" size={13} />
      <T x={200} y={172} c={tr(L('晶圓上的製程也會這樣「斜」', 'process parameters slope across the wafer the same way'))} size={12} />
    </Pic>
  );
}

// ---------------------------------------------------------------- long wire (9-1)
export function PicLongPipe() {
  const tr = useTr();
  return (
    <Pic label={L('短線很快到，長線要等', 'A short wire arrives quickly; a long one makes you wait')}>
      <T x={20} y={40} c={tr(L('短線', 'short wire'))} anchor="start" size={13} />
      <rect x={90} y={30} width={80} height={14} className="pic-pipe" />
      <circle r={7} className="pic-dot hue-b"><animateMotion dur="0.8s" repeatCount="indefinite" path="M90 37 H170" /></circle>
      <T x={20} y={110} c={tr(L('長線', 'long wire'))} anchor="start" size={13} />
      <rect x={90} y={100} width={290} height={8} className="pic-pipe" />
      <circle r={5} className="pic-dot hue-b"><animateMotion dur="3.2s" repeatCount="indefinite" path="M90 104 H380" /></circle>
      <T x={235} y={145} c={tr(L('越長越細：電阻大；水管本身也要先填滿：電容', 'longer and thinner: more resistance; the pipe itself must fill first: capacitance'))} size={11} />
    </Pic>
  );
}

// ---------------------------------------------------------------- cookies (10-1)
export function PicCookies() {
  const tr = useTr();
  const cookies = Array.from({ length: 30 }, (_, i) => {
    const x = Math.sin(i * 78.233) * 43758.5453, r = x - Math.floor(x);
    const col = i % 10;
    return { i, bad: r > 0.86 || (col === 9 && r > 0.55), size: 11 + r * 3 };
  });
  const good = cookies.filter((c) => !c.bad).length;
  return (
    <Pic label={L('同一份食譜做出的餅乾也不完全一樣', 'Cookies from one recipe still differ')}>
      <rect x={10} y={20} width={330} height={110} className="pic-fill hue-d" style={{ opacity: 0.12 }} />
      {cookies.map((c) => (
        <circle key={c.i} cx={30 + (c.i % 10) * 32} cy={42 + Math.floor(c.i / 10) * 34} r={c.size} className={`pic-cookie${c.bad ? ' bad' : ''}`} />
      ))}
      <T x={350} y={75} c="🔥" anchor="start" size={22} />
      <T x={175} y={160} c={tr(L(`良率 = ${good} / 30 片合格（右邊比較熱：系統性；大小不一：隨機）`, `yield = ${good} / 30 good (hotter on the right: systematic; sizes vary: random)`))} size={12} />
    </Pic>
  );
}

// ---------------------------------------------------------------- DC and AC (b-4)
export function PicDcAc() {
  const tr = useTr();
  const sine = Array.from({ length: 161 }, (_, k) => `${20 + k * 4},${120 - 30 * Math.sin((k / 40) * 2 * Math.PI)}`).join(' ');
  return (
    <Pic label={L('直流是平的，交流會上下擺動', 'DC is flat; AC swings up and down')}>
      <line x1={20} x2={380} y1={45} y2={45} className="pic-line hue-a" />
      <T x={380} y={36} c={tr(L('直流 DC：電池，固定不變', 'DC: a battery, constant'))} anchor="end" hue="a" size={13} />
      <g className="pic-scroll"><polyline points={sine} className="pic-line hue-b" /></g>
      <T x={380} y={172} c={tr(L('交流 AC：聲音、無線電，一直擺動', 'AC: sound, radio, always swinging'))} anchor="end" hue="b" size={13} />
    </Pic>
  );
}

// ---------------------------------------------------------------- a level's own reference circuit
function RefSchematic({ id }: { id: string }) {
  const sch = useMemo(() => {
    const lv = findLevel(id) as Level | undefined;
    const sol = lv && 'solutions' in lv ? demoSolution(lv) : undefined;
    return lv && sol ? circuitToSchematic(sol.circuit, lv.start) : null;
  }, [id]);
  return sch ? <SchematicDrawing sch={sch} values height={220} /> : null;
}
export const Ref33 = () => <RefSchematic id="3-3" />;
export const Ref42 = () => <RefSchematic id="4-2" />;
export const Ref61 = () => <RefSchematic id="6-1" />;
export const Ref62 = () => <RefSchematic id="6-2" />;

export const PICTURES = {
  'pic-editor': PicEditor, 'pic-prefix': PicPrefix, 'pic-series': PicSeries, 'pic-db': PicDb, 'pic-bandpass': PicBandpass,
  'pic-valve': PicValve, 'pic-expo': PicExpo, 'pic-sluice': PicSluice, 'pic-parabola': PicParabola, 'pic-real': PicReal,
  'pic-mirror': PicMirror, 'pic-bias': PicBias, 'pic-follower': PicFollower, 'pic-seesaw': PicSeesaw, 'pic-mc': PicMc,
  'pic-noise': PicNoise, 'pic-spectrum': PicSpectrum, 'pic-bandgap': PicBandgap, 'pic-ptat': PicPtat, 'pic-loadstep': PicLoadStep,
  'pic-loop': PicLoop, 'pic-drclvs': PicDrcLvs, 'pic-slope': PicSlope, 'pic-longpipe': PicLongPipe, 'pic-cookies': PicCookies,
  'pic-dcac': PicDcAc, 'ref-3-3': Ref33, 'ref-4-2': Ref42, 'ref-6-1': Ref61, 'ref-6-2': Ref62,
} as const;
export type PictureName = keyof typeof PICTURES;

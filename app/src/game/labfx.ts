// The lab feels your circuit: after a simulation, the whole workbench acts out the result. An unstable amplifier
// shakes the room with its own damping, a regulator's droop dims the lights, a slow RC brings the power up slowly.
// The motion is computed from the simulated numbers, not scripted.
import type { Localized } from '../i18n';
import { L } from '../levels/build';
import { evaluate, interp, nodeRe, plotFor, xVector, type SimResult } from '../sim/measure';

export type LabFx =
  | { kind: 'shake'; ms: number; zeta: number; frames: number[]; say: Localized }   // displacement, −1…1
  | { kind: 'lights'; ms: number; frames: number[]; say: Localized }                // brightness, 1 = normal
  | { kind: 'climate'; ms: number; temps: number[]; volts: number[]; say: Localized };

const N = 90;
/** Damping ratio of a feedback amplifier from its phase margin (the textbook rule ζ ≈ PM / 100). */
export const dampingOf = (pm: number) => Math.max(-0.03, Math.min(1, pm / 100));

export function shake(pm: number): LabFx {
  const zeta = dampingOf(pm), ms = pm < 20 ? 3000 : 2200, w = 2 * Math.PI * 3.4;
  const frames = Array.from({ length: N + 1 }, (_, i) => {
    const s = (i / N) * (ms / 1000), hold = i / N > 0.88 ? (1 - i / N) / 0.12 : 1; // always comes to rest at the end
    return Math.max(-1, Math.min(1, Math.exp(-zeta * w * s) * Math.cos(w * Math.sqrt(1 - Math.min(0.99, zeta * zeta)) * s))) * hold;
  });
  const p = Math.round(pm);
  return { kind: 'shake', ms, zeta, frames, say: pm < 20 ? L(`相位邊限只有 ${p}°：你的放大器停不下來，整個實驗室跟著它晃！`, `Only ${p}° of phase margin: your amplifier cannot stop, and neither can the lab!`)
    : pm < 45 ? L(`相位邊限 ${p}°：晃了好幾下才停。還不夠穩。`, `${p}° of phase margin: it rings for a while before settling. Not steady yet.`)
    : L(`相位邊限 ${p}°：輕輕一晃就站穩了。`, `${p}° of phase margin: one gentle nudge, then steady.`) };
}

/** Moving average, so nothing flickers faster than about three times a second. */
function smooth(v: number[], ms: number): number[] {
  const r = Math.ceil((v.length * 170) / ms);
  return v.map((_, i) => { const a = v.slice(Math.max(0, i - r), i + r + 1); return a.reduce((s, x) => s + x, 0) / a.length; });
}
const sampled = (res: SimResult, node: string, from: number, to: number) => {
  const p = plotFor(res, 'tran')!;
  return Array.from({ length: N + 1 }, (_, i) => interp(xVector(p), nodeRe(p, node), from + ((to - from) * i) / N));
};

export function fxFor(levelId: string, res: SimResult): LabFx | null {
  try {
    if (levelId === '5-1' || levelId === '5-1b') {
      const pm = evaluate({ kind: 'ac_pm', node: 'out' }, res);
      return Number.isFinite(pm) ? shake(pm) : null;
    }
    if (levelId === '1-2') {
      const v = sampled(res, 'out', 0, 5e-3), end = v[N];
      return { kind: 'lights', ms: 2600, frames: smooth(v.map((x) => 0.06 + 0.94 * Math.max(0, Math.min(1, x))), 2600), say: end < 0.5 ? L('電來得太慢，實驗室還是黑的。', 'Power is arriving so slowly that the lab is still dark.') : L('開機了。房間亮起來的樣子，就是你的 RC 曲線。', 'Power on. The way the room brightens is your RC curve.') };
    }
    if (levelId === '6-2') {
      const v = sampled(res, 'out', 15e-6, 75e-6), low = Math.min(...v);
      // 1.2 V is normal light; 100 mV of droop is already half dark
      return { kind: 'lights', ms: 3000, frames: smooth(v.map((x) => Math.max(0.12, Math.min(1.45, 1 + (x - 1.2) * 5))), 3000), say: L(`聲音處理器忽然忙起來：電壓最低到 ${low.toFixed(3)} V，燈也跟著動。`, `The sound processor just got busy: the supply dips to ${low.toFixed(3)} V and the lights follow.`) };
    }
    const node = ({ '6-1': 'vref', '6-1a': 'e', '6-1b': 'c2' } as Record<string, string>)[levelId];
    if (node) {
      const p = plotFor(res, 'dc')!, x = xVector(p), y = nodeRe(p, node);
      const temps = Array.from({ length: N + 1 }, (_, i) => -40 + (165 * i) / N), volts = temps.map((T) => interp(x, y, T));
      const drift = Math.max(...volts) - Math.min(...volts);
      return { kind: 'climate', ms: 3400, temps, volts, say: levelId === '6-1' ? (drift < 0.02 ? L(`從冰庫到沙漠，基準電壓只動了 ${(drift * 1e3).toFixed(1)} mV。`, `From freezer to desert, your reference moved only ${(drift * 1e3).toFixed(1)} mV.`) : L(`從冰庫到沙漠，基準電壓漂了 ${(drift * 1e3).toFixed(0)} mV。尺會熱脹冷縮，就量不準了。`, `From freezer to desert, your reference drifted ${(drift * 1e3).toFixed(0)} mV. A ruler that stretches is no ruler.`)) : L('把整間實驗室從 −40 °C 加熱到 125 °C，看電壓怎麼走。', 'Heating the whole lab from −40 °C to 125 °C to see where the voltage goes.') };
    }
  } catch { /* the circuit is not complete enough to act out */ }
  return null;
}

// The in-game calculator: arithmetic with SPICE-style unit prefixes (10k, 2.2u, 1meg), and fill-in formulas
// that solve for whichever value is left blank.
import { parseSpice } from '../schematic/units';
import type { Localized } from '../i18n';

const L = (zh: string, en: string): Localized => ({ 'zh-TW': zh, en });

// ---------------------------------------------------------------- expressions

type Tok = { k: 'num'; v: number } | { k: 'op'; v: string } | { k: 'id'; v: string };

function tokenize(src: string): Tok[] {
  const s = src.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/π/g, ' pi ').replace(/Ω/g, '');
  const out: Tok[] = [];
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (/\s/.test(c)) { i++; continue; }
    const num = s.slice(i).match(/^(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?(meg|[tgkmuµnpf])?[a-zA-Z]*/i);
    if (num && /[\d.]/.test(c)) {
      const m = num[0].match(/^(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?(meg|[tgkmuµnpf])?/i)!;
      out.push({ k: 'num', v: parseSpice(m[0]) });
      i += num[0].length;
      continue;
    }
    const id = s.slice(i).match(/^[a-zA-Z_]+/);
    if (id) { out.push({ k: 'id', v: id[0].toLowerCase() }); i += id[0].length; continue; }
    if ('+-*/^(),'.includes(c)) { out.push({ k: 'op', v: c }); i++; continue; }
    throw new Error(`?${c}`);
  }
  return out;
}

const FUNCS: Record<string, (x: number) => number> = {
  sqrt: Math.sqrt, log: Math.log10, log10: Math.log10, ln: Math.log, exp: Math.exp, abs: Math.abs,
  sin: Math.sin, cos: Math.cos, tan: Math.tan,
};
const CONSTS: Record<string, number> = { pi: Math.PI, e: Math.E };

/** Evaluate an expression such as "1/(2*pi*10k*1n)". Throws on bad input. */
export function evaluate(src: string): number {
  const t = tokenize(src);
  let p = 0;
  const peek = () => t[p];
  const eat = (v: string) => { const x = t[p]; if (x?.k === 'op' && x.v === v) { p++; return true; } return false; };
  const expr = (): number => {
    let v = term();
    for (;;) { if (eat('+')) v += term(); else if (eat('-')) v -= term(); else return v; }
  };
  const term = (): number => {
    let v = unary();
    for (;;) {
      if (eat('*')) v *= unary();
      else if (eat('/')) v /= unary();
      else if (peek() && (peek().k === 'num' || peek().k === 'id' || (peek().k === 'op' && peek().v === '('))) v *= unary(); // 2pi, 3(4)
      else return v;
    }
  };
  const unary = (): number => (eat('-') ? -unary() : eat('+') ? unary() : power());
  const power = (): number => { const b = atom(); return eat('^') ? b ** unary() : b; };
  const atom = (): number => {
    const x = t[p++];
    if (!x) throw new Error('end');
    if (x.k === 'num') return x.v;
    if (x.k === 'op' && x.v === '(') { const v = expr(); if (!eat(')')) throw new Error(')'); return v; }
    if (x.k === 'id') {
      if (x.v in CONSTS) return CONSTS[x.v];
      const f = FUNCS[x.v];
      if (f) { if (!eat('(')) throw new Error('('); const v = expr(); if (!eat(')')) throw new Error(')'); return f(v); }
    }
    throw new Error(`?${x.v}`);
  };
  const v = expr();
  if (p !== t.length) throw new Error('rest');
  return v;
}

/** Like evaluate, but returns NaN instead of throwing. */
export const tryEvaluate = (s: string) => { try { return s.trim() ? evaluate(s) : NaN; } catch { return NaN; } };

// ---------------------------------------------------------------- fill-in formulas

export interface CalcVar { key: string; label: Localized; unit: string; signed?: boolean }
export interface CalcFormula {
  id: string;
  title: Localized;
  show: string;
  vars: CalcVar[];
  /** lhs − rhs: zero when the values agree. */
  f: (v: Record<string, number>) => number;
}

const V = (key: string, zh: string, en: string, unit: string, signed = false): CalcVar => ({ key, label: L(zh, en), unit, signed });

export const CALC: Record<string, CalcFormula> = {
  ohm: { id: 'ohm', title: L('歐姆定律', 'Ohm\'s law'), show: 'V = I × R', vars: [V('V', '電壓', 'Voltage', 'V'), V('I', '電流', 'Current', 'A'), V('R', '電阻', 'Resistance', 'Ω')], f: (v) => v.V - v.I * v.R },
  led: { id: 'led', title: L('限流電阻', 'Current-limiting resistor'), show: 'R = (Vs − Vd) ÷ I', vars: [V('Vs', '電源電壓', 'Supply', 'V'), V('Vd', '元件壓降', 'Drop across the part', 'V'), V('I', '電流', 'Current', 'A'), V('R', '電阻', 'Resistance', 'Ω')], f: (v) => v.R * v.I - (v.Vs - v.Vd) },
  parallel: { id: 'parallel', title: L('並聯電阻', 'Resistors in parallel'), show: 'R = R₁R₂ ÷ (R₁ + R₂)', vars: [V('R1', 'R₁', 'R₁', 'Ω'), V('R2', 'R₂', 'R₂', 'Ω'), V('R', '並聯後', 'Combined', 'Ω')], f: (v) => 1 / v.R - 1 / v.R1 - 1 / v.R2 },
  divider: { id: 'divider', title: L('分壓器', 'Voltage divider'), show: 'Vout = Vin × R₂ ÷ (R₁ + R₂)', vars: [V('Vin', '輸入電壓', 'Input', 'V'), V('R1', 'R₁（上）', 'R₁ (top)', 'Ω'), V('R2', 'R₂（接地）', 'R₂ (to ground)', 'Ω'), V('Vout', '輸出電壓', 'Output', 'V')], f: (v) => v.Vout * (v.R1 + v.R2) - v.Vin * v.R2 },
  tau: { id: 'tau', title: L('RC 時間常數', 'RC time constant'), show: 'τ = R × C', vars: [V('R', '電阻', 'Resistance', 'Ω'), V('C', '電容', 'Capacitance', 'F'), V('tau', '時間常數 τ', 'Time constant τ', 's')], f: (v) => v.tau - v.R * v.C },
  fc: { id: 'fc', title: L('RC 截止頻率', 'RC cutoff frequency'), show: 'fc = 1 ÷ (2π × R × C)', vars: [V('R', '電阻', 'Resistance', 'Ω'), V('C', '電容', 'Capacitance', 'F'), V('fc', '截止頻率', 'Cutoff', 'Hz')], f: (v) => 1 / v.fc - 2 * Math.PI * v.R * v.C },
  db: { id: 'db', title: L('dB ↔ 倍數', 'dB ↔ times'), show: 'dB = 20 × log₁₀(倍數)', vars: [V('A', '倍數', 'Times', ''), V('dB', 'dB', 'dB', 'dB', true)], f: (v) => v.dB - 20 * Math.log10(v.A) },
  ratio: { id: 'ratio', title: L('照寬長比放大電流', 'Current scales with W/L'), show: 'ID = I₁ × W ÷ L', vars: [V('I1', 'W/L = 1 時的電流', 'Current at W/L = 1', 'A'), V('W', '寬 W', 'Width W', 'm'), V('L', '長 L', 'Length L', 'm'), V('ID', '電流 ID', 'Current ID', 'A')], f: (v) => v.ID * v.L - v.I1 * v.W },
  mirror: { id: 'mirror', title: L('電流鏡', 'Current mirror'), show: 'Iout = Iin × (W/L)₂ ÷ (W/L)₁', vars: [V('Iin', '輸入電流', 'Input current', 'A'), V('r1', '(W/L)₁ 參考管', '(W/L)₁ reference', ''), V('r2', '(W/L)₂ 輸出管', '(W/L)₂ output', ''), V('Iout', '輸出電流', 'Output current', 'A')], f: (v) => v.Iout * v.r1 - v.Iin * v.r2 },
  feedback: { id: 'feedback', title: L('回授分壓', 'Feedback divider'), show: 'Vout = Vref × (R₁ + R₂) ÷ R₂', vars: [V('Vref', '參考電壓', 'Reference', 'V'), V('R1', 'R₁（out → fb）', 'R₁ (out → fb)', 'Ω'), V('R2', 'R₂（fb → 地）', 'R₂ (fb → ground)', 'Ω'), V('Vout', '輸出電壓', 'Output', 'V')], f: (v) => v.Vout * v.R2 - v.Vref * (v.R1 + v.R2) },
  bandgap: { id: 'bandgap', title: L('能隙參考', 'Bandgap reference'), show: 'Vref = VEB + (R₂ ÷ R₁) × ΔVEB', vars: [V('VEB', 'VEB', 'VEB', 'V'), V('dV', 'ΔVEB', 'ΔVEB', 'V'), V('R1', 'R₁', 'R₁', 'Ω'), V('R2', 'R₂', 'R₂', 'Ω'), V('Vref', 'Vref', 'Vref', 'V')], f: (v) => v.Vref - v.VEB - (v.R2 / v.R1) * v.dV },
};

/** The fill-in formulas offered in each level (all levels also get the plain calculator). */
export const LEVEL_CALC: Record<string, string[]> = {
  '0-1': ['ohm'], '0-2': ['led', 'ohm'], '0-3': ['parallel', 'ohm'],
  '1-1': ['divider'], '1-2': ['tau'], '1-3': ['fc'], '1-4': ['fc', 'db'],
  '2-1': ['led', 'ohm'], '2-2': ['led', 'ohm'], '2-3': ['ratio'], '2-4': ['ratio'],
  '3-1': ['mirror'], '3-2': ['db', 'ohm'], '3-3': ['db'],
  '4-1': ['db'], '4-2': ['db'], '5-1a': ['db'], '5-1': ['db'], '5-2': ['db'],
  '6-1': ['bandgap'], '6-2b': ['feedback'], '6-2': ['feedback'],
};

/**
 * Solve for the one blank variable: a bracketed root search on a log scale (or linear for signed values).
 * Returns NaN when no positive solution is found.
 */
export function solveFor(fm: CalcFormula, known: Record<string, number>, unknown: string): number {
  const sv = fm.vars.find((x) => x.key === unknown);
  if (!sv) return NaN;
  const g = (x: number) => fm.f({ ...known, [unknown]: x });
  const grid: number[] = [];
  if (sv.signed) for (let x = -400; x <= 400; x += 0.5) grid.push(x);
  else for (let e = -18; e <= 15; e += 0.05) grid.push(10 ** e);
  let prev = grid[0], gp = g(prev);
  for (const x of grid.slice(1)) {
    const gx = g(x);
    if (Number.isFinite(gp) && Number.isFinite(gx) && (gp === 0 || Math.sign(gx) !== Math.sign(gp))) {
      let a = prev, b = x, ga = gp;
      for (let k = 0; k < 200; k++) {
        const m = sv.signed ? (a + b) / 2 : Math.sqrt(a * b);
        const gm = g(m);
        if (Math.sign(gm) === Math.sign(ga)) { a = m; ga = gm; } else b = m;
      }
      return sv.signed ? (a + b) / 2 : Math.sqrt(a * b);
    }
    prev = x; gp = gx;
  }
  return NaN;
}

// The floating calculator (Ctrl+K): free arithmetic with unit prefixes, plus this level's fill-in formulas.
// A result can be written straight into the selected part's main value.
import { useEffect, useMemo, useRef, useState } from 'react';
import { create } from 'zustand';
import { CALC, LEVEL_CALC, solveFor, tryEvaluate, type CalcFormula } from '../game/calc';
import { useT } from '../i18n';
import { PARTS } from '../schematic/parts';
import { useEditor } from '../schematic/store';
import { formatEng } from '../schematic/units';
import { Icon } from './Icon';

export const useCalc = create<{ open: boolean; toggle: () => void; set: (open: boolean) => void }>((set, get) => ({
  open: false,
  toggle: () => set({ open: !get().open }),
  set: (open) => set({ open }),
}));

/** 9000 → "9k", 2.2e-6 → "2.2u": SPICE spelling (M would be milli, so a million is "meg"). */
export function toSpice(v: number): string {
  if (!Number.isFinite(v)) return '';
  if (v === 0) return '0';
  const P: [number, string][] = [[1e12, 't'], [1e9, 'g'], [1e6, 'meg'], [1e3, 'k'], [1, ''], [1e-3, 'm'], [1e-6, 'u'], [1e-9, 'n'], [1e-12, 'p'], [1e-15, 'f']];
  const a = Math.abs(v);
  for (const [s, p] of P) if (a >= s * 0.9995) return `${Number((v / s).toPrecision(4))}${p}`;
  return v.toExponential(3);
}

const show = (v: number, unit = '') => (Number.isFinite(v) ? formatEng(v, unit, 4) : '—');

/** The selected unlocked part and its main editable parameter, if any. */
function useFillTarget() {
  const sel = useEditor((e) => e.selection);
  const parts = useEditor((e) => e.sch.parts);
  return useMemo(() => {
    const p = parts.find((q) => sel.includes(q.id) && !q.locked);
    if (!p) return null;
    const def = PARTS[p.kind].params.find((d) => !d.text && !p.lockedParams?.includes(d.key));
    return def ? { part: p, def } : null;
  }, [sel, parts]);
}

function FillButton({ value, schematic }: { value: number; schematic: boolean }) {
  const { t, L } = useT();
  const target = useFillTarget();
  if (!schematic || !Number.isFinite(value)) return null;
  if (!target) return <span className="calc-hint">{t('calc.selectToFill')}</span>;
  const { part, def } = target;
  const fill = () => useEditor.getState().updatePart(part.id, part.name, { ...part.params, [def.key]: toSpice(value) });
  return <button className="calc-fill" onClick={fill}><Icon name="paste" size={13} /> {t('calc.fill', { name: part.name, param: L(def.label), v: toSpice(value) })}</button>;
}

function FormulaPane({ fm, schematic }: { fm: CalcFormula; schematic: boolean }) {
  const { t, L } = useT();
  const [vals, setVals] = useState<Record<string, string>>({});
  useEffect(() => setVals({}), [fm.id]);
  const nums = Object.fromEntries(fm.vars.map((v) => [v.key, tryEvaluate(vals[v.key] ?? '')]));
  const blanks = fm.vars.filter((v) => !(vals[v.key] ?? '').trim());
  const bad = fm.vars.filter((v) => (vals[v.key] ?? '').trim() && !Number.isFinite(nums[v.key]));
  const unknown = blanks.length === 1 && !bad.length ? blanks[0] : null;
  const ans = unknown ? solveFor(fm, nums, unknown.key) : NaN;
  return (
    <div className="calc-formula">
      <p className="calc-show"><code>{fm.show}</code></p>
      <p className="calc-hint">{t('calc.leaveBlank')}</p>
      {fm.vars.map((v) => (
        <label key={v.key} className={`calc-var${unknown?.key === v.key ? ' solved' : ''}${bad.includes(v) ? ' bad' : ''}`}>
          <span>{L(v.label)}</span>
          <input value={unknown?.key === v.key && Number.isFinite(ans) ? '' : vals[v.key] ?? ''} placeholder={unknown?.key === v.key ? show(ans, v.unit) : v.unit ? `? ${v.unit}` : '?'}
            onChange={(e) => setVals({ ...vals, [v.key]: e.target.value })} spellCheck={false} />
        </label>
      ))}
      {unknown && (
        <div className="calc-result" role="status">
          {Number.isFinite(ans) ? <><b>{L(unknown.label)} = {show(ans, unknown.unit)}</b><FillButton value={ans} schematic={schematic} /></> : <span className="calc-hint">{t('calc.noSolution')}</span>}
        </div>
      )}
      {blanks.length > 1 && <p className="calc-hint">{t('calc.moreBlanks', { n: blanks.length })}</p>}
    </div>
  );
}

export function Calculator({ levelId, schematic }: { levelId?: string; schematic: boolean }) {
  const { t, L } = useT();
  const { open, set } = useCalc();
  const mine = (levelId && LEVEL_CALC[levelId]) || [];
  const [tab, setTab] = useState<string>('expr');
  const [expr, setExpr] = useState('');
  const [hist, setHist] = useState<{ e: string; v: number }[]>([]);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const drag = useRef<{ dx: number; dy: number } | null>(null);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { setTab(mine[0] ?? 'expr'); }, [levelId]); // eslint-disable-line react-hooks/exhaustive-deps

  // Ctrl+K anywhere on the bench; capture so the canvases' own K shortcuts do not also fire
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) { e.preventDefault(); e.stopImmediatePropagation(); useCalc.getState().toggle(); }
      else if (e.key === 'Escape' && useCalc.getState().open && box.current?.contains(document.activeElement)) useCalc.getState().set(false);
    };
    window.addEventListener('keydown', k, true);
    return () => window.removeEventListener('keydown', k, true);
  }, []);
  useEffect(() => () => useCalc.getState().set(false), []);

  if (!open) return null;
  const v = tryEvaluate(expr);
  const others = Object.keys(CALC).filter((id) => !mine.includes(id));
  const fm = CALC[tab];
  const start = (e: React.PointerEvent) => {
    const r = box.current!.getBoundingClientRect();
    drag.current = { dx: e.clientX - r.left, dy: e.clientY - r.top };
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };
  const move = (e: React.PointerEvent) => {
    if (!drag.current) return;
    setPos({ x: Math.max(0, Math.min(window.innerWidth - 120, e.clientX - drag.current.dx)), y: Math.max(0, Math.min(window.innerHeight - 60, e.clientY - drag.current.dy)) });
  };
  return (
    <div ref={box} className="calc" role="dialog" aria-label={t('calc.title')} style={pos ? { left: pos.x, top: pos.y, right: 'auto' } : undefined}>
      <div className="calc-head" onPointerDown={start} onPointerMove={move} onPointerUp={() => { drag.current = null; }}>
        <Icon name="calc" size={15} /> <b>{t('calc.title')}</b>
        <span className="spacer" />
        <button className="link" aria-label={t('common.close')} onPointerDown={(e) => e.stopPropagation()} onClick={() => set(false)}><Icon name="close" size={14} /></button>
      </div>
      <select className="calc-pick" value={tab} onChange={(e) => setTab(e.target.value)} aria-label={t('calc.mode')}>
        <option value="expr">{t('calc.free')}</option>
        {mine.length > 0 && <optgroup label={t('calc.thisLevel')}>{mine.map((id) => <option key={id} value={id}>{L(CALC[id].title)}</option>)}</optgroup>}
        <optgroup label={t('calc.allFormulas')}>{others.map((id) => <option key={id} value={id}>{L(CALC[id].title)}</option>)}</optgroup>
      </select>
      {tab === 'expr' || !fm ? (
        <div className="calc-expr">
          <input autoFocus value={expr} placeholder="9 / 1m   ·   1/(2*pi*10k*1n)" spellCheck={false}
            onChange={(e) => setExpr(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && Number.isFinite(v)) { setHist([{ e: expr, v }, ...hist].slice(0, 8)); } }} />
          <div className="calc-result" role="status">
            {expr.trim() ? (Number.isFinite(v) ? <><b>= {show(v)}</b><span className="calc-hint">{toSpice(v)}</span><FillButton value={v} schematic={schematic} /></> : <span className="calc-hint">{t('calc.bad')}</span>) : <span className="calc-hint">{t('calc.help')}</span>}
          </div>
          {hist.length > 0 && (
            <ul className="calc-hist">{hist.map((h, i) => <li key={i}><button className="link" onClick={() => setExpr(h.e)}>{h.e} = {show(h.v)}</button></li>)}</ul>
          )}
        </div>
      ) : <FormulaPane fm={fm} schematic={schematic} />}
    </div>
  );
}

/** The toolbar button; glows once on the first visit to a level that needs maths. */
export function CalcButton({ levelId, calcLevel, compact }: { levelId?: string; calcLevel: boolean; compact?: boolean }) {
  const { t } = useT();
  const { open, toggle } = useCalc();
  const [glow, setGlow] = useState(false);
  useEffect(() => {
    if (!calcLevel || !levelId) { setGlow(false); return; }
    let seen = false;
    try { seen = localStorage.getItem('adg.calcSeen') === '1'; } catch { /* ignore */ }
    if (seen) return;
    setGlow(true);
    const id = setTimeout(() => setGlow(false), 12000);
    return () => clearTimeout(id);
  }, [levelId, calcLevel]);
  const click = () => { setGlow(false); try { localStorage.setItem('adg.calcSeen', '1'); } catch { /* ignore */ } toggle(); };
  return (
    <button data-tour="calc" className={`tb${open ? ' active' : ''}${glow ? ' calc-glow' : ''}`} onClick={click} title={`${t('calc.title')} (Ctrl+K)`} aria-label={t('calc.title')}>
      <span className="tb-icon" aria-hidden="true"><Icon name="calc" /></span>
      {!compact && <span className="tb-label">{t('calc.title')}</span>}
    </button>
  );
}

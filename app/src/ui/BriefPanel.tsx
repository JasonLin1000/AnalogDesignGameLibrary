import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useFit } from './fit';
import { useCoach } from '../game/coach';
import { sfx } from '../game/sfx';
import { useProgress } from '../game/progress';
import { circuitToSchematic } from '../levels/autoplace';
import { answerOf, demoStep } from '../levels/demo';
import { HintLadder, PeekBadge } from './HintLadder';
import { MissionPin } from './MissionCard';
import { ReuseCard } from './ReuseCard';
import { RiddleChip } from './RiddleChip';
import { PARTS } from '../schematic/parts';
import { useSession } from '../game/session';
import { useT, type MessageKey } from '../i18n';
import { maxStars, type SpecResult } from '../levels/evaluate';
import type { Level, Spec } from '../levels/types';
import { useEditor } from '../schematic/store';
import { formatEng } from '../schematic/units';
import { toCircuit } from '../schematic/connectivity';
import { CoachCard } from './FormulaCard';
import { Glossed } from './Glossary';
import { GuidePanel } from './GuidePanel';
import { Icon } from './Icon';
import { IpStepper } from './IpStepper';

export function fmtValue(v: number, unit = '') {
  if (!Number.isFinite(v)) return '—';
  if (unit === 'dB') return `${v.toFixed(2)} dB`;
  if (unit === '°') return `${v.toFixed(1)}°`;
  return formatEng(v, unit, 4);
}

export function fmtTarget(s: Spec) {
  const u = s.unit ?? '';
  if (s.min !== undefined && s.max !== undefined) return `${fmtValue(s.min, u)} – ${fmtValue(s.max, u)}`;
  if (s.min !== undefined) return `≥ ${fmtValue(s.min, u)}`;
  if (s.max !== undefined) return `≤ ${fmtValue(s.max, u)}`;
  return '';
}

/** How comfortably a value meets a spec: > 0 inside (1 = a full target-width of room), < 0 outside. */
export function specMargin(spec: Spec, v: number): number | null {
  if (!Number.isFinite(v)) return null;
  const { min, max } = spec;
  if (min !== undefined && max !== undefined) {
    const half = (max - min) / 2 || 1;
    return v < min ? (v - min) / half : v > max ? (max - v) / half : Math.min(v - min, max - v) / half;
  }
  if (min !== undefined) return (v - min) / (Math.abs(min) || 1);
  if (max !== undefined) return (max - v) / (Math.abs(max) || 1);
  return null;
}

function SpecRow({ spec, r, stale, prev, flash }: { spec: Spec; r?: SpecResult; stale: boolean; prev?: number; flash?: boolean }) {
  const { t, L } = useT();
  const state = !r || stale ? 'pending' : r.pass ? 'pass' : 'fail';
  const m = r && !stale && !r.error ? specMargin(spec, r.value) : null;
  const pm = prev !== undefined ? specMargin(spec, prev) : null;
  const trend = m !== null && pm !== null && Math.abs(m - pm) > 1e-3 ? (m > pm ? 'up' : 'down') : null;
  const fill = m === null ? 0 : Math.max(-1, Math.min(1, m)); // -1..1, drawn around the centre line
  return (
    <li className={`spec ${state}${flash && state === 'pass' ? ' flash' : ''}`}>
      <span className="spec-icon" aria-hidden="true">{state === 'pass' ? <Icon name="check" size={14} /> : state === 'fail' ? <Icon name="close" size={14} /> : <span className="dot" />}</span>
      <span className="spec-label" title={L(spec.label)}>{L(spec.label)}{spec.over === 'pvt' && <span className="tag">PVT</span>}{spec.over === 'mc' && <span className="tag">{spec.stat === 'abs3sigma' ? 'MC |μ|+3σ' : 'MC'}</span>}</span>
      <span className="spec-target">{fmtTarget(spec)}</span>
      {r && !stale && (
        <span className="spec-value">
          {r.error ? t(`merr.${r.error.code}` as MessageKey, r.error.vars) : fmtValue(r.value, spec.unit)}
          {r.worstLabel && r.values && r.values.length > 1 && <span className="worst"> {t('spec.worstAt', { label: r.worstLabel })}</span>}
          {trend && <span className={`trend ${trend}`} title={t(trend === 'up' ? 'spec.toward' : 'spec.away')} aria-label={t(trend === 'up' ? 'spec.toward' : 'spec.away')}>{trend === 'up' ? '▲' : '▼'}</span>}
        </span>
      )}
      {m !== null && (
        <span className="gauge" title={t('spec.margin', { pct: Math.round(m * 100) })} aria-hidden="true">
          <span className={`gauge-fill ${fill >= 0 ? 'in' : 'out'}`} style={fill >= 0 ? { left: '50%', width: `${fill * 50}%` } : { right: '50%', width: `${-fill * 50}%` }} />
        </span>
      )}
      <span className="sr-only">{state === 'pass' ? t('spec.pass') : state === 'fail' ? t('spec.fail') : t('spec.pending')}</span>
    </li>
  );
}

/** One tier of bonus specs. When the panel is short on room (data-fit 3) it collapses to its header,
 *  which shows how many of its specs pass and opens on click. */
export function BonusTier({ k, passed, total, children }: { k: number; passed: number; total: number; children: ReactNode }) {
  const { t } = useT();
  const [open, setOpen] = useState(false);
  return (
    <div className={`bonus-tier${open ? ' open' : ''}`}>
      <h3 className="bonus"><button className="tier-head" onClick={() => setOpen(!open)} aria-expanded={open}>
        {t('brief.bonus')} <span className="muted">{'★'.repeat(k + 2)}</span><span className="tier-count">{passed}/{total}</span>
      </button></h3>
      {children}
    </div>
  );
}

export function Stars({ n, max }: { n: number; max: number }) {
  return (
    <span className="stars" aria-label={`${n} / ${max} ★`}>
      {Array.from({ length: max }, (_, i) => <span key={i} className={i < n ? 'on' : 'off'}>★</span>)}
    </span>
  );
}

export function BriefPanel({ level, best, onIntro, paused }: { level: Level; best: number; onIntro?: () => void; paused?: boolean }) {
  const { t, L } = useT();
  const s = useSession();
  const version = useEditor((e) => e.version);
  const stale = s.simVersion !== version;
  const score = s.score;
  const sch = useEditor((e) => e.sch);
  const tool = useEditor((e) => e.tool.kind), gest = useCoach();
  const circuit = useMemo(() => (level.guide ? toCircuit(sch).circuit : null), [sch, level.guide]);
  // previous run's values, for the "closer / further than last time" arrows
  const hist = useMemo(() => ({ score: null as unknown, prev: {} as Record<string, number>, cur: {} as Record<string, number>, pass: {} as Record<string, boolean>, flipped: [] as string[], gen: 0 }), [level.id]);
  if (score && hist.score !== score) {
    const cur: Record<string, number> = {};
    level.specs.forEach((sp, i) => { const r = score.main[i]; if (r && !r.error) cur[sp.id] = r.value; });
    level.stars?.forEach((tier, k) => tier.forEach((sp, i) => { const r = score.bonus[k]?.[i]; if (r && !r.error) cur[sp.id] = r.value; }));
    // specs that just turned green flash and ring a rising scale
    const pass: Record<string, boolean> = {};
    level.specs.forEach((sp, i) => { pass[sp.id] = !!score.main[i]?.pass; });
    level.stars?.forEach((tier, k) => tier.forEach((sp, i) => { pass[sp.id] = !!score.bonus[k]?.[i]?.pass; }));
    hist.flipped = Object.keys(pass).filter((id) => pass[id] && !hist.pass[id]);
    hist.prev = hist.cur; hist.cur = cur; hist.score = score; hist.pass = pass; hist.gen++;
  }
  useEffect(() => { hist.flipped.forEach((_, k) => sfx.ding(k)); }, [score]); // eslint-disable-line react-hooks/exhaustive-deps
  const run = useMemo(() => {
    if (!score) return null;
    const passing = score.main.filter((r) => r?.pass).length + (score.bonus ?? []).flat().filter((r) => r?.pass).length;
    return { gen: hist.gen, passing, pass: score.stars > 0 };
  }, [score]); // eslint-disable-line react-hooks/exhaustive-deps
  const aside = useRef<HTMLElement>(null);
  useFit(aside);
  const rowKey = (id: string) => (hist.flipped.includes(id) ? `${id}-${hist.gen}` : id);
  const flash = (id: string) => !stale && hist.flipped.includes(id);
  return (
    <aside className="brief" ref={aside} aria-label={t('brief.title')}>
      <div className="brief-head" data-tour="stars">
        <span className="level-id">{level.id}</span>
        <h2>{L(level.title)}</h2>
        <Stars n={best} max={maxStars(level)} /><PeekBadge levelId={level.id} />
        {onIntro && <button data-tour="cards" className="intro-chip" onClick={onIntro} title={t('intro.open')}><Icon name="cards" size={15} /> {t('intro.short')}</button>}
      </div>
      {level.part && <IpStepper levelId={level.id} part={level.part} onGo={(id) => { location.hash = `level/${id}`; }} />}
      <CoachCard levelId={level.id} story={<p><Glossed text={L(level.story)} /></p>} />
      <section className="brief-group brief-task">
      <MissionPin level={level} />
      <ReuseCard levelId={level.id} />
      {level.guide && (
        <GuidePanel levelId={level.id} steps={level.guide} ctx={{ kind: 'sch', sch, start: level.start, circuit, simulated: s.status === 'done' || s.status === 'error', tool, pan: gest.pan, zoom: gest.zoom, passed: best > 0 || (score?.stars ?? 0) > 0 }} paused={!!paused} />
      )}

      <h3>{t('brief.specs')} <span className="muted">★</span></h3>
      <ul className="specs" data-tour="specs">
        {level.specs.map((sp, i) => <SpecRow key={rowKey(sp.id)} spec={sp} r={score?.main[i]} stale={stale} prev={hist.prev[sp.id]} flash={flash(sp.id)} />)}
      </ul>
      {level.stars?.map((tier, k) => (
        <BonusTier key={k} k={k} total={tier.length} passed={stale ? 0 : tier.filter((_, i) => score?.bonus[k]?.[i]?.pass).length}>
          <ul className="specs">
            {tier.map((sp, i) => <SpecRow key={rowKey(sp.id)} spec={sp} r={score?.bonus[k]?.[i]} stale={stale} prev={hist.prev[sp.id]} flash={flash(sp.id)} />)}
          </ul>
        </BonusTier>
      ))}
      {stale && s.status === 'done' && <p className="note">{t('brief.stale')}</p>}

      <Diagnostics />
      <RiddleChip levelId={level.id} />
      </section>

      <HintLadder levelId={level.id} hints={level.hints} answer={answerOf(level) ? () => <SchematicAnswer level={level} /> : null}
        version={version} run={run} paused={!!paused} solved={best > 0 || (score?.stars ?? 0) > 0} />
      <TeacherTools level={level} />
    </aside>
  );
}

/** The answer tier: the reference values, plus placing the reference circuit all at once or one part per click. */
function SchematicAnswer({ level }: { level: Level }) {
  const { t, L } = useT();
  const [msg, setMsg] = useState<string[]>([]);
  useEffect(() => setMsg([]), [level.id]);
  const ans = answerOf(level);
  if (!ans) return null;
  const all = () => { useEditor.getState().commit((doc) => { Object.assign(doc, structuredClone(ans.sch)); }); setMsg([t('answer.placed')]); };
  const go = () => {
    const ed = useEditor.getState();
    const step = demoStep(level, ed.sch, ed.remaining);
    if (!step) return;
    if (step.kind === 'part') {
      ed.commit((doc) => { Object.assign(doc, step.sch); });
      setMsg([t('demo.placed', { name: step.name, kind: L(PARTS[step.partKind].title) })]);
    } else if (step.kind === 'budget') setMsg([t('demo.budget', { kind: L(PARTS[step.partKind].title) })]);
    else setMsg([t('demo.values'), ...step.lines]);
  };
  return (
    <div className="show-me">
      <p className="note">{t('answer.values')}</p>
      <ul className="answer-values">{ans.lines.map((l) => <li key={l}><code>{l}</code></li>)}</ul>
      <div className="btn-row">
        <button className="hint-btn" onClick={go}><Icon name="wire" size={15} /> {t('demo.button')}</button>
        <button className="hint-btn" onClick={all}><Icon name="paste" size={15} /> {t('answer.placeAll')}</button>
      </div>
      {msg.length > 0 && <ul className="show-me-msg" role="status">{msg.map((m, i) => <li key={i}>{m}</li>)}</ul>}
    </div>
  );
}

/** Teacher mode: load any reference solution onto the canvas (auto-placed, connected by labels). */
function TeacherTools({ level }: { level: Level }) {
  const { t } = useT();
  const unlockAll = useProgress((p) => p.unlockAll);
  const ed = useEditor();
  if (!unlockAll) return null;
  const sols = [...level.solutions].sort((a, b) => b.stars - a.stars);
  return (
    <details className="teacher">
      <summary>{t('teacher.title')}</summary>
      <p className="note">{t('teacher.help')}</p>
      {sols.map((s, i) => (
        <button key={i} onClick={() => ed.commit((doc) => { Object.assign(doc, circuitToSchematic(s.circuit, level.start)); })}>
          {t('teacher.load', { stars: '★'.repeat(s.stars) || '0★' })}
        </button>
      ))}
    </details>
  );
}

export function Diagnostics() {
  const { t } = useT();
  const s = useSession();
  const shown = s.diagnostics.filter((d) => d.level !== 'info' || s.status === 'error');
  if (!shown.length && !s.error) return null;
  return (
    <div className="diagnostics" role="status">
      {shown.map((d, i) => (
        <p key={i} className={`diag ${d.level}`}><Icon name={d.level === 'error' ? 'error' : d.level === 'warning' ? 'warning' : 'info'} size={14} /> {t(`diag.${d.code}` as MessageKey, d.vars)}</p>
      ))}
      {s.error && <p className="diag error"><Icon name="error" size={14} /> {t('diag.simFailed')}<br /><code>{s.error.split('\n').slice(0, 4).join('\n')}</code></p>}
    </div>
  );
}

// The junction after a fork level: one knob on the player's own circuit, a needle that shows the simulated reading,
// and two doors. Whichever door the needle points at can be given power.
import { useEffect, useMemo, useState } from 'react';
import { backfill, useLibrary } from '../game/library';
import { levelUnlocked, passed, useProgress } from '../game/progress';
import { executeRuns, planRuns } from '../game/runs';
import { sfx } from '../game/sfx';
import { useT } from '../i18n';
import { findLevel } from '../levels';
import { FORKS, sides, type Side } from '../levels/forks';
import { isLayoutLevel } from '../levels/types';
import type { Circuit } from '../schematic/types';
import { simulate } from '../sim/client';
import { Icon } from './Icon';
import { Face } from './Toys';

/** The player's circuit for a fork; the layout fork uses the schematic the layout was checked against. */
function circuitOf(id: string, saved?: Circuit): { circuit: Circuit; own: boolean } {
  const l = findLevel(id)!;
  if (isLayoutLevel(l)) return { circuit: l.reference, own: true };
  if (saved) return { circuit: saved, own: true };
  return { circuit: [...l.solutions].filter((s) => s.stars > 0).sort((a, b) => a.stars - b.stars)[0].circuit, own: false };
}

export function ForkPanel({ id, onGo }: { id: string; onGo: (levelId: string) => void }) {
  const { t, L } = useT();
  const f = FORKS[id];
  const saved = useLibrary((s) => s.blocks[id]?.circuit);
  const { stars, routes, unlockAll, openRoute } = useProgress();
  const open = routes[id] ?? [];
  const [i, setI] = useState(f.start);
  const [vals, setVals] = useState<(number | null)[]>([]);
  const [failed, setFailed] = useState(false);
  const { circuit, own } = useMemo(() => circuitOf(id, saved), [id, saved]);
  useEffect(() => { if (!saved) void backfill([id]); }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  // every knob position is simulated up front, so turning it answers at once
  useEffect(() => {
    let live = true;
    setVals([]); setFailed(false);
    f.steps.forEach((s, k) => {
      void executeRuns(f.apply(circuit, s), [{ kind: 'op' }], planRuns(undefined), [], simulate).then(([o]) => {
        const v = o.result ? f.read(o.result) : null;
        if (live) { if (v === null) setFailed(true); setVals((a) => { const n = [...a]; n[k] = v; return n; }); }
      }).catch(() => { if (live) setFailed(true); });
    });
    return () => { live = false; };
  }, [circuit, f]);

  const v = vals[i] ?? null, side = v === null ? null : f.side(v), pos = v === null ? 0.5 : f.pos(v), glow = v !== null && f.glow ? f.glow(v) : 0;
  const send = (s: Side) => { openRoute(id, s); sfx.powerOn(); };
  const angle = -80 + 160 * pos;
  const wire = (s: Side) => (s === 'a' ? 'M206,150 C150,150 90,150 90,214' : 'M274,150 C330,150 390,150 390,214');
  return (
    <section className="fork" aria-label={t('fork.title')}>
      <p className="fork-lead"><Icon name="bolt" size={17} /> {L(f.lead)}</p>
      <svg viewBox="0 0 480 218" role="img" aria-label={v === null ? t('fork.reading') : `${L(f.reads)} ${f.show(v)}`}>
        {sides.map((s) => <path key={s} d={wire(s)} className={`fork-wire${open.includes(s) ? ' on' : side === s ? ' hot' : ''}`} />)}
        <path d="M130,150 A110,110 0 0 1 196,49" className={`fork-arc${side === 'a' ? ' hot' : ''}`} /><path d="M284,49 A110,110 0 0 1 350,150" className={`fork-arc${side === 'b' ? ' hot' : ''}`} />
        <g style={{ transform: `translate(240px, 150px) rotate(${angle}deg)`, transition: 'transform .45s cubic-bezier(.3,1.5,.5,1)' }}><path d="M-5,0 L0,-96 L5,0 z" className="fork-needle" /></g>
        {f.glow && <circle cx={240} cy={150} r={46 + 30 * glow} className="toy-glow" style={{ opacity: 0.8 * glow }} />}
        <circle cx={240} cy={150} r={36} className="toy-body h" style={f.glow ? { fill: `color-mix(in srgb, #ff5a45 ${Math.round(20 + 80 * glow)}%, #5b2b27)` } : undefined} />
        <Face x={240} y={146} s={1.2} mood={v === null ? 'asleep' : side ? 'happy' : f.glow && glow >= 1 ? 'dead' : 'ok'} />
        <text x={240} y={206} textAnchor="middle" className="fork-value">{v === null ? '…' : f.show(v)}</text>
      </svg>
      <div className="fork-doors">
        {sides.map((s) => {
          const r = f[s], on = open.includes(s);
          return (
            <div key={s} className={`fork-door${on ? ' on' : side === s ? ' hot' : ''}`}>
              <b>{L(r.when)}</b><span>{L(r.why)}</span>
              <div className="fork-levels">{r.levels.map((x) => {
                const l = findLevel(x)!, can = levelUnlocked(stars, l, unlockAll, routes);
                return <button key={x} className="path-chip" disabled={!can} onClick={() => onGo(x)}><span className="level-id">{x}</span> {L(l.title)} {passed(stars, x) ? <Icon name="check" size={12} /> : can ? <Icon name="arrowRight" size={12} /> : <Icon name="lock" size={12} />}</button>;
              })}</div>
              {!on && (side === s || failed) && <button className="primary" onClick={() => send(s)}><Icon name="bolt" size={14} /> {t('fork.send')}</button>}
            </div>
          );
        })}
      </div>
      <label className="toy-knob">
        <span className="toy-knob-name">{L(f.knob)} <b>{f.label(circuit, f.steps[i])}</b></span>
        <input type="range" min={0} max={f.steps.length - 1} step={1} value={i} onChange={(e) => { setI(Number(e.target.value)); sfx.place(); }} aria-valuetext={f.label(circuit, f.steps[i])} />
      </label>
      <p className="note" role="status">{failed ? t('fork.failed') : v !== null && !side ? L(f.between(v)) : own ? t('fork.own') : t('fork.reference')}</p>
    </section>
  );
}

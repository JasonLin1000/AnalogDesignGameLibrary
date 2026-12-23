// The whole product on one bench: the player's five signal circuits simulated as one chain and played back,
// and every other part of the chip with the number it was measured at.
import { useEffect, useMemo, useState } from 'react';
import { backfill, useLibrary } from '../game/library';
import { passed, useProgress } from '../game/progress';
import { executeRuns, planRuns } from '../game/runs';
import { useT } from '../i18n';
import { CHAPTERS, EVERY_LEVEL, findLevel } from '../levels';
import { PRODUCT, ROLES } from '../levels/product';
import { isLayoutLevel } from '../levels/types';
import { CHAIN, CHIP_ANALYSES, EAR, chipCircuit, tap } from '../sim/chip';
import { simulate } from '../sim/client';
import { interp, nodeMag, plotFor, xVector, type SimResult } from '../sim/measure';
import { fmtValue } from './BriefPanel';
import { Icon } from './Icon';
import { ListenBar } from './ListenBar';

export function ChipLab({ onPick }: { onPick: (id: string) => void }) {
  const { t, L } = useT();
  const blocks = useLibrary((s) => s.blocks);
  const stars = useProgress((s) => s.stars);
  const [res, setRes] = useState<SimResult | null>(null);
  const [err, setErr] = useState(false);
  useEffect(() => { void backfill(); }, []);
  const built = CHAIN.filter((id) => blocks[id]);
  useEffect(() => {
    let live = true;
    void executeRuns(chipCircuit(blocks), CHIP_ANALYSES, planRuns(undefined), [], simulate).then(([o]) => { if (live) { setRes(o.result ?? null); setErr(!o.result); } });
    return () => { live = false; };
  }, [CHAIN.map((id) => JSON.stringify(blocks[id]?.parts)).join()]); // eslint-disable-line react-hooks/exhaustive-deps
  const at = useMemo(() => {
    const p = res && plotFor(res, 'ac');
    return p ? (node: string) => interp(xVector(p), nodeMag(p, node), 1000, true) : null;
  }, [res]);
  const times = (g: number) => (g >= 10 ? g.toFixed(0) : g.toFixed(2));
  const done = EVERY_LEVEL.filter((l) => passed(stars, l.id)).length;
  const inChain = new Set<string>(CHAIN);

  return (
    <div className="chiplab">
      <h1>{L(PRODUCT)}</h1>
      <p className="mission-story">{t('lab.intro', { n: built.length, of: CHAIN.length })}</p>
      <ol className="chain">
        <li className="end"><Icon name="sound" size={15} /> <span>{t('lab.mic')}</span>{at && <output>×1</output>}</li>
        {CHAIN.map((id) => (
          <li key={id} className={blocks[id] ? 'built' : ''}>
            <button onClick={() => onPick(id)}><b>{id}</b><span>{L(ROLES[id].part)}{!blocks[id] && <small>{t(passed(stars, id) ? 'lab.rerun' : 'lab.standin')}</small>}</span></button>
            {at && <output>×{times(at(tap(id)))}</output>}
          </li>
        ))}
        <li className="end"><Icon name="sound" size={15} /> <span>{t('lab.ear')}</span>{at && <output>×{times(at(EAR))}</output>}</li>
      </ol>
      {err && <p className="note">{t('lab.error')}</p>}
      {res && <ListenBar res={res} node={EAR} />}
      <details className="lab-rest">
        <summary>{t('lab.rest', { n: done, of: EVERY_LEVEL.length })}</summary>
        {CHAPTERS.map((c) => {
          const ls = c.levels.filter((l) => !inChain.has(l.id));
          return ls.length ? (
            <ul key={c.id}>
              {ls.map((l) => {
                const lv = findLevel(l.id)!, sp = isLayoutLevel(lv) ? undefined : lv.specs[0], v = sp && blocks[l.id]?.values[sp.id];
                return (
                  <li key={l.id} className={passed(stars, l.id) ? 'built' : ''}>
                    <button onClick={() => onPick(l.id)}><b>{l.id}</b><span>{L(ROLES[l.id].part)}</span></button>
                    <output>{v !== undefined && sp ? fmtValue(v, sp.unit) : passed(stars, l.id) ? '✓' : '—'}</output>
                  </li>
                );
              })}
            </ul>
          ) : null;
        })}
      </details>
    </div>
  );
}

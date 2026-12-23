// What happens after a pass, shared by both workbenches. A pass celebrates on the spot and leaves the player at the
// bench; the report page opens only for full stars, or when the player leaves with the corner button.
import { useEffect, useRef, useState } from 'react';
import { forkPending, newlyUnlocked, nextLevel, useProgress } from '../game/progress';
import { useOhm } from '../game/ohm';
import { useT, type Localized } from '../i18n';
import { maxStars } from '../levels/evaluate';
import { FORKS, type Side } from '../levels/forks';
import type { AnyLevel } from '../levels/types';
import type { SimResult } from '../sim/measure';
import { Modal } from './Dialogs';
import { ForkPanel } from './ForkPanel';
import { Icon } from './Icon';
import { StarBurst, type Burst } from './StarBurst';

const both = (f: (k: 'zh-TW' | 'en') => string): Localized => ({ 'zh-TW': f('zh-TW'), en: f('en') });
const fresh = () => ({ stars: 0, passed: false, settled: true, opened: [] as AnyLevel[] });

export function usePass(level: AnyLevel | null, onGoto: (id: string) => void, onMap: () => void) {
  const { stars, unlockAll, routes } = useProgress();
  const [success, setSuccess] = useState<number | null>(null);
  const [burst, setBurst] = useState<Burst | null>(null);
  const [junction, setJunction] = useState(false);
  const visit = useRef(fresh());
  const id = level?.id;
  useEffect(() => {
    visit.current = fresh(); setSuccess(null); setBurst(null); setJunction(false);
    // leaving without the report page: Ohm's story still gets told
    return () => { if (id && visit.current.passed && !visit.current.settled) useOhm.getState().offer(id); };
  }, [id]);

  const next = level ? nextLevel(level, stars, unlockAll, routes) : undefined;
  const fork = !!id && forkPending(stars, id, unlockAll, routes) && !routes[id]?.length;
  const goOn = () => { if (next) onGoto(next.id); else onMap(); };
  /** The corner button: the report page once, then the junction, the next level or the map. */
  const leave = () => { setBurst(null); const s = visit.current; if (s.passed && !s.settled) setSuccess(s.stars); else if (fork) setJunction(true); else goOn(); };

  return {
    success, next, opened: visit.current.opened,
    /** The report page or the junction is open: hold live simulation and hints. */
    busy: success !== null || junction,
    /** Steer a fork with the level's own result. Returns what to tell the player, if a new route got power. */
    steer: (r: SimResult): Localized | undefined => {
      const f = id ? FORKS[id] : undefined;
      if (!f || !id) return undefined;
      let v: number, side: Side | null;
      try { v = f.read(r); side = f.side(v); } catch { return undefined; }
      const p = useProgress.getState();
      if (!side || p.routes[id]?.includes(side)) return undefined;
      p.openRoute(id, side);
      const got = newlyUnlocked(p.stars, p.stars, p.routes, useProgress.getState().routes);
      visit.current.opened = [...visit.current.opened, ...got.filter((l) => !visit.current.opened.includes(l))];
      return got.length ? both((k) => `${f.reads[k]} ${f.show(v)}${k === 'en' ? ' sent power to ' : '，通電到 '}${got.map((l) => `${l.id} ${l.title[k]}`).join(k === 'en' ? ', ' : '、')}`) : undefined;
    },
    /** A pass: stars on the spot, or the report page when the last star just landed. */
    award: (earned: number, before: number, opened: AnyLevel[], o: { quiet?: boolean; route?: Localized } = {}) => {
      if (!level) return;
      const s = visit.current, max = maxStars(level);
      if (earned > before || !s.passed) s.settled = false;
      s.passed = true; s.stars = Math.max(s.stars, earned); s.opened = [...s.opened, ...opened.filter((l) => !s.opened.includes(l))];
      if (earned >= max && before < max) { setBurst(null); setSuccess(earned); return; }
      if (o.quiet && !o.route) return;
      const tier = level.stars?.[earned - 1];
      setBurst({ key: Date.now(), stars: earned, before: Math.min(before, earned), max, route: o.route, next: tier && both((k) => tier.map((x) => x.label[k]).join(k === 'en' ? ', ' : '、')) });
    },
    /** A new route without a pass (the level was passed before). */
    tellRoute: (route: Localized) => { if (level) setBurst({ key: Date.now(), stars: stars[level.id] ?? 1, before: stars[level.id] ?? 1, max: maxStars(level), route }); },
    stay: () => { visit.current.settled = true; setSuccess(null); },
    go: (to?: string) => { visit.current.settled = true; setSuccess(null); if (to) onGoto(to); else goOn(); },
    reset: () => { visit.current = fresh(); setBurst(null); },
    layer: level && (
      <>
        {burst && success === null && <StarBurst b={burst} onDone={() => setBurst(null)} />}
        {(stars[level.id] ?? 0) > 0 && success === null && !junction && <LeaveButton kind={fork ? 'fork' : next ? 'next' : 'map'} report={visit.current.passed && !visit.current.settled} onClick={leave} />}
        {junction && <Junction id={level.id} onClose={() => setJunction(false)} onGo={(x) => { setJunction(false); onGoto(x); }} onMap={onMap} />}
      </>
    ),
  };
}

function LeaveButton({ kind, report, onClick }: { kind: 'fork' | 'next' | 'map'; report: boolean; onClick: () => void }) {
  const { t } = useT();
  return <button className="next-fab" onClick={onClick}>{t(report ? 'pass.finish' : kind === 'fork' ? 'fork.go' : kind === 'next' ? 'success.next' : 'pass.map')} <Icon name={!report && kind === 'fork' ? 'bolt' : 'arrowRight'} size={16} /></button>;
}

/** The junction on its own, for a level that was already passed. */
export function Junction({ id, onClose, onGo, onMap }: { id: string; onClose: () => void; onGo: (levelId: string) => void; onMap?: () => void }) {
  const { t } = useT();
  return (
    <Modal title={t('fork.at', { id })} onClose={onClose}>
      <ForkPanel id={id} onGo={onGo} />
      <div className="btn-row"><span className="spacer" />{onMap && <button onClick={onMap}>{t('pass.map')}</button>}<button onClick={onClose}>{t('fork.close')}</button></div>
    </Modal>
  );
}

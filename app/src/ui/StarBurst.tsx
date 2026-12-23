// Passing without leaving the bench: the stars land over the canvas, say what the next one wants, and get out of the way.
import { useEffect } from 'react';
import { sfx } from '../game/sfx';
import { useT } from '../i18n';
import type { Localized } from '../i18n';

export interface Burst { key: number; stars: number; before: number; max: number; next?: Localized; route?: Localized }

export function StarBurst({ b, onDone }: { b: Burst; onDone: () => void }) {
  const { t, L } = useT();
  const fresh = b.stars > b.before;
  useEffect(() => {
    if (fresh) sfx.success(b.stars); else sfx.ding(1);
    const id = setTimeout(onDone, fresh ? 3600 : 1800);
    return () => clearTimeout(id);
  }, [b.key]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className={`burst${fresh ? '' : ' small'}`} role="status">
      <div className="burst-stars" aria-label={`${b.stars} / ${b.max} ★`}>
        {Array.from({ length: b.max }, (_, i) => <span key={i} className={i < b.stars ? (i >= b.before ? 'new' : 'on') : 'off'} style={{ animationDelay: `${0.12 + Math.max(0, i - b.before) * 0.22}s` }}>★</span>)}
        {fresh && Array.from({ length: 18 }, (_, i) => <i key={i} style={{ ['--a' as string]: `${i * 20}deg`, ['--d' as string]: `${70 + (i % 3) * 34}px`, animationDelay: `${0.3 + (i % 4) * 0.05}s` }} />)}
      </div>
      <b>{fresh ? t(b.before ? 'burst.more' : 'burst.first') : t('burst.same')}</b>
      {b.route && <p>{L(b.route)}</p>}
      {b.next && <p>{t('burst.next')} {L(b.next)}</p>}
    </div>
  );
}

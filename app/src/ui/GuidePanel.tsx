import { useEffect, useState } from 'react';
import { advanceGuide, type GuideCtx } from '../game/guide';
import { useT } from '../i18n';
import type { GuideStep } from '../levels/types';
import { Icon } from './Icon';

/** Tool-tutorial checklist: steps tick themselves as the player performs them. */
export function GuidePanel({ levelId, steps, ctx }: { levelId: string; steps: GuideStep[]; ctx: GuideCtx }) {
  const { t, L } = useT();
  const [done, setDone] = useState<Set<string>>(() => new Set());
  useEffect(() => { setDone(new Set()); }, [levelId]);
  const keys = steps.map((s) => s.key);
  useEffect(() => {
    setDone((d) => advanceGuide(keys, ctx, d));
  }); // eslint-disable-line react-hooks/exhaustive-deps
  const current = steps.findIndex((s) => !done.has(s.key));
  const [all, setAll] = useState(false);
  // compact: a row of step dots plus the current step; the full list opens on demand
  return (
    <section data-tour="guide" className={`guide${all ? ' all' : ''}`} aria-label={t('guide.title')}>
      <button className="guide-head" onClick={() => setAll(!all)} aria-expanded={all} title={t(all ? 'guide.less' : 'guide.more')}>
        <span className="guide-title">{t('guide.title')}</span>
        <span className="guide-dots" aria-hidden="true">
          {steps.map((s, i) => <span key={s.key} className={done.has(s.key) ? 'done' : i === current ? 'current' : ''} />)}
        </span>
        <span className="muted">{done.size} / {steps.length}</span>
      </button>
      <ol>
        {steps.map((s, i) => {
          const state = done.has(s.key) ? 'done' : i === current ? 'current' : 'todo';
          return (
            <li key={s.key} className={`guide-step ${state}`}>
              <span className="guide-mark" aria-hidden="true">{state === 'done' ? <Icon name="check" size={13} /> : i + 1}</span>
              <span>{L(s.text)}</span>
              <span className="sr-only">{state === 'done' ? t('spec.pass') : ''}</span>
            </li>
          );
        })}
      </ol>
      {current === -1 && <p className="guide-done">{t('guide.allDone')}</p>}
    </section>
  );
}

// Hints in four tiers: three progressive hints, then the answer. The next hint glows slowly when the player
// looks stuck; opening the answer asks first, because it marks the level's stars with a light bulb.
// It floats in the canvas's bottom-right corner (the #hint-slot the workbench places there), folded into a
// pill until the player opens it.
import { useEffect, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useProgress } from '../game/progress';
import { useView } from '../game/settings';
import { useStuck } from '../game/stuck';
import { useT, type Localized } from '../i18n';
import { assisted } from '../levels/demo';
import { Glossed } from './Glossary';
import { Icon, Mentor } from './Icon';
import { mentorLine } from '../game/mentor';
import { Modal } from './Dialogs';

export function HintLadder({ levelId, resetKey, hints, answer, version, run, paused, solved }: {
  levelId: string;
  /** Changing it starts the ladder over ("redo this level"). */
  resetKey?: string | number;
  hints: Localized[];
  /** The last tier's content; null when the level has no reference answer. */
  answer: (() => ReactNode) | null;
  version: number;
  run: { gen: number; passing: number; pass: boolean } | null;
  paused: boolean;
  solved: boolean;
}) {
  const { t, L } = useT();
  const [shown, setShown] = useState(0);
  const [open, setOpen] = useState(false);
  const [ask, setAsk] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  useEffect(() => { setSlot(document.getElementById('hint-slot')); }, []);
  const markPeeked = useProgress((p) => p.markPeeked);
  const nudgeOn = useView((v) => v.nudge);
  useEffect(() => { setShown(0); setOpen(false); setAsk(false); setExpanded(false); }, [levelId, resetKey]);
  const stuck = useStuck({ levelKey: `${levelId}:${resetKey ?? ''}`, version, run, hintsShown: shown, paused: paused || ask, solved, enabled: nudgeOn });
  const reveal = () => { setAsk(false); setOpen(true); assisted.add(levelId); markPeeked(levelId); };
  const glow = stuck && shown < hints.length;
  const total = hints.length + (answer ? 1 : 0);
  const used = shown + (open ? 1 : 0);

  const body = (
    <div className="hint-corner" data-tour="hints">
      {expanded && (
        <div className="hint-card" role="region" aria-label={t('brief.hints')}>
          <div className="hint-card-head">
            <Icon name="hint" size={15} /> <span>{t('brief.hints')}</span>
            <button className="icon-btn" onClick={() => setExpanded(false)} aria-label={t('hint.fold')} title={t('hint.fold')}><Icon name="close" size={14} /></button>
          </div>
          {shown === 0 && !open && <p className="note">{t('hint.intro')}</p>}
          <ol className="hints">
            {hints.slice(0, shown).map((h, i) => <li key={i}><Glossed text={L(h)} /></li>)}
          </ol>
          {glow && (
            <p className="mentor-nudge" role="status"><span className="avatar"><Mentor size={26} /></span> {L(mentorLine('stuck', shown + levelId.length))}</p>
          )}
          {shown < hints.length && (
            <button className={`hint-btn${glow ? ' nudge' : ''}`} onClick={() => setShown(shown + 1)} title={glow ? t('hint.nudge') : undefined}>
              <Icon name="hint" size={15} /> {t('brief.showHint', { n: shown + 1, total })}
              {glow && <span className="sr-only"> · {t('hint.nudge')}</span>}
            </button>
          )}
          {shown >= hints.length && answer && !open && (
            <button className="hint-btn answer-btn" onClick={() => setAsk(true)}>
              <Icon name="star" size={15} /> {t('hint.answer', { n: hints.length + 1, total: hints.length + 1 })}
            </button>
          )}
          {open && answer && <div className="answer-box">{answer()}</div>}
        </div>
      )}
      {!expanded && glow && (
        <p className="mentor-nudge hint-bubble" role="status"><span className="avatar"><Mentor size={26} /></span> {L(mentorLine('stuck', shown + levelId.length))}</p>
      )}
      <button className={`hint-pill${glow && !expanded ? ' nudge' : ''}${expanded ? ' on' : ''}`} onClick={() => setExpanded(!expanded)}
        aria-expanded={expanded} title={glow ? t('hint.nudge') : undefined}>
        <Icon name="hint" size={16} /> {t('brief.hints')} <span className="hint-count">{used}/{total}</span>
      </button>
    </div>
  );
  // the confirm modal stays outside the corner so the canvas's stacking order can't cover it
  return (
    <>
      {slot ? createPortal(body, slot) : body}
      {ask && (
        <Modal title={t('hint.answerTitle')} onClose={() => setAsk(false)}>
          <p>{t('hint.answerBody')}</p>
          <p className="peek-demo"><span className="peek-badge" aria-hidden>💡</span> {t('hint.answerMark')}</p>
          <div className="btn-row">
            <span className="spacer" />
            <button onClick={reveal}>{t('hint.reveal')}</button>
            <button className="primary" autoFocus onClick={() => setAsk(false)}>{t('hint.think')}</button>
          </div>
        </Modal>
      )}
    </>
  );
}

/** The small light bulb shown next to a level's stars once its answer was opened. */
export function PeekBadge({ levelId }: { levelId: string }) {
  const { t } = useT();
  const peeked = useProgress((p) => !!p.peeked[levelId]);
  if (!peeked) return null;
  return <span className="peek-badge" title={t('hint.peeked')} aria-label={t('hint.peeked')}>💡</span>;
}

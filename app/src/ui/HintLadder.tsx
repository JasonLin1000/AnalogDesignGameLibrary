// Hints in four tiers: three progressive hints, then the answer. The next hint glows slowly when the player
// looks stuck; opening the answer asks first, because it marks the level's stars with a light bulb.
import { useEffect, useState, type ReactNode } from 'react';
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
  const markPeeked = useProgress((p) => p.markPeeked);
  const nudgeOn = useView((v) => v.nudge);
  useEffect(() => { setShown(0); setOpen(false); setAsk(false); }, [levelId, resetKey]);
  const stuck = useStuck({ levelKey: `${levelId}:${resetKey ?? ''}`, version, run, hintsShown: shown, paused: paused || ask, solved, enabled: nudgeOn });
  const reveal = () => { setAsk(false); setOpen(true); assisted.add(levelId); markPeeked(levelId); };
  const glow = stuck && shown < hints.length;

  return (
    <div className="hint-ladder" data-tour="hints">
      <ol className="hints">
        {hints.slice(0, shown).map((h, i) => <li key={i}><Glossed text={L(h)} /></li>)}
      </ol>
      {glow && (
        <p className="mentor-nudge" role="status"><span className="avatar"><Mentor size={26} /></span> {L(mentorLine('stuck', shown + levelId.length))}</p>
      )}
      {shown < hints.length && (
        <button className={`hint-btn${glow ? ' nudge' : ''}`} onClick={() => setShown(shown + 1)} title={glow ? t('hint.nudge') : undefined}>
          <Icon name="hint" size={15} /> {t('brief.showHint', { n: shown + 1, total: hints.length + (answer ? 1 : 0) })}
          {glow && <span className="sr-only"> · {t('hint.nudge')}</span>}
        </button>
      )}
      {shown >= hints.length && answer && !open && (
        <button className="hint-btn answer-btn" onClick={() => setAsk(true)}>
          <Icon name="star" size={15} /> {t('hint.answer', { n: hints.length + 1, total: hints.length + 1 })}
        </button>
      )}
      {open && answer && <div className="answer-box">{answer()}</div>}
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
    </div>
  );
}

/** The small light bulb shown next to a level's stars once its answer was opened. */
export function PeekBadge({ levelId }: { levelId: string }) {
  const { t } = useT();
  const peeked = useProgress((p) => !!p.peeked[levelId]);
  if (!peeked) return null;
  return <span className="peek-badge" title={t('hint.peeked')} aria-label={t('hint.peeked')}>💡</span>;
}

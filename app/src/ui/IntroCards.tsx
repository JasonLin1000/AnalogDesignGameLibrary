// What opens a level: a toy to play with, then the job ticket. Reopened later it shows the cheat cards instead.
import { useRef, useState } from 'react';
import { useQuiz } from '../game/xp';
import { useT } from '../i18n';
import { INTROS, type Figure, type Quiz, type Slide } from '../levels/intros';
import { Modal } from './Dialogs';
import { WIDGETS } from './Explainers';
import { Glossed } from './Glossary';
import { Icon, Mentor } from './Icon';
import { LayoutDrawing } from './StaticLayout';
import { SchematicDrawing } from './StaticSchematic';
import { MissionView, flyToPin } from './MissionCard';
import type { AnyLevel } from '../levels/types';

const seenKey = (id: string) => `adg.intro.${id}`;
/** Every level opens with at least its ticket. */
export const hasIntro = (_id: string) => true;
export function introSeen(id: string): boolean {
  try { return localStorage.getItem(seenKey(id)) === '1'; } catch { return true; }
}

function FigureView({ fig }: { fig: Figure }) {
  const { L } = useT();
  if ('sch' in fig) return <SchematicDrawing sch={fig.sch} values={fig.values ?? true} height={fig.height ?? 200} />;
  if ('lay' in fig) return <LayoutDrawing layout={fig.lay} height={fig.height ?? 200} />;
  if ('widget' in fig) { const W = WIDGETS[fig.widget]; return <W />; }
  return (
    <dl className="keys">
      {fig.keys.map(([key, text]) => (
        <div key={key}><dt><kbd>{key}</kbd></dt><dd>{L(text)}</dd></div>
      ))}
    </dl>
  );
}

/** Multiple-choice check in the boot camp. The first answer is recorded for experience points. */
function QuizView({ quiz, qkey }: { quiz: Quiz; qkey: string }) {
  const { t, L } = useT();
  const record = useQuiz((s) => s.answer);
  const [pick, setPick] = useState<number | null>(null);
  const choose = (i: number) => { if (pick !== null) return; setPick(i); record(qkey, i === quiz.answer); };
  return (
    <div className="quiz">
      <div className="quiz-options" role="group">
        {quiz.options.map((o, i) => {
          const state = pick === null ? '' : i === quiz.answer ? ' right' : i === pick ? ' wrong' : ' dim';
          return (
            <button key={i} className={`quiz-option${state}`} onClick={() => choose(i)} aria-pressed={pick === i}>
              <span className="quiz-letter">{String.fromCharCode(65 + i)}</span>
              <span>{L(o)}</span>
              {pick !== null && i === quiz.answer && <Icon name="check" size={16} />}
            </button>
          );
        })}
      </div>
      {pick !== null && (
        <p className={`quiz-explain ${pick === quiz.answer ? 'right' : 'wrong'}`} role="status">
          <strong>{pick === quiz.answer ? t('quiz.right') : t('quiz.wrong')}</strong> {L(quiz.explain)}
        </p>
      )}
    </div>
  );
}

/** Widgets and toys get the whole width; drawings sit in a frame. */
const Fig = ({ fig }: { fig: Figure }) => <figure className={`intro-fig${'widget' in fig ? ' bare' : ''}`}><FigureView fig={fig} /></figure>;

const markSeen = (id: string) => { try { localStorage.setItem(seenKey(id), '1'); } catch { /* ignore */ } };
const hasNotes = (id: string) => { const d = INTROS[id]; return !!d && (d.notes.length > 0 || !!d.play); };

/** First visit: toy, then ticket. Later visits: the cheat cards (or the ticket again when a level has none). */
export function IntroCards({ level, onClose }: { level: AnyLevel; onClose: () => void }) {
  const { t, L } = useT();
  const [notes] = useState(() => introSeen(level.id) && hasNotes(level.id));
  const deck = INTROS[level.id];
  const [page, setPage] = useState<'play' | 'job'>(deck?.play ? 'play' : 'job');
  const ticket = useRef<HTMLDivElement>(null);
  const done = () => { markSeen(level.id); onClose(); };
  if (notes) {
    const slides: Slide[] = [...deck.notes, ...(deck.play ? [{ title: deck.play.dare, fig: { widget: deck.play.widget } }] : [])];
    return <SlideDeck id={level.id} title={t('intro.title', { id: level.id })} slides={slides} onClose={onClose} />;
  }
  if (page === 'play' && deck?.play) {
    return (
      <Modal title={L(deck.play.dare)} onClose={done}>
        <div className="intro opening">
          <Fig fig={{ widget: deck.play.widget }} />
          <div className="intro-foot"><span /><div className="actions"><button className="primary" onClick={() => setPage('job')}>{t('intro.toJob')} <Icon name="arrowRight" size={14} /></button></div></div>
        </div>
      </Modal>
    );
  }
  return (
    <Modal title={`${level.id} ${L(level.title)}`} onClose={done}>
      <div className="intro opening">
        <div className="hook"><span className="avatar"><Mentor size={52} /></span><p>{L(level.story)}</p></div>
        <div ref={ticket} className="mission-page"><MissionView level={level} /></div>
        <div className="intro-foot">
          <span />
          <div className="actions">
            {deck?.play && <button onClick={() => setPage('play')}><Icon name="arrowLeft" size={14} /> {t('intro.replay')}</button>}
            <button className="primary" autoFocus onClick={() => { flyToPin(ticket.current); done(); }}>{t('mission.go')} <Icon name="arrowRight" size={14} /></button>
          </div>
        </div>
      </div>
    </Modal>
  );
}

/** A few cards in a window; marks `id` as seen when closed. Also used by the boot-camp lessons. */
export function SlideDeck({ id, title, slides, onClose, finish }: { id: string; title: string; slides: Slide[]; onClose: () => void; finish?: string }) {
  // with a `finish` label (boot-camp lessons) only finishing marks the deck done
  const { t, L } = useT();
  const [i, setI] = useState(0);
  const done = () => { markSeen(id); onClose(); };
  const s = slides[i], count = slides.length;
  if (!s) return null;
  return (
    <Modal title={title} onClose={finish ? onClose : done}>
      <div className="intro">
        <h4>{L(s.title)}</h4>
        {s.body && <p><Glossed text={L(s.body)} /></p>}
        {s.fig && <Fig key={i} fig={s.fig} />}
        {s.quiz && <QuizView key={`${id}:${i}`} quiz={s.quiz} qkey={`${id}:${i}`} />}
        <div className="intro-foot">
          {count > 1 ? <div className="dots" aria-label={`${i + 1} / ${count}`}>{slides.map((_, k) => <span key={k} className={k === i ? 'on' : ''} />)}</div> : <span />}
          <div className="actions">
            {i > 0 && <button onClick={() => setI(i - 1)}><Icon name="arrowLeft" size={14} /> {t('intro.prev')}</button>}
            {i < count - 1
              ? <button className="primary" onClick={() => setI(i + 1)}>{t('story.next')} <Icon name="arrowRight" size={14} /></button>
              : <button className="primary" onClick={done}>{finish ?? t('intro.start')}</button>}
          </div>
        </div>
      </div>
    </Modal>
  );
}

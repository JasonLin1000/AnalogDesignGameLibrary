// Tutorial cards for a level: shown on first entry, reopenable from the brief panel.
import { useRef, useState, type ReactNode } from 'react';
import { useQuiz } from '../game/xp';
import { useT } from '../i18n';
import { INTROS, type Figure, type Quiz, type Slide } from '../levels/intros';
import { Modal } from './Dialogs';
import { WIDGETS } from './Explainers';
import { Glossed } from './Glossary';
import { Icon } from './Icon';
import { LayoutDrawing } from './StaticLayout';
import { SchematicDrawing } from './StaticSchematic';
import { MissionView, flyToPin } from './MissionCard';
import type { AnyLevel } from '../levels/types';

const seenKey = (id: string) => `adg.intro.${id}`;
/** Every level has cards now: at least the mission card. */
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

/** Multiple-choice concept check. The first answer is recorded for experience points. */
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

/** A level's tutorial cards, ending with its mission card; finishing flies the mission into the brief. */
export function IntroCards({ level, onClose }: { level: AnyLevel; onClose: () => void }) {
  const { t } = useT();
  return (
    <SlideDeck id={level.id} title={t('intro.title', { id: level.id })} slides={INTROS[level.id] ?? []} onClose={onClose}
      tail={{ title: t('mission.page'), node: <MissionView level={level} />, button: t('mission.go') }} />
  );
}

/** A deck of tutorial slides in a window; marks `id` as seen when closed. Also used by the boot-camp lessons. */
export function SlideDeck({ id, title, slides, onClose, finish, tail }: {
  id: string; title: string; slides: Slide[]; onClose: () => void; finish?: string;
  /** A last page that is not a slide (the mission card); finishing on it flies it into the brief. */
  tail?: { title: string; node: ReactNode; button: string };
}) {
  // with a `finish` label (boot-camp lessons) only finishing marks the deck done; tutorial cards count as seen on any close
  const { t, L } = useT();
  const levelId = id;
  const [i, setI] = useState(0);
  const tailRef = useRef<HTMLDivElement>(null);
  const done = () => { try { localStorage.setItem(seenKey(levelId), '1'); } catch { /* ignore */ } onClose(); };
  const close = finish ? onClose : done;
  const count = slides.length + (tail ? 1 : 0);
  if (!count) return null;
  const dots = count > 1 ? <div className="dots" aria-label={`${i + 1} / ${count}`}>{Array.from({ length: count }, (_, k) => <span key={k} className={k === i ? 'on' : ''} />)}</div> : <span />;
  if (tail && i === slides.length) {
    const go = () => { flyToPin(tailRef.current); done(); };
    return (
      <Modal title={title} onClose={close}>
        <div className="intro">
          <div ref={tailRef} className="mission-page">
            <h4>{tail.title}</h4>
            {tail.node}
          </div>
          <div className="intro-foot">
            {dots}
            <div className="actions">
              {i > 0 && <button onClick={() => setI(i - 1)}><Icon name="arrowLeft" size={14} /> {t('intro.prev')}</button>}
              <button className="primary" autoFocus onClick={go}>{tail.button} <Icon name="arrowRight" size={14} /></button>
            </div>
          </div>
        </div>
      </Modal>
    );
  }
  const s = slides[i];
  return (
    <Modal title={title} onClose={close}>
      <div className="intro">
        <h4>{L(s.title)}</h4>
        {L(s.body).split('\n').map((p, k) => <p key={k}><Glossed text={p} /></p>)}
        {s.fig && <figure className="intro-fig"><FigureView fig={s.fig} />{s.caption && <figcaption>{L(s.caption)}</figcaption>}</figure>}
        {s.quiz && <QuizView key={`${levelId}:${i}`} quiz={s.quiz} qkey={`${levelId}:${i}`} />}
        <div className="intro-foot">
          {dots}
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

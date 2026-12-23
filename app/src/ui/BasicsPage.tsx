// The boot camp: optional interactive lessons on the basics, plus the searchable glossary.
import { useState } from 'react';
import { useT } from '../i18n';
import { LESSONS } from '../levels/basics';
import { GlossaryList } from './Glossary';
import { Icon } from './Icon';
import { SlideDeck, introSeen } from './IntroCards';

export const lessonsDone = () => LESSONS.filter((l) => introSeen(l.id)).length;

export function BasicsPage({ open: initial }: { open?: string }) {
  const { t, L } = useT();
  const [open, setOpen] = useState<string | null>(initial ?? null);
  const [, bump] = useState(0);
  const lesson = LESSONS.find((l) => l.id === open);
  const done = lessonsDone();
  const next = LESSONS.find((l) => !introSeen(l.id));
  return (
    <main className="home basics">
      <section className="hero">
        <h1>{t('basics.title')}</h1>
        <p>{t('basics.intro')}</p>
        <div className="hero-actions">
          {next && <button className="primary" onClick={() => setOpen(next.id)}><Icon name="play" size={14} /> {done ? t('basics.continue', { title: L(next.title) }) : t('basics.start')}</button>}
          <span className="muted">{t('basics.progress', { n: done, of: LESSONS.length })}</span>
        </div>
      </section>
      <ol className="lesson-grid">
        {LESSONS.map((l, i) => {
          const seen = introSeen(l.id);
          return (
            <li key={l.id}>
              <button className={`lesson-card${seen ? ' done' : ''}`} onClick={() => setOpen(l.id)}>
                <span className="lesson-icon"><Icon name={seen ? 'check' : l.icon} size={22} /></span>
                <span className="lesson-text">
                  <span className="lesson-no">{t('basics.lesson', { n: i + 1 })} · {t('basics.minutes', { n: l.minutes })}</span>
                  <strong>{L(l.title)}</strong>
                  <span className="muted">{L(l.blurb)}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>
      <GlossaryList onLesson={(id) => setOpen(id)} />
      {lesson && (
        <SlideDeck key={lesson.id} id={lesson.id} title={L(lesson.title)} slides={lesson.slides} finish={t('basics.finish')}
          onClose={() => { setOpen(null); bump((n) => n + 1); }} />
      )}
    </main>
  );
}

// Codex (concept cards unlocked by passing levels), progress records and backup / restore.
import { useRef, useState } from 'react';
import { backupProgress, restoreProgress } from '../game/backup';
import { useProgress } from '../game/progress';
import { useT } from '../i18n';
import { CHAPTERS } from '../levels';
import { maxStars } from '../levels/evaluate';
import { FORMULAS } from '../levels/formulas';
import { Stars } from './BriefPanel';
import { Icon } from './Icon';
import { SCENES, useOhm } from '../game/ohm';

export function CodexPage({ onPlay }: { onPlay: (id: string) => void }) {
  const { t, L } = useT();
  const p = useProgress();
  const file = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState('');

  const restore = async (f: File) => { if (!(await restoreProgress(f, t('rec.restoreConfirm')))) setMsg(t('rec.badFile')); };

  return (
    <main className="home codex">
      <section className="hero">
        <h1>{t('codex.title')}</h1>
        <p>{t('codex.intro')}</p>
      </section>
      <section className="chapter">
        <header><h2>{t('rec.title')}</h2></header>
        <table className="runs-table rec-table">
          <thead><tr><th>{t('rec.chapter')}</th><th>★</th><th>{t('rec.done')}</th></tr></thead>
          <tbody>{CHAPTERS.map((c) => {
            const got = c.levels.reduce((a, l) => a + (p.stars[l.id] ?? 0), 0);
            const max = c.levels.reduce((a, l) => a + maxStars(l), 0);
            const done = c.levels.filter((l) => (p.stars[l.id] ?? 0) > 0).length;
            return <tr key={c.id}><td>{L(c.title)}</td><td>{got} / {max}</td><td>{done} / {c.levels.length}</td></tr>;
          })}</tbody>
        </table>
        <div className="hero-actions">
          <button onClick={backupProgress}><Icon name="save" /> {t('rec.backup')}</button>
          <button onClick={() => file.current?.click()}><Icon name="folder" /> {t('rec.restore')}</button>
          <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) void restore(f); e.target.value = ''; }} />
          {msg && <span className="err">{msg}</span>}
        </div>
        <p className="note">{t('rec.note')}</p>
      </section>
      <section className="chapter">
        <header><h2>{t('ohm.title')}</h2></header>
        <div className="scene-list">
          {SCENES.map((s, i) => (p.stars[s.level] ?? 0) > 0
            ? <button key={s.level} onClick={() => useOhm.getState().replay(s)}><b>{i + 1}</b> {L(s.title)}</button>
            : <span key={s.level} className="muted"><Icon name="lock" size={13} /> {t('ohm.locked', { id: s.level })}</span>)}
        </div>
      </section>
      {CHAPTERS.map((c) => (
        <section key={c.id} className="chapter">
          <header><h2>{L(c.title)}</h2></header>
          <div className="codex-grid">
            {c.levels.map((l) => {
              const got = p.stars[l.id] ?? 0;
              return got > 0 ? (
                <article key={l.id} className="codex-card">
                  <span className="codex-tag">{l.id} · <Stars n={got} max={maxStars(l)} /></span>
                  <h4>{L(l.concept.title)}</h4>
                  <p>{L(l.concept.body)}</p>
                  {FORMULAS[l.id] && <ul className="codex-formulas">{FORMULAS[l.id].map((f) => <li key={f.f} title={L(f.what)}><code className="formula">{f.f}</code></li>)}</ul>}
                </article>
              ) : (
                <button key={l.id} className="codex-card locked" onClick={() => onPlay(l.id)}>
                  <span className="codex-tag">{l.id}</span>
                  <h4><Icon name="lock" size={14} /> {L(l.title)}</h4>
                  <p className="muted">{t('codex.locked')}</p>
                </button>
              );
            })}
          </div>
        </section>
      ))}
    </main>
  );
}

// The mission card: a level's task in plain words. Last page of the tutorial cards; when the cards close it
// shrinks into the pinned card at the top of the brief, which reopens it.
import { useState } from 'react';
import { specNote } from '../game/specText';
import { useT } from '../i18n';
import { maxStars } from '../levels/evaluate';
import { MISSIONS, type Mission } from '../levels/missions';
import { ROLES } from '../levels/product';
import { isLayoutLevel, type AnyLevel } from '../levels/types';
import { PARTS } from '../schematic/parts';
import { fmtTarget, fmtValue } from './BriefPanel';
import { Modal } from './Dialogs';
import { Glossed } from './Glossary';
import { Icon } from './Icon';

export const missionOf = (level: AnyLevel): Mission => MISSIONS[level.id] ?? { goal: level.objective };

const target = (s: { min?: number; max?: number; unit?: string }) => fmtTarget({ id: '', label: { 'zh-TW': '', en: '' }, measure: { kind: 'op' } as never, ...s });

/** Which part of the hearing-aid chip a level makes. */
export function RoleNote({ id }: { id: string }) {
  const { t, L } = useT();
  const role = ROLES[id];
  if (!role) return null; // custom levels
  return <p className="role-note"><Icon name="chip" size={15} /><span><b>{t('role.is', { part: L(role.part) })}</b> {L(role.job)}</span></p>;
}

export function MissionView({ level }: { level: AnyLevel }) {
  const { t, L } = useT();
  const m = missionOf(level);
  const layout = isLayoutLevel(level);
  const extra = maxStars(level) - 1;
  return (
    <div className="mission-view">
      <section>
        <h5><Icon name="flask" size={15} /> {t('mission.goal')}</h5>
        <p className="mission-goal-text"><Glossed text={L(m.goal)} /></p>
        {m.why && <p className="mission-why">{L(m.why)}</p>}
      </section>
      <RoleNote id={level.id} />
      {!layout && level.palette.length > 0 && (
        <section>
          <h5><Icon name="wrench" size={15} /> {t('mission.given')}</h5>
          <ul className="mission-parts">
            {level.palette.map((p, i) => <li key={i}>{L(PARTS[p.kind].title)}{p.max !== undefined ? ` × ${p.max}` : ''}</li>)}
          </ul>
        </section>
      )}
      <section>
        <h5><Icon name="check" size={15} /> {t('mission.done')}</h5>
        <ul className="mission-specs">
          {level.specs.map((s) => {
            const note = specNote(s, fmtValue);
            const tgt = s.min !== undefined || s.max !== undefined ? target(s) : '';
            return (
              <li key={s.id}>
                <span>{L(s.label)}{tgt && <b> {tgt}</b>}</span>
                {note && <span className="mission-note">{L(note)}</span>}
              </li>
            );
          })}
        </ul>
        {extra > 0 && <p className="mission-why">{t('mission.more', { n: extra })}</p>}
      </section>
      {m.calc && <p className="mission-calc"><Icon name="calc" size={15} /> {t('mission.calc')}</p>}
      <details className="mission-exact"><summary>{t('mission.exact')}</summary><p>{L(level.objective)}</p></details>
    </div>
  );
}

/** Fly a copy of `from` into the pinned mission card, then give the card a small bounce. */
export function flyToPin(from: Element | null) {
  const to = document.querySelector('[data-mission-pin]');
  if (!from || !to) return;
  let reduce = false;
  try { reduce = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { /* ignore */ }
  const bounce = () => to.animate?.([{ transform: 'scale(1.05)', boxShadow: '0 0 0 4px var(--accent)' }, { transform: 'none', boxShadow: '0 0 0 0 transparent' }], { duration: 450, easing: 'ease-out' });
  if (reduce || !(from as HTMLElement).animate) { bounce(); return; }
  const a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
  if (!a.width || !b.width) return;
  const ghost = from.cloneNode(true) as HTMLElement;
  Object.assign(ghost.style, {
    position: 'fixed', left: `${a.left}px`, top: `${a.top}px`, width: `${a.width}px`, height: `${a.height}px`, margin: '0',
    zIndex: '1000', pointerEvents: 'none', transformOrigin: 'top left', overflow: 'hidden', background: 'var(--panel)', borderRadius: '12px',
  });
  ghost.classList.add('mission-ghost');
  document.body.appendChild(ghost);
  const anim = ghost.animate([
    { transform: 'none', opacity: 1 },
    { transform: `translate(${b.left - a.left}px, ${b.top - a.top}px) scale(${b.width / a.width}, ${b.height / a.height})`, opacity: 0.35 },
  ], { duration: 600, easing: 'cubic-bezier(.55,0,.25,1)' });
  let ended = false;
  const end = () => { if (ended) return; ended = true; ghost.remove(); bounce(); };
  anim.onfinish = end;
  setTimeout(end, 1200); // never leave the copy behind if the animation clock stalls
}

/** The pinned card at the top of the brief. */
export function MissionPin({ level }: { level: AnyLevel }) {
  const { t, L } = useT();
  const [open, setOpen] = useState(false);
  const m = missionOf(level);
  return (
    <>
      <button className="mission-pin" data-mission-pin data-tour="mission" onClick={() => setOpen(true)} title={t('mission.reopen')}>
        <span className="mission-pin-head"><Icon name="flask" size={14} /> {t('brief.objective')}{m.calc && <span className="tag">{t('mission.calcTag')}</span>}<Icon name="arrowRight" size={13} /></span>
        <span className="mission-pin-goal">{L(m.goal)}</span>
        {ROLES[level.id] && <span className="mission-pin-role"><Icon name="chip" size={12} /> {L(ROLES[level.id].part)}</span>}
      </button>
      {open && (
        <Modal title={t('mission.title', { id: level.id })} onClose={() => setOpen(false)}>
          <MissionView level={level} />
          <div className="btn-row"><span className="spacer" /><button className="primary" onClick={() => setOpen(false)}>{t('mission.back')}</button></div>
        </Modal>
      )}
    </>
  );
}

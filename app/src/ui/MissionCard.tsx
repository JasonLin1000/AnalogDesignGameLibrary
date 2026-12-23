// The job ticket: a level's task in one line. It opens the level, then shrinks into the pinned card at the top of
// the brief, which reopens it.
import { useState } from 'react';
import { specNote } from '../game/specText';
import { useT } from '../i18n';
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
  const { L } = useT();
  const role = ROLES[id];
  if (!role) return null; // custom levels
  return <p className="role-note"><Icon name="chip" size={15} /><b>{L(role.part)}</b></p>;
}

/** The job ticket: what to make, the numbers to hit, and the engineer's wording for those who want it. */
export function MissionView({ level }: { level: AnyLevel }) {
  const { t, L } = useT();
  const m = missionOf(level);
  const limited = isLayoutLevel(level) ? [] : level.palette.filter((p) => p.max !== undefined);
  return (
    <div className="mission-view">
      <RoleNote id={level.id} />
      <p className="mission-goal-text"><Glossed text={L(m.goal)} /></p>
      <ul className="mission-specs" aria-label={t('mission.done')}>
        {level.specs.map((s) => {
          // unit words help at the start; after that only decibels still need a translation
          const note = level.chapter < 2 || (s.unit ?? '') === 'dB' || (s.min === undefined && s.max === undefined) ? specNote(s, fmtValue) : null;
          return (
            <li key={s.id}>
              <span>{L(s.label)}</span>
              {(s.min !== undefined || s.max !== undefined) && <b>{target(s)}</b>}
              {note && <small>{L(note)}</small>}
            </li>
          );
        })}
      </ul>
      {m.calc && <p className="mission-calc"><Icon name="calc" size={15} /> {t('mission.calc')}</p>}
      <details className="mission-exact"><summary>{t('mission.exact')}</summary>
        <p>{L(level.objective)}</p>
        {limited.length > 0 && <p>{t('mission.given')} {limited.map((p) => `${L(PARTS[p.kind].title)} × ${p.max}`).join(t('list.sep'))}</p>}
      </details>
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

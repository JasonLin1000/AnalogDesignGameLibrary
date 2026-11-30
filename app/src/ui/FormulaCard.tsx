// The coach card at the top of the side panel: Ohm's words and the level's formula sheet as two tabs,
// so only one of them takes room at a time. Clicking the open tab folds the card down to its tabs.
import { useEffect, useState, type ReactNode } from 'react';
import { useT } from '../i18n';
import { FORMULAS } from '../levels/formulas';
import { Glossed } from './Glossary';
import { Icon, Mentor } from './Icon';

type CoachTab = 'mentor' | 'formulas' | 'closed';
const KEY = 'adg.view.coach';
const readTab = (): CoachTab => { try { const v = localStorage.getItem(KEY); return v === 'formulas' || v === 'closed' ? v : 'mentor'; } catch { return 'mentor'; } };

export function FormulaList({ levelId }: { levelId: string }) {
  const { L } = useT();
  const list = FORMULAS[levelId];
  if (!list?.length) return null;
  return (
    <ul className="formula-list">
      {list.map((f) => (
        <li key={f.f}><code className="formula">{f.f}</code><span><Glossed text={L(f.what)} /></span></li>
      ))}
    </ul>
  );
}

export function CoachCard({ levelId, story }: { levelId: string; story: ReactNode }) {
  const { t } = useT();
  const n = FORMULAS[levelId]?.length ?? 0;
  const [tab, setTab] = useState<CoachTab>(readTab);
  // a tab the player picked on this level wins over the panel folding the card to fit (ui/fit.ts)
  const [chosen, setChosen] = useState(false);
  useEffect(() => { setChosen(false); }, [levelId]);
  const base: CoachTab = tab === 'formulas' && !n ? 'mentor' : tab;
  const shown = base;
  const pick = (next: CoachTab) => {
    setChosen(true);
    const v = next === shown ? 'closed' : next;
    setTab(v);
    try { localStorage.setItem(KEY, v); } catch { /* ignore */ }
  };
  return (
    <section className={`brief-group brief-coach${shown === 'closed' ? ' folded' : ''}${chosen ? ' chosen' : ''}`}>
      <div className="coach-tabs" role="tablist">
        <button role="tab" aria-selected={shown === 'mentor'} className={shown === 'mentor' ? 'on' : ''} onClick={() => pick('mentor')} title={t(shown === 'mentor' ? 'coach.fold' : 'coach.mentor')}>
          <span className="avatar"><Mentor size={20} /></span> {t('coach.mentor')}
        </button>
        {n > 0 && (
          <button role="tab" data-tour="formulas" aria-selected={shown === 'formulas'} className={shown === 'formulas' ? 'on' : ''} onClick={() => pick('formulas')} title={t(shown === 'formulas' ? 'coach.fold' : 'brief.formulas')}>
            <Icon name="book" size={14} /> {t('brief.formulas')} <span className="coach-count">{n}</span>
          </button>
        )}
      </div>
      {shown === 'mentor' && <div className="coach-body mentor-text" role="tabpanel">{story}</div>}
      {shown === 'formulas' && <div className="coach-body" role="tabpanel"><FormulaList levelId={levelId} /></div>}
    </section>
  );
}

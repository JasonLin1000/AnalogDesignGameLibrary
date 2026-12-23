// The level's formulas pinned over the top of the canvas, big enough to read at a glance while designing.
// Click a formula to see what it means; the bar folds away into a small button.
import { useState } from 'react';
import { useT } from '../i18n';
import { FORMULAS } from '../levels/formulas';
import { Icon } from './Icon';

const KEY = 'adg.view.dock';
const readOpen = () => { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } };

export function FormulaDock({ levelId }: { levelId?: string }) {
  const { t, L } = useT();
  const [open, setOpen] = useState(readOpen);
  const [sel, setSel] = useState<number | null>(null);
  const list = levelId ? FORMULAS[levelId] : undefined;
  if (!list?.length) return null;
  const toggle = () => { const v = !open; setOpen(v); try { localStorage.setItem(KEY, v ? '1' : '0'); } catch { /* ignore */ } };
  if (!open) {
    return <button className="fdock-fab" onClick={toggle} title={t('dock.show')}><Icon name="book" size={15} /> {t('dock.title')}</button>;
  }
  return (
    <div className="fdock" role="note" aria-label={t('dock.title')} data-tour="dock">
      <div className="fdock-row">
        <Icon name="book" size={15} />
        {list.map((f, i) => (
          <button key={f.f} className={`fdock-f${sel === i ? ' on' : ''}`} onClick={() => setSel(sel === i ? null : i)} title={L(f.what)}>
            <code>{f.f}</code>
          </button>
        ))}
        <button className="link fdock-x" onClick={toggle} aria-label={t('dock.hide')} title={t('dock.hide')}><Icon name="close" size={13} /></button>
      </div>
      {sel !== null && list[sel] && <p className="fdock-what">{L(list[sel].what)}</p>}
    </div>
  );
}

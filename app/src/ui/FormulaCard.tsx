// The formula cheat sheet in the brief: always at hand, no need to reopen the tutorial cards.
import { useT } from '../i18n';
import { FORMULAS } from '../levels/formulas';
import { Glossed } from './Glossary';
import { Icon } from './Icon';

export function FormulaCard({ levelId }: { levelId: string }) {
  const { t, L } = useT();
  const list = FORMULAS[levelId];
  if (!list?.length) return null;
  return (
    <details className="formulas" open data-tour="formulas">
      <summary><Icon name="book" size={14} /> {t('brief.formulas')}</summary>
      <ul>
        {list.map((f) => (
          <li key={f.f}><code className="formula">{f.f}</code><span><Glossed text={L(f.what)} /></span></li>
        ))}
      </ul>
    </details>
  );
}

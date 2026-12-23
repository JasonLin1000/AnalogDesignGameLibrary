// The level's hidden achievement at the foot of the task panel: only the riddle until it is found.
import { useAchv } from '../game/achievements';
import { riddleId, riddleOf } from '../game/riddles';
import { useT } from '../i18n';
import { Icon } from './Icon';

export function RiddleChip({ levelId }: { levelId: string }) {
  const { t, L } = useT();
  const r = riddleOf(levelId);
  const found = useAchv((a) => !!a.unlocked[riddleId(levelId)]);
  if (!r) return null;
  return (
    <div className={`riddle${found ? ' found' : ''}`} title={found ? L(r.desc) : t('riddle.tip')}>
      <span className="riddle-icon"><Icon name={found ? r.icon : 'lock'} size={15} /></span>
      <span className="riddle-text">
        <span className="riddle-eyebrow">{t(found ? 'riddle.found' : 'riddle.label')}</span>
        <strong>{found ? L(r.title) : t('riddle.quote', { r: L(r.riddle) })}</strong>
      </span>
    </div>
  );
}

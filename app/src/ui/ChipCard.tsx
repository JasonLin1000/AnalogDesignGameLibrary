// The chapter's chip: one tile per required level, lit once passed.
import { passed, useProgress } from '../game/progress';
import { useT } from '../i18n';
import { PROJECTS, chipLevels } from '../levels/projects';
import { Icon } from './Icon';

export function ChipCard({ chapterId, highlight, compact }: { chapterId: number; highlight?: string; compact?: boolean }) {
  const { t, L } = useT();
  const stars = useProgress((p) => p.stars);
  const pr = PROJECTS[chapterId];
  const levels = chipLevels(chapterId);
  if (!pr || !levels.length) return null;
  const lit = levels.filter((l) => passed(stars, l.id)).length;
  const done = lit === levels.length;
  const cols = Math.min(4, levels.length);
  const rows = Math.ceil(levels.length / cols);
  const T = 46, G = 6, PAD = 16;
  const w = PAD * 2 + cols * T + (cols - 1) * G, h = PAD * 2 + rows * T + (rows - 1) * G;
  const pins = (n: number, len: number) => Array.from({ length: n }, (_, i) => PAD / 2 + ((i + 0.5) * (len - PAD)) / n);
  return (
    <div className={`chip-card${done ? ' done' : ''}${compact ? ' compact' : ''}`}>
      <svg viewBox={`-10 -10 ${w + 20} ${h + 20}`} className="chip-svg" role="img" aria-label={t('chip.aria', { n: lit, of: levels.length })}>
        {pins(cols * 2, w).map((x, i) => <g key={`p${i}`}><rect x={x - 2.5} y={-9} width={5} height={10} className="chip-pin" /><rect x={x - 2.5} y={h - 1} width={5} height={10} className="chip-pin" /></g>)}
        {pins(rows * 2, h).map((y, i) => <g key={`q${i}`}><rect x={-9} y={y - 2.5} width={10} height={5} className="chip-pin" /><rect x={w - 1} y={y - 2.5} width={10} height={5} className="chip-pin" /></g>)}
        <rect x={0} y={0} width={w} height={h} rx={8} className="chip-body" />
        {levels.map((l, i) => {
          const x = PAD + (i % cols) * (T + G), y = PAD + Math.floor(i / cols) * (T + G);
          const on = passed(stars, l.id);
          return (
            <g key={l.id} className={`chip-tile${on ? ' on' : ''}${highlight === l.id ? ' new' : ''}`}>
              <rect x={x} y={y} width={T} height={T} rx={5} />
              <text x={x + T / 2} y={y + T / 2 + 4} textAnchor="middle">{l.id}</text>
            </g>
          );
        })}
      </svg>
      <div className="chip-text">
        <span className="codex-tag"><Icon name={pr.icon} size={12} /> {t('chip.tag')}</span>
        <h4>{L(pr.name)}</h4>
        {!compact && <p>{L(pr.story)}</p>}
        <p className="chip-count">{done ? t('chip.done') : t('chip.progress', { n: lit, of: levels.length })}</p>
      </div>
    </div>
  );
}

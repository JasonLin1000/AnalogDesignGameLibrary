// The skill tree on the home screen: every level as a node, columns by prerequisite depth,
// lines from each prerequisite. Passed = green, open = bright, locked = grey.
import { PeekBadge } from './HintLadder';
import { useEffect, useMemo, useRef } from 'react';
import { levelUnlocked, passed, useProgress } from '../game/progress';
import { useSettings } from '../game/settings';
import { useT } from '../i18n';
import { CHAPTERS } from '../levels';
import { isLayoutLevel, type AnyLevel } from '../levels/types';
import { depths, prereqs } from '../levels/unlock';
import { Icon } from './Icon';

export function SkillTree({ current, onPlay }: { current?: string; onPlay: (id: string) => void }) {
  const { t, L } = useT();
  const p = useProgress();
  const fs = useSettings((s) => s.fontScale);
  const W = Math.round(132 * fs), H = Math.round(48 * fs), GX = 34, GY = 12;

  const pos = useMemo(() => {
    const d = depths();
    const cols = new Map<number, AnyLevel[]>();
    for (const c of CHAPTERS) for (const l of c.levels) {
      const k = d.get(l.id) ?? 0;
      cols.set(k, [...(cols.get(k) ?? []), l]);
    }
    const m = new Map<string, { x: number; y: number; level: AnyLevel }>();
    let rows = 0;
    for (const [k, ls] of cols) {
      // schematic levels on top, layout levels below, each in chapter order
      ls.sort((a, b) => Number(isLayoutLevel(a)) - Number(isLayoutLevel(b)) || a.chapter - b.chapter);
      ls.forEach((l, i) => m.set(l.id, { x: k * (W + GX), y: i * (H + GY), level: l }));
      rows = Math.max(rows, ls.length);
    }
    return { m, w: cols.size * (W + GX) - GX, h: rows * (H + GY) - GY };
  }, [W, H]);

  const scroller = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const c = current ? pos.m.get(current) : undefined;
    const el = scroller.current;
    if (c && el) el.scrollLeft = Math.max(0, c.x - el.clientWidth / 3);
  }, [current, pos]);

  const state = (l: AnyLevel) => (passed(p.stars, l.id) ? 'done' : levelUnlocked(p.stars, l, p.unlockAll) ? 'open' : 'locked');

  return (
    <section className="skill-tree" aria-labelledby="tree-title" data-tour="tree">
      <header>
        <h2 id="tree-title">{t('tree.title')}</h2>
        <span className="muted">{t('tree.hint')}</span>
      </header>
      <div className="tree-scroll" ref={scroller}>
        <div className="tree-canvas" style={{ width: pos.w, height: pos.h }}>
          <svg width={pos.w} height={pos.h} aria-hidden="true">
            {[...pos.m.values()].flatMap(({ x, y, level }) => prereqs(level).map((q) => {
              const a = pos.m.get(q.id);
              if (!a) return null;
              const x0 = a.x + W, y0 = a.y + H / 2, x1 = x, y1 = y + H / 2, mx = (x0 + x1) / 2;
              return <path key={`${q.id}>${level.id}`} d={`M${x0},${y0} C${mx},${y0} ${mx},${y1} ${x1},${y1}`}
                className={`tree-edge ${passed(p.stars, q.id) ? 'done' : ''}`} />;
            }))}
          </svg>
          {[...pos.m.values()].map(({ x, y, level }) => {
            const st = state(level);
            return (
              <button key={level.id} className={`tree-node ${st}${level.id === current ? ' current' : ''}${isLayoutLevel(level) ? ' layout' : ''}`}
                style={{ left: x, top: y, width: W, height: H }} disabled={st === 'locked'} onClick={() => onPlay(level.id)}
                title={`${level.id} ${L(level.title)}${st === 'locked' ? ' · ' + t('tree.needs', { ids: prereqs(level).map((q) => q.id).join(', ') }) : ''}`}>
                <span className="tree-id">{st === 'done' ? <Icon name="check" size={12} /> : st === 'locked' ? <Icon name="lock" size={11} /> : null}{level.id}<PeekBadge levelId={level.id} /></span>
                <span className="tree-title">{L(level.title)}</span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

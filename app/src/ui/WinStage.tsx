// Passing a level: the camera is over that level's cell, the cell takes power, the stars land, then the report slides in.
import { useEffect, useRef } from 'react';
import { CELLS, blockOf, cellOf } from '../die/floorplan';
import { DieRenderer, WHOLE } from '../die/renderer';
import { darkTraces, passed, useProgress } from '../game/progress';
import { dayOfTheme, useTheme } from '../game/theme';
import { useT } from '../i18n';
import { ROLES } from '../levels/product';
import { PROJECTS, chipLevels } from '../levels/projects';
import type { AnyLevel } from '../levels/types';
import { Stars } from './BriefPanel';

export function WinStage({ level, stars, max, title, first, whole, onClose, children }: {
  level: AnyLevel; stars: number; max: number; title: string; first: boolean; whole?: boolean; onClose: () => void; children: React.ReactNode;
}) {
  const { t, L } = useT();
  const all = useProgress((p) => p.stars);
  const cv = useRef<HTMLCanvasElement>(null);
  const sp = useRef<HTMLCanvasElement>(null);
  const view = useRef<HTMLDivElement>(null);
  const cell = cellOf(level.id);

  useEffect(() => {
    if (!cell) return;
    const d = new DieRenderer(cv.current!, sp.current!);
    d.setPower(new Set(CELLS.filter((c) => c.id === level.id || passed(all, c.id)).map((c) => c.id)), new Set(first ? [level.id] : []), darkTraces(all, useProgress.getState().routes));
    d.day = dayOfTheme(useTheme.getState().theme);
    d.resize();
    const [x, y] = [cell.x + cell.w / 2, cell.y + cell.h / 2];
    const block = blockOf(level.chapter)!;
    if (first) { d.jumpTo(cell, 1.1); d.hold(x, y, 0); } else d.jumpTo(cell, 1.5);
    d.start();
    const ids = [
      setTimeout(() => d.pulse(x, y, 170), first ? 260 : 0),
      setTimeout(() => d.flyTo(whole ? WHOLE : block, whole ? 1.05 : 1.2, whole ? 1 : 1.5), first ? 900 : 300),
    ];
    const ro = new ResizeObserver(() => d.resize());
    ro.observe(view.current!);
    return () => { ids.forEach(clearTimeout); ro.disconnect(); d.dispose(); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);

  const tiles = chipLevels(level.chapter), lit = tiles.filter((l) => l.id === level.id || passed(all, l.id)).length;
  const project = PROJECTS[level.chapter];
  return (
    <div className={`win${cell ? '' : ' plain'}`} role="dialog" aria-modal="true" aria-label={title}>
      {cell && (
        <div className="win-view" ref={view}>
          <canvas ref={cv} aria-hidden="true" /><canvas ref={sp} aria-hidden="true" />
          <div className="win-head">
            <div className="big-stars pop"><Stars n={stars} max={max} /></div>
            <h2>{title}</h2>
            <p>{t('win.powered', { part: L(ROLES[level.id]?.part) || level.id })}</p>
          </div>
          {project && tiles.length > 0 && (
            <div className="win-project"><span>{L(project.name)}</span>
              <div className="win-tiles" role="img" aria-label={t('chip.aria', { n: lit, of: tiles.length })}>{tiles.map((l) => <i key={l.id} className={l.id === level.id ? 'on new' : passed(all, l.id) ? 'on' : ''} />)}</div>
              <span>{lit === tiles.length ? t('chip.done') : t('chip.progress', { n: lit, of: tiles.length })}</span>
            </div>
          )}
        </div>
      )}
      <div className="win-report">
        {!cell && <><div className="big-stars pop"><Stars n={stars} max={max} /></div><h2>{title}</h2></>}
        {children}
      </div>
    </div>
  );
}
